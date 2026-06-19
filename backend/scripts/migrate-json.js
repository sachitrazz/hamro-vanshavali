// One-time migration: import the existing flat-file archive (backend/data/*.json)
// into MySQL as a single tenant. Idempotent on the family + users (skips dupes).
// Usage:
//   node scripts/migrate-json.js <subdomain>
require("dotenv").config();
const fs = require("fs-extra");
const path = require("path");
const { ensureSchema } = require("../db/schema");
const store = require("../db/store");
const pool = require("../db/pool");

async function main() {
  const subdomain = process.argv[2];
  if (!subdomain) {
    console.error("Usage: node scripts/migrate-json.js <subdomain>");
    process.exit(1);
  }
  await ensureSchema();
  const dataDir = path.join(__dirname, "..", "data");
  const family = await fs.readJson(path.join(dataDir, "family.json")).catch(() => ({}));
  const members = await fs.readJson(path.join(dataDir, "members.json")).catch(() => []);
  const users = await fs.readJson(path.join(dataDir, "users.json")).catch(() => []);
  const news = await fs.readJson(path.join(dataDir, "news.json")).catch(() => ({ posts: [], events: [] }));
  const audit = await fs.readJson(path.join(dataDir, "audit.json")).catch(() => []);

  let row = await store.getFamilyBySubdomain(subdomain);
  let familyId;
  if (row) {
    familyId = row.id;
    console.log(`Using existing family #${familyId} for "${subdomain}".`);
  } else {
    familyId = await store.createFamily({
      subdomain,
      familyName: family.familyName || "Family",
      description: family.description || "",
      visibility: family.visibility,
    });
    console.log(`Created family #${familyId} for "${subdomain}".`);
  }

  await store.updateFamily(familyId, {
    familyName: family.familyName || "Family",
    description: family.description || "",
    contactEmail: family.contactEmail,
    contactPhone: family.contactPhone,
    logoUrl: family.logoUrl,
    faviconUrl: family.faviconUrl,
    visibility: family.visibility,
    contributors: family.contributors || [],
    heroSlides: family.heroSlides || [],
  });

  let importedUsers = 0;
  for (const u of users) {
    if (await store.getUserByUsername(familyId, u.username)) continue;
    await store.createUser(familyId, {
      username: u.username,
      email: u.email || "",
      passwordHash: u.passwordHash,
      role: u.role,
      isMaster: u.isMaster,
      displayName: u.displayName,
      photoUrl: u.photoUrl,
      bio: u.bio,
      phone: u.phone,
    });
    importedUsers += 1;
  }

  if (Array.isArray(members) && members.length) await store.replaceMembers(familyId, members);
  await store.setNews(familyId, news);
  for (const e of Array.isArray(audit) ? audit : []) await store.appendAudit(familyId, e);

  console.log(`✓ Migrated into "${subdomain}": ${Array.isArray(members) ? members.length : 0} members, ${importedUsers} users.`);
  await pool.end();
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
