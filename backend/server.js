require("dotenv").config();
const express = require("express");
const cors = require("cors");
const fs = require("fs-extra");
const path = require("path");
const crypto = require("crypto");
const bcrypt = require("bcryptjs");
const nodemailer = require("nodemailer");
const AdmZip = require("adm-zip");
const db = require("./db/store");
const { ensureSchema } = require("./db/schema");

const app = express();
const PORT = Number(process.env.PORT || 5000);

const IS_PRODUCTION = process.env.NODE_ENV === "production";
const DEFAULT_DEV_SECRET = "dev-insecure-secret-change-me";
const AUTH_SECRET = process.env.AUTH_SECRET || DEFAULT_DEV_SECRET;
const APP_URL = process.env.APP_URL || "http://localhost:5173";
const ROOT_DOMAIN = (process.env.ROOT_DOMAIN || "").toLowerCase();
const DEFAULT_TENANT = (process.env.DEFAULT_TENANT || "").toLowerCase();
const RESET_TOKEN_TTL_MS = 1000 * 60 * 30; // 30 minutes
const TOKEN_TTL_MS = Number(process.env.TOKEN_TTL_MS || 1000 * 60 * 60 * 24 * 7); // 7 days
const PASSWORD_MIN_LENGTH = 8;

if (IS_PRODUCTION && (AUTH_SECRET === DEFAULT_DEV_SECRET || AUTH_SECRET.length < 32)) {
  console.error("FATAL: AUTH_SECRET must be set to a strong, unique value (>= 32 chars) in production.");
  process.exit(1);
}

app.disable("x-powered-by");

/* -------------------------------------------------------------------------- */
/* CORS + security headers                                                    */
/* -------------------------------------------------------------------------- */

const staticAllowedOrigins = new Set(
  [
    APP_URL,
    ...(process.env.CORS_ORIGINS || "").split(",").map((s) => s.trim()).filter(Boolean),
    ...(IS_PRODUCTION ? [] : ["http://localhost:5180", "http://localhost:5173", "http://localhost:3000", "http://127.0.0.1:5180"]),
  ].filter(Boolean)
);

// Allow the apex domain and every family subdomain under it.
function isAllowedOrigin(origin) {
  if (!origin) return true;
  if (staticAllowedOrigins.has(origin)) return true;
  if (ROOT_DOMAIN) {
    try {
      const host = new URL(origin).hostname.toLowerCase();
      if (host === ROOT_DOMAIN || host.endsWith("." + ROOT_DOMAIN)) return true;
    } catch {
      /* ignore */
    }
  }
  return false;
}

app.use(
  cors({
    origin(origin, callback) {
      if (isAllowedOrigin(origin)) return callback(null, true);
      return callback(null, false);
    },
  })
);

app.use((req, res, next) => {
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("X-Frame-Options", "DENY");
  res.setHeader("Referrer-Policy", "no-referrer");
  res.setHeader("X-DNS-Prefetch-Control", "off");
  res.setHeader("Cross-Origin-Resource-Policy", "same-site");
  if (IS_PRODUCTION) res.setHeader("Strict-Transport-Security", "max-age=15552000; includeSubDomains");
  next();
});

app.use(express.json({ limit: "20mb" }));
app.use("/uploads", express.static(path.join(__dirname, "uploads")));

/* -------------------------------------------------------------------------- */
/* Rate limiting (in-memory, per-IP)                                          */
/* -------------------------------------------------------------------------- */

function clientIp(req) {
  const fwd = req.headers["x-forwarded-for"];
  return (Array.isArray(fwd) ? fwd[0] : (fwd || "").split(",")[0].trim()) || req.socket?.remoteAddress || "";
}

function rateLimit({ windowMs, max, message }) {
  const hits = new Map();
  const sweeper = setInterval(() => {
    const now = Date.now();
    for (const [key, rec] of hits) if (now > rec.resetAt) hits.delete(key);
  }, windowMs);
  if (typeof sweeper.unref === "function") sweeper.unref();
  return (req, res, next) => {
    const key = clientIp(req) || "unknown";
    const now = Date.now();
    let rec = hits.get(key);
    if (!rec || now > rec.resetAt) {
      rec = { count: 0, resetAt: now + windowMs };
      hits.set(key, rec);
    }
    rec.count += 1;
    if (rec.count > max) {
      res.setHeader("Retry-After", Math.ceil((rec.resetAt - now) / 1000));
      res.status(429).json({ message: message || "Too many requests. Please try again later." });
      return;
    }
    next();
  };
}
const loginLimiter = rateLimit({ windowMs: 15 * 60 * 1000, max: 10, message: "Too many sign-in attempts. Please wait a few minutes and try again." });
const resetLimiter = rateLimit({ windowMs: 60 * 60 * 1000, max: 5, message: "Too many password-reset requests. Please try again later." });

/* -------------------------------------------------------------------------- */
/* Auth helpers                                                               */
/* -------------------------------------------------------------------------- */

const DUMMY_PASSWORD_HASH = bcrypt.hashSync("not-a-real-password-placeholder", 10);

function publicUser(user) {
  return {
    id: user.id,
    username: user.username,
    email: user.email || "",
    role: user.role,
    createdAt: user.createdAt,
    displayName: user.displayName || "",
    photoUrl: user.photoUrl || "",
    bio: user.bio || "",
    phone: user.phone || "",
    isMaster: Boolean(user.isMaster),
  };
}

function isValidEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

function sha256(value) {
  return crypto.createHash("sha256").update(value).digest("hex");
}

function getTransporter() {
  if (!process.env.SMTP_HOST) return null;
  const port = Number(process.env.SMTP_PORT || 587);
  return nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port,
    secure: port === 465,
    auth: process.env.SMTP_USER ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS } : undefined,
  });
}

function signToken(user) {
  const now = Date.now();
  const payload = Buffer.from(
    JSON.stringify({ id: user.id, username: user.username, role: user.role, fam: user.familyId, iat: now, exp: now + TOKEN_TTL_MS })
  ).toString("base64url");
  const sig = crypto.createHmac("sha256", AUTH_SECRET).update(payload).digest("base64url");
  return `${payload}.${sig}`;
}

function verifyToken(token) {
  if (!token) return null;
  const [payload, sig] = token.split(".");
  if (!payload || !sig) return null;
  const expected = crypto.createHmac("sha256", AUTH_SECRET).update(payload).digest("base64url");
  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expected);
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) return null;
  try {
    const decoded = JSON.parse(Buffer.from(payload, "base64url").toString());
    if (!decoded.exp || Date.now() > decoded.exp) return null;
    return decoded;
  } catch {
    return null;
  }
}

/* -------------------------------------------------------------------------- */
/* Tenant resolution (subdomain -> family)                                    */
/* -------------------------------------------------------------------------- */

function tenantFromRequest(req) {
  const header = req.headers["x-tenant"];
  if (header) return String(header).toLowerCase().trim();
  const host = (req.headers.host || "").split(":")[0].toLowerCase();
  if (ROOT_DOMAIN && host.endsWith("." + ROOT_DOMAIN)) {
    const sub = host.slice(0, host.length - ROOT_DOMAIN.length - 1);
    if (sub && sub !== "www") return sub;
  }
  if (DEFAULT_TENANT) return DEFAULT_TENANT;
  return null;
}

async function resolveTenant(req, res, next) {
  try {
    const subdomain = tenantFromRequest(req);
    if (!subdomain) {
      res.status(400).json({ message: "No archive specified for this request." });
      return;
    }
    const family = await db.getFamilyBySubdomain(subdomain);
    if (!family) {
      res.status(404).json({ message: "Archive not found." });
      return;
    }
    req.family = family;
    req.familyId = family.id;
    next();
  } catch (error) {
    next(error);
  }
}

async function requireAuth(req, res, next) {
  try {
    const header = req.headers.authorization || "";
    const token = header.startsWith("Bearer ") ? header.slice(7) : "";
    const decoded = verifyToken(token);
    // Token must be valid AND issued for the archive being accessed.
    if (!decoded || decoded.fam !== req.familyId) {
      res.status(401).json({ message: "Authentication required." });
      return;
    }
    const user = await db.getUserById(req.familyId, decoded.id);
    if (!user) {
      res.status(401).json({ message: "Account no longer exists." });
      return;
    }
    req.user = user;
    next();
  } catch (error) {
    next(error);
  }
}

function requireAdmin(req, res, next) {
  if (!req.user || req.user.role !== "admin") {
    res.status(403).json({ message: "Admin access required." });
    return;
  }
  next();
}

/* -------------------------------------------------------------------------- */
/* Audit                                                                      */
/* -------------------------------------------------------------------------- */

function logAudit(req, action, detail, actor) {
  const who = actor || req.user || {};
  void db
    .appendAudit(req.familyId, {
      at: new Date().toISOString(),
      actorId: who.id ?? null,
      actorUsername: who.username || "unknown",
      action,
      detail: detail || "",
      ip: clientIp(req),
    })
    .catch(() => {});
}

function memberLabel(m) {
  return `"${m.fullName}" (#${m.id})`;
}

function auditMemberChanges(req, before, after) {
  const beforeById = new Map(before.map((m) => [m.id, m]));
  const afterById = new Map(after.map((m) => [m.id, m]));
  const added = [];
  const edited = [];
  const removed = [];
  for (const m of after) {
    const prev = beforeById.get(m.id);
    if (!prev) added.push(m);
    else if (JSON.stringify(prev) !== JSON.stringify(m)) edited.push(m);
  }
  for (const m of before) if (!afterById.has(m.id)) removed.push(m);
  const total = added.length + edited.length + removed.length;
  if (total === 0) return;
  if (total > 30) {
    logAudit(req, "member.bulk_save", `Bulk update: ${added.length} added, ${edited.length} edited, ${removed.length} removed`);
    return;
  }
  for (const m of added) logAudit(req, "member.create", `Added ${memberLabel(m)}`);
  for (const m of edited) logAudit(req, "member.update", `Edited ${memberLabel(m)}`);
  for (const m of removed) logAudit(req, "member.delete", `Deleted ${memberLabel(m)}`);
}

/* -------------------------------------------------------------------------- */
/* Health (no tenant required)                                                */
/* -------------------------------------------------------------------------- */

app.get("/health", (_req, res) => res.json({ ok: true }));

// Everything below is tenant-scoped.
app.use(resolveTenant);

/* -------------------------------------------------------------------------- */
/* Uploads                                                                    */
/* -------------------------------------------------------------------------- */

const ALLOWED_IMAGE_TYPES = { "image/jpeg": ".jpg", "image/png": ".png", "image/webp": ".webp", "image/gif": ".gif" };

app.post("/upload", requireAuth, async (req, res, next) => {
  try {
    const { base64Data } = req.body;
    if (!base64Data || typeof base64Data !== "string") {
      res.status(400).json({ message: "Image data is required." });
      return;
    }
    const match = /^data:(image\/[a-zA-Z0-9.+-]+);base64,/.exec(base64Data);
    if (!match) {
      res.status(400).json({ message: "Only base64-encoded image uploads are accepted." });
      return;
    }
    const ext = ALLOWED_IMAGE_TYPES[match[1].toLowerCase()];
    if (!ext) {
      res.status(400).json({ message: "Unsupported image type. Use JPEG, PNG, WebP, or GIF." });
      return;
    }
    const buffer = Buffer.from(base64Data.slice(match[0].length), "base64");
    if (buffer.length === 0) {
      res.status(400).json({ message: "Image data is empty or malformed." });
      return;
    }
    if (buffer.length > 1024 * 1024) {
      res.status(413).json({ message: "Image is too large (max 1 MB)." });
      return;
    }
    const uploadsDir = path.join(__dirname, "uploads");
    await fs.ensureDir(uploadsDir);
    const uniqueName = `${Date.now()}-${crypto.randomBytes(4).toString("hex")}${ext}`;
    await fs.writeFile(path.join(uploadsDir, uniqueName), buffer);
    res.json({ url: `/uploads/${uniqueName}` });
  } catch (error) {
    next(error);
  }
});

/* -------------------------------------------------------------------------- */
/* Auth                                                                       */
/* -------------------------------------------------------------------------- */

app.post("/auth/login", loginLimiter, async (req, res, next) => {
  try {
    const username = String(req.body.username || "").trim();
    const password = String(req.body.password || "");
    const user = await db.getUserByUsername(req.familyId, username);
    const passwordOk = await bcrypt.compare(password, user ? user.passwordHash : DUMMY_PASSWORD_HASH);
    if (!user || !passwordOk) {
      logAudit(req, "auth.login_failed", `Failed sign-in for "${username || "(empty)"}"`, { id: null, username });
      res.status(401).json({ message: "Invalid credentials" });
      return;
    }
    logAudit(req, "auth.login", "Signed in", user);
    res.json({ token: signToken(user), user: publicUser(user) });
  } catch (error) {
    next(error);
  }
});

app.get("/auth/me", requireAuth, (req, res) => res.json(publicUser(req.user)));

app.post("/auth/logout", requireAuth, (req, res) => {
  logAudit(req, "auth.logout", "Signed out");
  res.json({ message: "Signed out." });
});

app.post("/auth/change-password", requireAuth, async (req, res, next) => {
  try {
    const currentPassword = String(req.body.currentPassword || "");
    const newPassword = String(req.body.newPassword || "");
    if (newPassword.length < PASSWORD_MIN_LENGTH) {
      res.status(400).json({ message: `New password must be at least ${PASSWORD_MIN_LENGTH} characters.` });
      return;
    }
    const user = await db.getUserById(req.familyId, req.user.id);
    if (!user || !(await bcrypt.compare(currentPassword, user.passwordHash))) {
      res.status(400).json({ message: "Current password is incorrect." });
      return;
    }
    await db.updateUser(req.familyId, user.id, { passwordHash: await bcrypt.hash(newPassword, 10) });
    logAudit(req, "auth.password_change", "Changed own password");
    res.json({ message: "Password updated." });
  } catch (error) {
    next(error);
  }
});

app.post("/auth/forgot-password", resetLimiter, async (req, res, next) => {
  try {
    const transporter = getTransporter();
    if (!transporter) {
      res.status(503).json({ message: "Email service is not configured. Set SMTP_HOST and related values in backend/.env." });
      return;
    }
    const email = String(req.body.email || "").trim().toLowerCase();
    const user = email ? await db.getUserByEmail(req.familyId, email) : null;
    if (user) {
      const token = crypto.randomBytes(32).toString("hex");
      await db.updateUser(req.familyId, user.id, { resetTokenHash: sha256(token), resetTokenExpiry: Date.now() + RESET_TOKEN_TTL_MS });
      const base = ROOT_DOMAIN ? `https://${req.family.subdomain}.${ROOT_DOMAIN}` : APP_URL;
      const link = `${base}/admin/reset-password?token=${token}`;
      await transporter.sendMail({
        from: process.env.SMTP_FROM || process.env.SMTP_USER,
        to: user.email,
        subject: "Reset your archive password",
        text: `A password reset was requested for ${user.username}.\n\nReset your password using this link (valid for 30 minutes):\n${link}\n\nIf you did not request this, you can ignore this email.`,
        html: `<p>A password reset was requested for <strong>${user.username}</strong>.</p><p>Reset your password using this link (valid for 30 minutes):</p><p><a href="${link}">${link}</a></p><p>If you did not request this, you can ignore this email.</p>`,
      });
    }
    res.json({ message: "If an account with that email exists, a reset link has been sent." });
  } catch (error) {
    next(error);
  }
});

app.post("/auth/reset-password", resetLimiter, async (req, res, next) => {
  try {
    const token = String(req.body.token || "");
    const password = String(req.body.password || "");
    if (password.length < PASSWORD_MIN_LENGTH) {
      res.status(400).json({ message: `Password must be at least ${PASSWORD_MIN_LENGTH} characters.` });
      return;
    }
    const user = await db.getUserByResetToken(sha256(token));
    if (!user) {
      res.status(400).json({ message: "This reset link is invalid or has expired." });
      return;
    }
    await db.updateUser(user.familyId, user.id, { passwordHash: await bcrypt.hash(password, 10) });
    await db.clearResetToken(user.familyId, user.id);
    res.json({ message: "Password updated. You can now sign in." });
  } catch (error) {
    next(error);
  }
});

/* -------------------------------------------------------------------------- */
/* Team (public within tenant) + user management (admin)                      */
/* -------------------------------------------------------------------------- */

app.get("/team", async (req, res, next) => {
  try {
    const users = await db.listUsers(req.familyId);
    res.json(
      users.map((u) => ({
        id: u.id,
        username: u.username,
        displayName: u.displayName || "",
        role: u.role,
        photoUrl: u.photoUrl || "",
        bio: u.bio || "",
        email: u.email || "",
        phone: u.phone || "",
      }))
    );
  } catch (error) {
    next(error);
  }
});

app.get("/users", requireAuth, requireAdmin, async (req, res, next) => {
  try {
    res.json((await db.listUsers(req.familyId)).map(publicUser));
  } catch (error) {
    next(error);
  }
});

app.post("/users", requireAuth, requireAdmin, async (req, res, next) => {
  try {
    const username = String(req.body.username || "").trim();
    const email = String(req.body.email || "").trim();
    const password = String(req.body.password || "");
    const role = req.body.role === "admin" ? "admin" : "editor";
    if (!username) {
      res.status(400).json({ message: "Username is required." });
      return;
    }
    if (password.length < PASSWORD_MIN_LENGTH) {
      res.status(400).json({ message: `Password must be at least ${PASSWORD_MIN_LENGTH} characters.` });
      return;
    }
    if (email && !isValidEmail(email)) {
      res.status(400).json({ message: "Please provide a valid email address." });
      return;
    }
    if (await db.getUserByUsername(req.familyId, username)) {
      res.status(409).json({ message: "That username is already taken." });
      return;
    }
    if (email && (await db.getUserByEmail(req.familyId, email))) {
      res.status(409).json({ message: "That email is already in use." });
      return;
    }
    const created = await db.createUser(req.familyId, {
      username,
      email,
      passwordHash: await bcrypt.hash(password, 10),
      role,
      displayName: String(req.body.displayName || "").trim(),
      photoUrl: String(req.body.photoUrl || "").trim(),
      bio: String(req.body.bio || "").trim(),
      phone: String(req.body.phone || "").trim(),
    });
    logAudit(req, "user.create", `Created ${role} "${username}"`);
    res.status(201).json(publicUser(created));
  } catch (error) {
    next(error);
  }
});

app.put("/users/:id", requireAuth, requireAdmin, async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    const user = await db.getUserById(req.familyId, id);
    if (!user) {
      res.status(404).json({ message: "User not found." });
      return;
    }
    const prevRole = user.role;
    const editingProtectedByOther = user.isMaster && req.user.id !== user.id;
    if (editingProtectedByOther && req.body.password !== undefined && req.body.password !== "") {
      res.status(403).json({ message: "Only the account owner can change this account's password." });
      return;
    }
    if (editingProtectedByOther && req.body.role !== undefined && req.body.role !== user.role) {
      res.status(403).json({ message: "This account's role is protected and cannot be changed." });
      return;
    }

    const patch = {};
    if (req.body.email !== undefined) {
      const email = String(req.body.email || "").trim();
      if (email && !isValidEmail(email)) {
        res.status(400).json({ message: "Please provide a valid email address." });
        return;
      }
      if (email) {
        const other = await db.getUserByEmail(req.familyId, email);
        if (other && other.id !== id) {
          res.status(409).json({ message: "That email is already in use." });
          return;
        }
      }
      patch.email = email;
    }
    if (req.body.role !== undefined) {
      const role = req.body.role === "admin" ? "admin" : "editor";
      if (user.role === "admin" && role !== "admin" && (await db.adminCount(req.familyId)) <= 1) {
        res.status(400).json({ message: "Cannot remove the last admin." });
        return;
      }
      patch.role = role;
    }
    if (req.body.password !== undefined && req.body.password !== "") {
      const password = String(req.body.password);
      if (password.length < PASSWORD_MIN_LENGTH) {
        res.status(400).json({ message: `Password must be at least ${PASSWORD_MIN_LENGTH} characters.` });
        return;
      }
      patch.passwordHash = await bcrypt.hash(password, 10);
    }
    if (req.body.displayName !== undefined) patch.displayName = String(req.body.displayName || "").trim();
    if (req.body.photoUrl !== undefined) patch.photoUrl = String(req.body.photoUrl || "").trim();
    if (req.body.bio !== undefined) patch.bio = String(req.body.bio || "").trim();
    if (req.body.phone !== undefined) patch.phone = String(req.body.phone || "").trim();

    const updated = await db.updateUser(req.familyId, id, patch);
    if (patch.role && patch.role !== prevRole) {
      logAudit(req, "user.role_change", `Changed "${user.username}" from ${prevRole} to ${patch.role}`);
    }
    const changes = [];
    if (patch.passwordHash) changes.push("password");
    if (patch.email !== undefined) changes.push("email");
    if (["displayName", "photoUrl", "bio", "phone"].some((k) => patch[k] !== undefined)) changes.push("profile");
    if (changes.length) logAudit(req, "user.update", `Updated "${user.username}" (${changes.join(", ")})`);
    res.json(publicUser(updated));
  } catch (error) {
    next(error);
  }
});

app.delete("/users/:id", requireAuth, requireAdmin, async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    const user = await db.getUserById(req.familyId, id);
    if (!user) {
      res.status(404).json({ message: "User not found." });
      return;
    }
    if (user.isMaster && req.user.id !== user.id) {
      res.status(403).json({ message: "This account is protected and cannot be deleted." });
      return;
    }
    if (user.role === "admin" && (await db.adminCount(req.familyId)) <= 1) {
      res.status(400).json({ message: "Cannot delete the last admin." });
      return;
    }
    await db.deleteUser(req.familyId, id);
    logAudit(req, "user.delete", `Deleted ${user.role} "${user.username}"`);
    res.status(204).send();
  } catch (error) {
    next(error);
  }
});

/* -------------------------------------------------------------------------- */
/* Family, news, members                                                      */
/* -------------------------------------------------------------------------- */

app.get("/family", async (req, res, next) => {
  try {
    res.json(await db.getFamily(req.familyId));
  } catch (error) {
    next(error);
  }
});

app.put("/family", requireAuth, requireAdmin, async (req, res, next) => {
  try {
    const patch = {};
    if (req.body.familyName != null) patch.familyName = String(req.body.familyName).trim() || "FamilyName";
    if (req.body.description != null) patch.description = String(req.body.description).trim();
    if (req.body.visibility != null) patch.visibility = req.body.visibility;
    if (req.body.logoUrl != null) patch.logoUrl = req.body.logoUrl;
    if (req.body.faviconUrl != null) patch.faviconUrl = req.body.faviconUrl;
    if (req.body.contactEmail != null) patch.contactEmail = String(req.body.contactEmail).trim();
    if (req.body.contactPhone != null) patch.contactPhone = String(req.body.contactPhone).trim();
    if (Array.isArray(req.body.contributors)) {
      patch.contributors = req.body.contributors
        .filter((c) => c && String(c.name || "").trim())
        .map((c, i) => ({
          id: Number(c.id) || i + 1,
          name: String(c.name).trim(),
          role: String(c.role || "").trim(),
          note: String(c.note || "").trim(),
          photoUrl: String(c.photoUrl || "").trim(),
        }));
    }
    if (Array.isArray(req.body.heroSlides)) {
      patch.heroSlides = req.body.heroSlides
        .filter((s) => s && String(s.photoUrl || "").trim())
        .map((s, i) => ({ id: Number(s.id) || i + 1, photoUrl: String(s.photoUrl).trim(), title: String(s.title || "").trim(), caption: String(s.caption || "").trim() }));
    }
    const family = await db.updateFamily(req.familyId, patch);
    const what = Array.isArray(req.body.heroSlides) && req.body.familyName == null && !Array.isArray(req.body.contributors) ? "home hero carousel" : Array.isArray(req.body.contributors) && req.body.familyName == null ? "contributors" : "archive settings";
    logAudit(req, "settings.update", `Updated ${what}`);
    res.json(family);
  } catch (error) {
    next(error);
  }
});

app.get("/news", async (req, res, next) => {
  try {
    res.json(await db.getNews(req.familyId));
  } catch (error) {
    next(error);
  }
});

app.put("/news", requireAuth, async (req, res, next) => {
  try {
    const news = await db.setNews(req.familyId, { posts: req.body?.posts, events: req.body?.events });
    logAudit(req, "news.update", `Updated news (${news.posts.length} posts, ${news.events.length} events)`);
    res.json(news);
  } catch (error) {
    next(error);
  }
});

app.get("/members", async (req, res, next) => {
  try {
    res.json(await db.listMembers(req.familyId));
  } catch (error) {
    next(error);
  }
});

app.put("/members", requireAuth, async (req, res, next) => {
  try {
    if (!Array.isArray(req.body)) {
      res.status(400).json({ message: "Expected an array of members." });
      return;
    }
    const before = await db.listMembers(req.familyId);
    const saved = await db.replaceMembers(req.familyId, req.body);
    auditMemberChanges(req, before, saved);
    res.json(saved);
  } catch (error) {
    next(error);
  }
});

app.post("/members", requireAuth, async (req, res, next) => {
  try {
    const members = await db.listMembers(req.familyId);
    const nextId = members.length === 0 ? 1 : Math.max(...members.map((m) => m.id)) + 1;
    const newMember = { ...req.body, id: req.body.id || nextId };
    const saved = await db.replaceMembers(req.familyId, [...members, newMember]);
    logAudit(req, "member.create", `Added "${newMember.fullName}" (#${newMember.id})`);
    res.status(201).json(saved.find((m) => m.id === newMember.id));
  } catch (error) {
    next(error);
  }
});

app.delete("/members/:id", requireAuth, async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    const members = await db.listMembers(req.familyId);
    const member = members.find((m) => m.id === id);
    if (!member) {
      res.status(404).json({ message: "Member not found." });
      return;
    }
    if (member.fatherId == null) {
      res.status(400).json({ message: "Root father cannot be deleted." });
      return;
    }
    if (members.some((m) => m.fatherId === id)) {
      res.status(400).json({ message: "Cannot delete a member with children." });
      return;
    }
    await db.replaceMembers(req.familyId, members.filter((m) => m.id !== id));
    logAudit(req, "member.delete", `Deleted "${member.fullName}" (#${id})`);
    res.status(204).send();
  } catch (error) {
    next(error);
  }
});

/* -------------------------------------------------------------------------- */
/* Backup & restore (admin only) — scoped to the current family               */
/* -------------------------------------------------------------------------- */

const BACKUP_APP_ID = "hamro-vanshavali";

function csvCell(value) {
  if (value == null) return "";
  const str = String(value);
  return /[",\n]/.test(str) ? `"${str.replace(/"/g, '""')}"` : str;
}

function membersToCsv(members) {
  const cols = [
    ["id", (m) => m.id],
    ["fullName", (m) => m.fullName],
    ["nameNe", (m) => m.nameNe],
    ["fatherId", (m) => m.fatherId],
    ["gender", (m) => m.gender],
    ["generationLevel", (m) => m.generationLevel],
    ["profession", (m) => m.profession],
    ["country", (m) => m.address?.country],
    ["district", (m) => m.address?.district],
    ["municipality", (m) => m.address?.municipality],
    ["ward", (m) => m.address?.ward],
    ["dob", (m) => m.dob],
    ["dateOfDeath", (m) => m.dateOfDeath],
    ["isDeceased", (m) => m.isDeceased],
    ["mobile", (m) => m.mobile],
    ["email", (m) => m.email],
    ["photo", (m) => m.photo],
  ];
  return [cols.map(([n]) => n).join(","), ...members.map((m) => cols.map(([, g]) => csvCell(g(m))).join(","))].join("\n");
}

app.get("/backup", requireAuth, requireAdmin, async (req, res, next) => {
  try {
    const members = await db.listMembers(req.familyId);
    const family = await db.getFamily(req.familyId);
    const users = await db.listUsers(req.familyId);
    const news = await db.getNews(req.familyId);

    const zip = new AdmZip();
    zip.addFile("manifest.json", Buffer.from(JSON.stringify({ app: BACKUP_APP_ID, version: 1, createdAt: new Date().toISOString(), subdomain: req.family.subdomain, counts: { members: members.length, users: users.length } }, null, 2)));
    zip.addFile("data/members.json", Buffer.from(JSON.stringify(members, null, 2)));
    zip.addFile("data/family.json", Buffer.from(JSON.stringify(family, null, 2)));
    zip.addFile("data/users.json", Buffer.from(JSON.stringify(users, null, 2)));
    zip.addFile("data/news.json", Buffer.from(JSON.stringify(news, null, 2)));
    zip.addFile("members.csv", Buffer.from(membersToCsv(members)));

    const uploadsDir = path.join(__dirname, "uploads");
    if (await fs.pathExists(uploadsDir)) {
      for (const name of await fs.readdir(uploadsDir)) {
        const full = path.join(uploadsDir, name);
        if ((await fs.stat(full)).isFile()) zip.addLocalFile(full, "uploads");
      }
    }

    const stamp = new Date().toISOString().slice(0, 10);
    res.setHeader("Content-Type", "application/zip");
    res.setHeader("Content-Disposition", `attachment; filename="hamro-backup-${req.family.subdomain}-${stamp}.zip"`);
    logAudit(req, "backup.download", `Downloaded backup (${members.length} members)`);
    res.send(zip.toBuffer());
  } catch (error) {
    next(error);
  }
});

app.post("/restore", requireAuth, requireAdmin, express.raw({ type: ["application/zip", "application/octet-stream"], limit: "200mb" }), async (req, res, next) => {
  try {
    if (!req.body || !req.body.length) {
      res.status(400).json({ message: "No backup file was uploaded." });
      return;
    }
    let zip;
    try {
      zip = new AdmZip(req.body);
    } catch {
      res.status(400).json({ message: "That file is not a valid .zip archive." });
      return;
    }
    const manifestEntry = zip.getEntry("manifest.json");
    if (!manifestEntry) {
      res.status(400).json({ message: "Not a Hamro Vanshavali backup (manifest.json missing)." });
      return;
    }
    let manifest;
    try {
      manifest = JSON.parse(zip.readAsText(manifestEntry));
    } catch {
      manifest = null;
    }
    if (!manifest || manifest.app !== BACKUP_APP_ID) {
      res.status(400).json({ message: "Not a Hamro Vanshavali backup file." });
      return;
    }
    const readJsonEntry = (name) => {
      const entry = zip.getEntry(name);
      if (!entry) return undefined;
      try {
        return JSON.parse(zip.readAsText(entry));
      } catch {
        return undefined;
      }
    };
    const members = readJsonEntry("data/members.json");
    const family = readJsonEntry("data/family.json");
    const users = readJsonEntry("data/users.json");
    const news = readJsonEntry("data/news.json");

    if (members !== undefined && !Array.isArray(members)) {
      res.status(400).json({ message: "Backup is corrupt: members data is invalid." });
      return;
    }
    if (users !== undefined && (!Array.isArray(users) || !users.some((u) => u && u.role === "admin" && u.passwordHash))) {
      res.status(400).json({ message: "Backup is corrupt: no usable admin account in users data." });
      return;
    }

    if (family && typeof family === "object") await db.updateFamily(req.familyId, family);
    if (Array.isArray(users)) await db.replaceUsers(req.familyId, users);
    if (Array.isArray(members)) await db.replaceMembers(req.familyId, members);
    if (news && typeof news === "object") await db.setNews(req.familyId, news);

    const uploadsDir = path.join(__dirname, "uploads");
    await fs.ensureDir(uploadsDir);
    let photoCount = 0;
    for (const entry of zip.getEntries()) {
      if (entry.isDirectory || !entry.entryName.startsWith("uploads/")) continue;
      const base = path.basename(entry.entryName);
      if (!base) continue;
      await fs.writeFile(path.join(uploadsDir, base), entry.getData());
      photoCount += 1;
    }

    logAudit(req, "restore", `Restored backup (${Array.isArray(members) ? members.length : 0} members, ${photoCount} photos)`);
    res.json({ message: "Backup restored.", counts: { members: Array.isArray(members) ? members.length : null, users: Array.isArray(users) ? users.length : null, photos: photoCount } });
  } catch (error) {
    next(error);
  }
});

/* -------------------------------------------------------------------------- */
/* Audit log (admin only)                                                     */
/* -------------------------------------------------------------------------- */

app.get("/audit", requireAuth, requireAdmin, async (req, res, next) => {
  try {
    const limit = Math.min(Number(req.query.limit) || 200, 2000);
    res.json(await db.listAudit(req.familyId, limit));
  } catch (error) {
    next(error);
  }
});

app.delete("/audit", requireAuth, requireAdmin, async (req, res, next) => {
  try {
    await db.clearAudit(req.familyId);
    logAudit(req, "audit.clear", "Cleared the audit log");
    res.json({ message: "Audit log cleared." });
  } catch (error) {
    next(error);
  }
});

// eslint-disable-next-line no-unused-vars
app.use((error, _req, res, _next) => {
  const status = error.status || 500;
  if (status >= 500) console.error("Unhandled error:", error);
  res.status(status).json({ message: status >= 500 && IS_PRODUCTION ? "Server error" : error.message || "Server error" });
});

ensureSchema()
  .then(() => {
    app.listen(PORT, () => console.log(`Server running on port ${PORT} (MySQL multi-tenant)`));
  })
  .catch((err) => {
    console.error("FATAL: could not initialize database schema:", err.message);
    process.exit(1);
  });
