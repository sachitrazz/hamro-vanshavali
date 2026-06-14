require("dotenv").config();
const express = require("express");
const cors = require("cors");
const fs = require("fs-extra");
const path = require("path");
const crypto = require("crypto");
const bcrypt = require("bcryptjs");
const nodemailer = require("nodemailer");

const app = express();
const PORT = Number(process.env.PORT || 5000);
const dataDir = path.join(__dirname, "data");
const membersPath = path.join(dataDir, "members.json");
const familyPath = path.join(dataDir, "family.json");
const adminPath = path.join(dataDir, "admin.json");
const usersPath = path.join(dataDir, "users.json");

const AUTH_SECRET = process.env.AUTH_SECRET || "dev-insecure-secret-change-me";
const APP_URL = process.env.APP_URL || "http://localhost:5173";
const RESET_TOKEN_TTL_MS = 1000 * 60 * 30; // 30 minutes

app.use(cors());
app.use(express.json({ limit: "20mb" }));
app.use("/uploads", express.static(path.join(__dirname, "uploads")));

async function ensureDatabase() {
  await fs.ensureDir(dataDir);
  if (!(await fs.pathExists(membersPath))) await fs.writeJson(membersPath, [], { spaces: 2 });
  if (!(await fs.pathExists(familyPath))) {
    await fs.writeJson(
      familyPath,
      {
        id: 1,
        familyName: "FamilyName",
        subdomain: "familyname",
        description: "A living archive of family records, branches, portraits, and stories.",
        totalGenerations: 0,
        totalMembers: 0,
      },
      { spaces: 2 }
    );
  }
  if (!(await fs.pathExists(adminPath))) {
    await fs.writeJson(adminPath, { username: "admin", password: "password" }, { spaces: 2 });
  }

  // Seed the users store, migrating the legacy plaintext admin if present.
  if (!(await fs.pathExists(usersPath))) {
    const legacy = await fs.readJson(adminPath).catch(() => ({ username: "admin", password: "password" }));
    const seeded = [
      {
        id: 1,
        username: legacy.username || "admin",
        email: legacy.email || "",
        passwordHash: await bcrypt.hash(legacy.password || "password", 10),
        role: "admin",
        createdAt: new Date().toISOString(),
      },
    ];
    await fs.writeJson(usersPath, seeded, { spaces: 2 });
  }
}

/* -------------------------------------------------------------------------- */
/* Members                                                                    */
/* -------------------------------------------------------------------------- */

function normalizeMember(member) {
  const { photoCaption, documentUrl, documentLabel, ...rest } = member;
  return {
    ...rest,
    fatherId: rest.fatherId == null ? undefined : Number(rest.fatherId),
    gender: rest.gender === "Female" ? "Female" : "Male",
    generationLevel: Number(rest.generationLevel || 1),
    address: {
      country: rest.address?.country || "Nepal",
      district: rest.address?.district || "",
      municipality: rest.address?.municipality || "",
      ward: rest.address?.ward ?? undefined,
      tole: rest.address?.tole || undefined,
    },
    dob: rest.dob || "",
    isDeceased: Boolean(rest.isDeceased),
  };
}

function validateTree(members) {
  const ids = new Set(members.map((member) => member.id));
  const rootCount = members.filter((member) => member.fatherId == null).length;
  if (members.length > 0 && rootCount !== 1) return "Exactly one root father is required.";

  for (const member of members) {
    if (!member.fullName || !String(member.fullName).trim()) return "Every member needs a name.";
    if (member.fatherId != null && !ids.has(member.fatherId)) return `${member.fullName} has a missing father.`;
    if (member.fatherId === member.id) return `${member.fullName} cannot be their own father.`;
  }

  const visiting = new Set();
  const visited = new Set();
  const byId = new Map(members.map((member) => [member.id, member]));

  function visit(member) {
    if (visited.has(member.id)) return false;
    if (visiting.has(member.id)) return true;
    visiting.add(member.id);
    const father = member.fatherId == null ? null : byId.get(member.fatherId);
    if (father && visit(father)) return true;
    visiting.delete(member.id);
    visited.add(member.id);
    return false;
  }

  return members.some(visit) ? "Family tree cannot contain circular father relationships." : null;
}

async function readMembers() {
  await ensureDatabase();
  const members = await fs.readJson(membersPath);
  return members.map(normalizeMember);
}

async function writeMembers(members) {
  const normalized = members.map(normalizeMember);
  const byId = new Map(normalized.map((m) => [m.id, m]));
  const memo = new Map();

  function getLevel(member) {
    if (memo.has(member.id)) return memo.get(member.id);
    if (member.fatherId == null) {
      memo.set(member.id, 1);
      return 1;
    }
    const father = byId.get(member.fatherId);
    if (!father) {
      memo.set(member.id, 1);
      return 1;
    }
    const level = getLevel(father) + 1;
    memo.set(member.id, level);
    return level;
  }

  const recalculated = normalized.map((m) => ({ ...m, generationLevel: getLevel(m) }));

  const error = validateTree(recalculated);
  if (error) {
    const treeError = new Error(error);
    treeError.status = 400;
    throw treeError;
  }
  await fs.writeJson(membersPath, recalculated, { spaces: 2 });
  return recalculated;
}

/* -------------------------------------------------------------------------- */
/* Users & auth                                                               */
/* -------------------------------------------------------------------------- */

async function readUsers() {
  await ensureDatabase();
  return fs.readJson(usersPath);
}

async function writeUsers(users) {
  await fs.writeJson(usersPath, users, { spaces: 2 });
}

function publicUser(user) {
  return {
    id: user.id,
    username: user.username,
    email: user.email || "",
    role: user.role,
    createdAt: user.createdAt,
  };
}

function adminCount(users) {
  return users.filter((user) => user.role === "admin").length;
}

function sha256(value) {
  return crypto.createHash("sha256").update(value).digest("hex");
}

function signToken(user) {
  const payload = Buffer.from(
    JSON.stringify({ id: user.id, username: user.username, role: user.role, iat: Date.now() })
  ).toString("base64url");
  const sig = crypto.createHmac("sha256", AUTH_SECRET).update(payload).digest("base64url");
  return `${payload}.${sig}`;
}

function verifyToken(token) {
  if (!token) return null;
  const [payload, sig] = token.split(".");
  if (!payload || !sig) return null;
  const expected = crypto.createHmac("sha256", AUTH_SECRET).update(payload).digest("base64url");
  if (sig.length !== expected.length || !crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expected))) return null;
  try {
    return JSON.parse(Buffer.from(payload, "base64url").toString());
  } catch {
    return null;
  }
}

async function requireAuth(req, res, next) {
  try {
    const header = req.headers.authorization || "";
    const token = header.startsWith("Bearer ") ? header.slice(7) : "";
    const decoded = verifyToken(token);
    if (!decoded) {
      res.status(401).json({ message: "Authentication required." });
      return;
    }
    const users = await readUsers();
    const user = users.find((item) => item.id === decoded.id);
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

function isValidEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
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

/* -------------------------------------------------------------------------- */
/* Routes — uploads, health                                                   */
/* -------------------------------------------------------------------------- */

app.post("/upload", async (req, res, next) => {
  try {
    const { fileName, base64Data } = req.body;
    if (!fileName || !base64Data) {
      res.status(400).json({ message: "File name and data are required." });
      return;
    }
    const uploadsDir = path.join(__dirname, "uploads");
    await fs.ensureDir(uploadsDir);
    const base64Image = base64Data.replace(/^data:image\/\w+;base64,/, "");
    const buffer = Buffer.from(base64Image, "base64");
    const ext = path.extname(fileName) || ".jpg";
    const uniqueName = `${Date.now()}-${Math.random().toString(36).substring(2, 8)}${ext}`;
    await fs.writeFile(path.join(uploadsDir, uniqueName), buffer);
    res.json({ url: `/uploads/${uniqueName}` });
  } catch (error) {
    next(error);
  }
});

app.get("/health", (_req, res) => {
  res.json({ ok: true });
});

/* -------------------------------------------------------------------------- */
/* Routes — auth                                                              */
/* -------------------------------------------------------------------------- */

app.post("/auth/login", async (req, res, next) => {
  try {
    const username = String(req.body.username || "").trim();
    const password = String(req.body.password || "");
    const users = await readUsers();
    const user = users.find((item) => item.username.toLowerCase() === username.toLowerCase());
    if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
      res.status(401).json({ message: "Invalid credentials" });
      return;
    }
    res.json({ token: signToken(user), user: publicUser(user) });
  } catch (error) {
    next(error);
  }
});

app.get("/auth/me", requireAuth, (req, res) => {
  res.json(publicUser(req.user));
});

app.post("/auth/change-password", requireAuth, async (req, res, next) => {
  try {
    const currentPassword = String(req.body.currentPassword || "");
    const newPassword = String(req.body.newPassword || "");
    if (newPassword.length < 6) {
      res.status(400).json({ message: "New password must be at least 6 characters." });
      return;
    }
    const users = await readUsers();
    const user = users.find((item) => item.id === req.user.id);
    if (!user || !(await bcrypt.compare(currentPassword, user.passwordHash))) {
      res.status(400).json({ message: "Current password is incorrect." });
      return;
    }
    user.passwordHash = await bcrypt.hash(newPassword, 10);
    await writeUsers(users);
    res.json({ message: "Password updated." });
  } catch (error) {
    next(error);
  }
});

app.post("/auth/forgot-password", async (req, res, next) => {
  try {
    const transporter = getTransporter();
    if (!transporter) {
      res.status(503).json({ message: "Email service is not configured. Set SMTP_HOST and related values in backend/.env." });
      return;
    }
    const email = String(req.body.email || "").trim().toLowerCase();
    const users = await readUsers();
    const user = users.find((item) => (item.email || "").toLowerCase() === email && email !== "");

    if (user) {
      const token = crypto.randomBytes(32).toString("hex");
      user.resetTokenHash = sha256(token);
      user.resetTokenExpiry = Date.now() + RESET_TOKEN_TTL_MS;
      await writeUsers(users);

      const link = `${APP_URL}/admin/reset-password?token=${token}`;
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

app.post("/auth/reset-password", async (req, res, next) => {
  try {
    const token = String(req.body.token || "");
    const password = String(req.body.password || "");
    if (password.length < 6) {
      res.status(400).json({ message: "Password must be at least 6 characters." });
      return;
    }
    const tokenHash = sha256(token);
    const users = await readUsers();
    const user = users.find((item) => item.resetTokenHash === tokenHash && Number(item.resetTokenExpiry) > Date.now());
    if (!user) {
      res.status(400).json({ message: "This reset link is invalid or has expired." });
      return;
    }
    user.passwordHash = await bcrypt.hash(password, 10);
    delete user.resetTokenHash;
    delete user.resetTokenExpiry;
    await writeUsers(users);
    res.json({ message: "Password updated. You can now sign in." });
  } catch (error) {
    next(error);
  }
});

/* -------------------------------------------------------------------------- */
/* Routes — user management (admin only)                                      */
/* -------------------------------------------------------------------------- */

app.get("/users", requireAuth, requireAdmin, async (_req, res, next) => {
  try {
    const users = await readUsers();
    res.json(users.map(publicUser));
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
    if (password.length < 6) {
      res.status(400).json({ message: "Password must be at least 6 characters." });
      return;
    }
    if (email && !isValidEmail(email)) {
      res.status(400).json({ message: "Please provide a valid email address." });
      return;
    }

    const users = await readUsers();
    if (users.some((item) => item.username.toLowerCase() === username.toLowerCase())) {
      res.status(409).json({ message: "That username is already taken." });
      return;
    }
    if (email && users.some((item) => (item.email || "").toLowerCase() === email.toLowerCase())) {
      res.status(409).json({ message: "That email is already in use." });
      return;
    }

    const nextId = users.length === 0 ? 1 : Math.max(...users.map((item) => item.id)) + 1;
    const newUser = {
      id: nextId,
      username,
      email,
      passwordHash: await bcrypt.hash(password, 10),
      role,
      createdAt: new Date().toISOString(),
    };
    users.push(newUser);
    await writeUsers(users);
    res.status(201).json(publicUser(newUser));
  } catch (error) {
    next(error);
  }
});

app.put("/users/:id", requireAuth, requireAdmin, async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    const users = await readUsers();
    const user = users.find((item) => item.id === id);
    if (!user) {
      res.status(404).json({ message: "User not found." });
      return;
    }

    if (req.body.email !== undefined) {
      const email = String(req.body.email || "").trim();
      if (email && !isValidEmail(email)) {
        res.status(400).json({ message: "Please provide a valid email address." });
        return;
      }
      if (email && users.some((item) => item.id !== id && (item.email || "").toLowerCase() === email.toLowerCase())) {
        res.status(409).json({ message: "That email is already in use." });
        return;
      }
      user.email = email;
    }

    if (req.body.role !== undefined) {
      const role = req.body.role === "admin" ? "admin" : "editor";
      if (user.role === "admin" && role !== "admin" && adminCount(users) <= 1) {
        res.status(400).json({ message: "Cannot remove the last admin." });
        return;
      }
      user.role = role;
    }

    if (req.body.password !== undefined && req.body.password !== "") {
      const password = String(req.body.password);
      if (password.length < 6) {
        res.status(400).json({ message: "Password must be at least 6 characters." });
        return;
      }
      user.passwordHash = await bcrypt.hash(password, 10);
    }

    await writeUsers(users);
    res.json(publicUser(user));
  } catch (error) {
    next(error);
  }
});

app.delete("/users/:id", requireAuth, requireAdmin, async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    const users = await readUsers();
    const user = users.find((item) => item.id === id);
    if (!user) {
      res.status(404).json({ message: "User not found." });
      return;
    }
    if (user.role === "admin" && adminCount(users) <= 1) {
      res.status(400).json({ message: "Cannot delete the last admin." });
      return;
    }
    await writeUsers(users.filter((item) => item.id !== id));
    res.status(204).send();
  } catch (error) {
    next(error);
  }
});

/* -------------------------------------------------------------------------- */
/* Routes — family & members                                                  */
/* -------------------------------------------------------------------------- */

app.get("/family", async (_req, res) => {
  await ensureDatabase();
  res.json(await fs.readJson(familyPath));
});

app.put("/family", async (req, res) => {
  await ensureDatabase();
  const family = {
    id: 1,
    familyName: String(req.body.familyName || "FamilyName").trim(),
    subdomain: String(req.body.subdomain || "familyname").trim(),
    description: String(req.body.description || "").trim(),
    totalGenerations: Number(req.body.totalGenerations || 0),
    totalMembers: Number(req.body.totalMembers || 0),
  };
  await fs.writeJson(familyPath, family, { spaces: 2 });
  res.json(family);
});

app.get("/members", async (_req, res) => {
  res.json(await readMembers());
});

app.put("/members", async (req, res, next) => {
  try {
    if (!Array.isArray(req.body)) {
      res.status(400).json({ message: "Expected an array of members." });
      return;
    }
    res.json(await writeMembers(req.body));
  } catch (error) {
    next(error);
  }
});

app.post("/members", async (req, res, next) => {
  try {
    const members = await readMembers();
    const nextId = members.length === 0 ? 1 : Math.max(...members.map((member) => member.id)) + 1;
    const newMember = normalizeMember({ ...req.body, id: req.body.id || nextId });
    const saved = await writeMembers([...members, newMember]);
    res.status(201).json(saved.find((member) => member.id === newMember.id));
  } catch (error) {
    next(error);
  }
});

app.delete("/members/:id", async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    const members = await readMembers();
    const member = members.find((item) => item.id === id);
    if (!member) {
      res.status(404).json({ message: "Member not found." });
      return;
    }
    if (member.fatherId == null) {
      res.status(400).json({ message: "Root father cannot be deleted." });
      return;
    }
    if (members.some((item) => item.fatherId === id)) {
      res.status(400).json({ message: "Cannot delete a member with children." });
      return;
    }
    await writeMembers(members.filter((item) => item.id !== id));
    res.status(204).send();
  } catch (error) {
    next(error);
  }
});

app.use((error, _req, res, _next) => {
  res.status(error.status || 500).json({ message: error.message || "Server error" });
});

ensureDatabase().then(() => {
  app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
  });
});
