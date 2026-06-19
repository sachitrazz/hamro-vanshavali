// Provision a new family (tenant) + its first master admin.
// Usage:
//   node scripts/provision-family.js <subdomain> "<Family Name>" <adminUsername> <adminPassword> [adminEmail]
require("dotenv").config();
const bcrypt = require("bcryptjs");
const { ensureSchema } = require("../db/schema");
const store = require("../db/store");
const pool = require("../db/pool");

const DEFAULT_VISIBILITY = {
  showPhotos: true,
  showDob: true,
  showProfession: true,
  showAddress: true,
  showContact: false,
  showTimeline: true,
  showRelationshipInsights: true,
  showBranchInfo: true,
  showDeceasedStatus: true,
  showGeneration: true,
};

async function main() {
  const [subdomain, familyName, username, password, email] = process.argv.slice(2);
  if (!subdomain || !familyName || !username || !password) {
    console.error('Usage: node scripts/provision-family.js <subdomain> "<Family Name>" <adminUsername> <adminPassword> [adminEmail]');
    process.exit(1);
  }
  if (!/^[a-z0-9-]{2,63}$/.test(subdomain)) {
    console.error("Subdomain must be 2-63 chars: lowercase letters, numbers, hyphens.");
    process.exit(1);
  }
  if (password.length < 8) {
    console.error("Admin password must be at least 8 characters.");
    process.exit(1);
  }
  await ensureSchema();
  if (await store.getFamilyBySubdomain(subdomain)) {
    console.error(`A family with subdomain "${subdomain}" already exists.`);
    process.exit(1);
  }
  const familyId = await store.createFamily({ subdomain, familyName, description: "", visibility: DEFAULT_VISIBILITY });
  await store.createUser(familyId, {
    username,
    email: email || "",
    passwordHash: bcrypt.hashSync(password, 10),
    role: "admin",
    isMaster: true,
    displayName: username,
  });
  await store.setNews(familyId, { posts: [], events: [] });
  console.log(`✓ Created family "${familyName}" (#${familyId}) at subdomain "${subdomain}".`);
  console.log(`  Master admin: ${username}`);
  await pool.end();
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
