// Tenant-scoped data access. Every function takes a familyId (the tenant) so
// no query can ever cross families. The shapes returned match the existing JSON
// API contract exactly, so routes and the frontend don't need to change shape.
const pool = require("./pool");

// MariaDB returns JSON columns as strings (JSON is LONGTEXT there); MySQL 8
// returns them already parsed. This handles both safely.
function parseJson(value, fallback) {
  if (value == null) return fallback;
  if (typeof value === "string") {
    try {
      return JSON.parse(value);
    } catch {
      return fallback;
    }
  }
  return value;
}

/* -------------------------------------------------------------------------- */
/* Families (tenants)                                                         */
/* -------------------------------------------------------------------------- */

function rowToFamily(row) {
  if (!row) return null;
  return {
    id: row.id,
    subdomain: row.subdomain,
    familyName: row.family_name,
    description: row.description || "",
    totalGenerations: row.total_generations,
    totalMembers: row.total_members,
    ...(row.logo_url ? { logoUrl: row.logo_url } : {}),
    ...(row.favicon_url ? { faviconUrl: row.favicon_url } : {}),
    ...(row.contact_email ? { contactEmail: row.contact_email } : {}),
    ...(row.contact_phone ? { contactPhone: row.contact_phone } : {}),
    ...(row.visibility ? { visibility: parseJson(row.visibility, undefined) } : {}),
    contributors: parseJson(row.contributors, []),
    heroSlides: parseJson(row.hero_slides, []),
  };
}

async function getFamilyBySubdomain(subdomain) {
  const [rows] = await pool.query("SELECT * FROM families WHERE subdomain = ? LIMIT 1", [String(subdomain).toLowerCase()]);
  return rows[0] || null; // raw row (has id) for tenant resolution
}

async function getFamily(familyId) {
  const [rows] = await pool.query("SELECT * FROM families WHERE id = ? LIMIT 1", [familyId]);
  return rowToFamily(rows[0]);
}

async function listFamilies() {
  const [rows] = await pool.query("SELECT * FROM families ORDER BY id");
  return rows.map(rowToFamily);
}

const FAMILY_COLUMN = {
  familyName: "family_name",
  description: "description",
  subdomain: "subdomain",
  totalGenerations: "total_generations",
  totalMembers: "total_members",
  logoUrl: "logo_url",
  faviconUrl: "favicon_url",
  contactEmail: "contact_email",
  contactPhone: "contact_phone",
  visibility: "visibility",
  contributors: "contributors",
  heroSlides: "hero_slides",
};
const FAMILY_JSON_FIELDS = new Set(["visibility", "contributors", "heroSlides"]);

/** Merge update: only the provided keys are written. */
async function updateFamily(familyId, patch) {
  const sets = [];
  const values = [];
  for (const [key, col] of Object.entries(FAMILY_COLUMN)) {
    if (patch[key] === undefined) continue;
    sets.push(`${col} = ?`);
    values.push(FAMILY_JSON_FIELDS.has(key) ? JSON.stringify(patch[key]) : patch[key]);
  }
  if (sets.length) {
    values.push(familyId);
    await pool.query(`UPDATE families SET ${sets.join(", ")} WHERE id = ?`, values);
  }
  return getFamily(familyId);
}

async function createFamily({ subdomain, familyName, description, visibility }) {
  const [result] = await pool.query(
    `INSERT INTO families (subdomain, family_name, description, visibility, contributors, hero_slides)
     VALUES (?, ?, ?, ?, JSON_ARRAY(), JSON_ARRAY())`,
    [String(subdomain).toLowerCase(), familyName, description || "", visibility ? JSON.stringify(visibility) : null]
  );
  return result.insertId;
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
  const ids = new Set(members.map((m) => m.id));
  const rootCount = members.filter((m) => m.fatherId == null).length;
  if (members.length > 0 && rootCount !== 1) return "Exactly one root father is required.";
  for (const member of members) {
    if (!member.fullName || !String(member.fullName).trim()) return "Every member needs a name.";
    if (member.fatherId != null && !ids.has(member.fatherId)) return `${member.fullName} has a missing father.`;
    if (member.fatherId === member.id) return `${member.fullName} cannot be their own father.`;
  }
  const visiting = new Set();
  const visited = new Set();
  const byId = new Map(members.map((m) => [m.id, m]));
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

function recalcLevels(members) {
  const byId = new Map(members.map((m) => [m.id, m]));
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
  return members.map((m) => ({ ...m, generationLevel: getLevel(m) }));
}

async function listMembers(familyId) {
  const [rows] = await pool.query("SELECT data FROM members WHERE family_id = ? ORDER BY id", [familyId]);
  return rows.map((r) => normalizeMember(parseJson(r.data, {})));
}

/** Replace the whole member set for a family (matches the old writeMembers). */
async function replaceMembers(familyId, members) {
  const normalized = members.map(normalizeMember);
  const recalculated = recalcLevels(normalized);
  const error = validateTree(recalculated);
  if (error) {
    const e = new Error(error);
    e.status = 400;
    throw e;
  }
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    await conn.query("DELETE FROM members WHERE family_id = ?", [familyId]);
    if (recalculated.length) {
      const values = recalculated.map((m) => [familyId, m.id, m.fatherId ?? null, m.generationLevel, JSON.stringify(m)]);
      await conn.query("INSERT INTO members (family_id, id, father_id, generation_level, data) VALUES ?", [values]);
    }
    await conn.query("UPDATE families SET total_members = ?, total_generations = ? WHERE id = ?", [
      recalculated.length,
      recalculated.reduce((max, m) => Math.max(max, m.generationLevel), 0),
      familyId,
    ]);
    await conn.commit();
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }
  return recalculated;
}

/* -------------------------------------------------------------------------- */
/* Users                                                                      */
/* -------------------------------------------------------------------------- */

function rowToUser(row) {
  if (!row) return null;
  return {
    id: row.id,
    familyId: row.family_id,
    username: row.username,
    email: row.email || "",
    passwordHash: row.password_hash,
    role: row.role,
    isMaster: Boolean(row.is_master),
    displayName: row.display_name || "",
    photoUrl: row.photo_url || "",
    bio: row.bio || "",
    phone: row.phone || "",
    resetTokenHash: row.reset_token_hash || undefined,
    resetTokenExpiry: row.reset_token_expiry || undefined,
    createdAt: row.created_at,
  };
}

async function listUsers(familyId) {
  const [rows] = await pool.query("SELECT * FROM users WHERE family_id = ? ORDER BY id", [familyId]);
  return rows.map(rowToUser);
}

async function getUserById(familyId, id) {
  const [rows] = await pool.query("SELECT * FROM users WHERE family_id = ? AND id = ? LIMIT 1", [familyId, id]);
  return rowToUser(rows[0]);
}

async function getUserByUsername(familyId, username) {
  const [rows] = await pool.query("SELECT * FROM users WHERE family_id = ? AND LOWER(username) = LOWER(?) LIMIT 1", [familyId, username]);
  return rowToUser(rows[0]);
}

async function getUserByEmail(familyId, email) {
  const [rows] = await pool.query("SELECT * FROM users WHERE family_id = ? AND LOWER(email) = LOWER(?) AND email <> '' LIMIT 1", [familyId, email]);
  return rowToUser(rows[0]);
}

async function getUserByResetToken(tokenHash) {
  const [rows] = await pool.query("SELECT * FROM users WHERE reset_token_hash = ? AND reset_token_expiry > ? LIMIT 1", [tokenHash, Date.now()]);
  return rowToUser(rows[0]);
}

async function adminCount(familyId) {
  const [rows] = await pool.query("SELECT COUNT(*) AS n FROM users WHERE family_id = ? AND role = 'admin'", [familyId]);
  return rows[0].n;
}

async function createUser(familyId, u) {
  const [result] = await pool.query(
    `INSERT INTO users (family_id, username, email, password_hash, role, is_master, display_name, photo_url, bio, phone)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      familyId,
      u.username,
      u.email || "",
      u.passwordHash,
      u.role === "admin" ? "admin" : "editor",
      u.isMaster ? 1 : 0,
      u.displayName || "",
      u.photoUrl || "",
      u.bio || "",
      u.phone || "",
    ]
  );
  return getUserById(familyId, result.insertId);
}

const USER_COLUMN = {
  email: "email",
  passwordHash: "password_hash",
  role: "role",
  displayName: "display_name",
  photoUrl: "photo_url",
  bio: "bio",
  phone: "phone",
  resetTokenHash: "reset_token_hash",
  resetTokenExpiry: "reset_token_expiry",
};

async function updateUser(familyId, id, patch) {
  const sets = [];
  const values = [];
  for (const [key, col] of Object.entries(USER_COLUMN)) {
    if (patch[key] === undefined) continue;
    sets.push(`${col} = ?`);
    values.push(patch[key] === undefined ? null : patch[key]);
  }
  if (sets.length) {
    values.push(familyId, id);
    await pool.query(`UPDATE users SET ${sets.join(", ")} WHERE family_id = ? AND id = ?`, values);
  }
  return getUserById(familyId, id);
}

async function clearResetToken(familyId, id) {
  await pool.query("UPDATE users SET reset_token_hash = NULL, reset_token_expiry = NULL WHERE family_id = ? AND id = ?", [familyId, id]);
}

async function deleteUser(familyId, id) {
  await pool.query("DELETE FROM users WHERE family_id = ? AND id = ?", [familyId, id]);
}

/** Replace all users for a family (used by restore). Preserves password hashes. */
async function replaceUsers(familyId, users) {
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    await conn.query("DELETE FROM users WHERE family_id = ?", [familyId]);
    for (const u of users) {
      await conn.query(
        `INSERT INTO users (family_id, username, email, password_hash, role, is_master, display_name, photo_url, bio, phone)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          familyId,
          u.username,
          u.email || "",
          u.passwordHash,
          u.role === "admin" ? "admin" : "editor",
          u.isMaster ? 1 : 0,
          u.displayName || "",
          u.photoUrl || "",
          u.bio || "",
          u.phone || "",
        ]
      );
    }
    await conn.commit();
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }
}

/* -------------------------------------------------------------------------- */
/* News                                                                       */
/* -------------------------------------------------------------------------- */

async function getNews(familyId) {
  const [rows] = await pool.query("SELECT posts, events FROM news WHERE family_id = ? LIMIT 1", [familyId]);
  if (!rows[0]) return { posts: [], events: [] };
  return { posts: parseJson(rows[0].posts, []), events: parseJson(rows[0].events, []) };
}

async function setNews(familyId, news) {
  const posts = Array.isArray(news.posts) ? news.posts : [];
  const events = Array.isArray(news.events) ? news.events : [];
  await pool.query(
    `INSERT INTO news (family_id, posts, events) VALUES (?, ?, ?)
     ON DUPLICATE KEY UPDATE posts = VALUES(posts), events = VALUES(events)`,
    [familyId, JSON.stringify(posts), JSON.stringify(events)]
  );
  return { posts, events };
}

/* -------------------------------------------------------------------------- */
/* Audit                                                                      */
/* -------------------------------------------------------------------------- */

async function appendAudit(familyId, entry) {
  await pool.query(
    "INSERT INTO audit_log (family_id, at, actor_id, actor_username, action, detail, ip) VALUES (?, ?, ?, ?, ?, ?, ?)",
    [familyId, new Date(entry.at), entry.actorId ?? null, entry.actorUsername || "unknown", entry.action, entry.detail || "", entry.ip || ""]
  );
}

async function listAudit(familyId, limit) {
  const [rows] = await pool.query("SELECT * FROM audit_log WHERE family_id = ? ORDER BY id DESC LIMIT ?", [familyId, limit]);
  return rows.map((r) => ({
    id: String(r.id),
    at: r.at,
    actorId: r.actor_id,
    actorUsername: r.actor_username,
    action: r.action,
    detail: r.detail,
    ip: r.ip,
  }));
}

async function clearAudit(familyId) {
  await pool.query("DELETE FROM audit_log WHERE family_id = ?", [familyId]);
}

module.exports = {
  rowToFamily,
  getFamilyBySubdomain,
  getFamily,
  listFamilies,
  updateFamily,
  createFamily,
  normalizeMember,
  listMembers,
  replaceMembers,
  rowToUser,
  listUsers,
  getUserById,
  getUserByUsername,
  getUserByEmail,
  getUserByResetToken,
  replaceUsers,
  adminCount,
  createUser,
  updateUser,
  clearResetToken,
  deleteUser,
  getNews,
  setNews,
  appendAudit,
  listAudit,
  clearAudit,
};
