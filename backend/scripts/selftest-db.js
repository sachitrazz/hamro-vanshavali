// Proves the MySQL multi-tenant data layer works end-to-end: schema creation,
// tenant isolation, member scoping, and generation-level recalculation.
// Run once you have a MySQL reachable via the DB_* env vars:
//   node scripts/selftest-db.js
require("dotenv").config();
const bcrypt = require("bcryptjs");
const { ensureSchema } = require("../db/schema");
const store = require("../db/store");
const pool = require("../db/pool");

const blank = (id, fatherId, name, gender) => ({
  id,
  ...(fatherId ? { fatherId } : {}),
  fullName: name,
  gender,
  generationLevel: 1,
  address: { district: "", municipality: "" },
  dob: "",
  isDeceased: false,
});

async function main() {
  await ensureSchema();
  for (const sd of ["selftest-a", "selftest-b"]) {
    const r = await store.getFamilyBySubdomain(sd);
    if (r) await pool.query("DELETE FROM families WHERE id = ?", [r.id]);
  }

  const aId = await store.createFamily({ subdomain: "selftest-a", familyName: "Alpha Family", visibility: { showPhotos: true } });
  const bId = await store.createFamily({ subdomain: "selftest-b", familyName: "Beta Family", visibility: { showPhotos: false } });
  await store.createUser(aId, { username: "admin", passwordHash: bcrypt.hashSync("password123", 10), role: "admin", isMaster: true });

  // Members only in family A; child's level should recalc to 2.
  await store.replaceMembers(aId, [blank(1, null, "Root A", "Male"), blank(2, 1, "Child A", "Female")]);

  const aMembers = await store.listMembers(aId);
  const bMembers = await store.listMembers(bId);
  const resolved = await store.getFamilyBySubdomain("selftest-b");

  const checks = [
    ["schema + family A created", (await store.getFamily(aId)).familyName === "Alpha Family"],
    ["family A has 2 members", aMembers.length === 2],
    ["family B is isolated (0 members)", bMembers.length === 0],
    ["generation level recalculated (child = 2)", aMembers.find((m) => m.id === 2)?.generationLevel === 2],
    ["per-tenant visibility differs", (await store.getFamily(aId)).visibility.showPhotos === true && (await store.getFamily(bId)).visibility.showPhotos === false],
    ["subdomain resolves to right tenant", resolved.id === bId],
    ["user scoped to family A", (await store.listUsers(aId)).length === 1 && (await store.listUsers(bId)).length === 0],
  ];

  let ok = true;
  for (const [name, pass] of checks) {
    console.log(`${pass ? "✓" : "✗"} ${name}`);
    if (!pass) ok = false;
  }

  await pool.query("DELETE FROM families WHERE id IN (?, ?)", [aId, bId]);
  await pool.end();
  console.log(ok ? "\n✓ ALL CHECKS PASSED — MySQL multi-tenant data layer is working." : "\n✗ SOME CHECKS FAILED.");
  process.exit(ok ? 0 : 1);
}

main().catch((err) => {
  console.error("SELF-TEST ERROR:", err.message);
  process.exit(1);
});
