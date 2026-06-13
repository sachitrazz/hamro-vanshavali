const express = require("express");
const cors = require("cors");
const fs = require("fs-extra");
const path = require("path");

const app = express();
const PORT = Number(process.env.PORT || 5000);
const dataDir = path.join(__dirname, "data");
const membersPath = path.join(dataDir, "members.json");
const familyPath = path.join(dataDir, "family.json");
const adminPath = path.join(dataDir, "admin.json");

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
    await fs.writeJson(
      adminPath,
      {
        username: "admin",
        password: "password",
      },
      { spaces: 2 }
    );
  }
}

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

  // Recalculate generation levels dynamically to keep it foolproof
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

  const recalculated = normalized.map((m) => ({
    ...m,
    generationLevel: getLevel(m),
  }));

  const error = validateTree(recalculated);
  if (error) {
    const treeError = new Error(error);
    treeError.status = 400;
    throw treeError;
  }
  await fs.writeJson(membersPath, recalculated, { spaces: 2 });
  return recalculated;
}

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
    const filePath = path.join(uploadsDir, uniqueName);

    await fs.writeFile(filePath, buffer);
    res.json({ url: `/uploads/${uniqueName}` });
  } catch (error) {
    next(error);
  }
});

app.get("/health", (_req, res) => {
  res.json({ ok: true });
});

app.post("/auth/login", async (req, res) => {
  await ensureDatabase();
  const admin = await fs.readJson(adminPath);
  const username = String(req.body.username || "").trim();
  const password = String(req.body.password || "");

  if (username !== admin.username || password !== admin.password) {
    res.status(401).json({ message: "Invalid credentials" });
    return;
  }

  res.json({
    token: Buffer.from(`${username}:${Date.now()}`).toString("base64"),
    username,
  });
});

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
