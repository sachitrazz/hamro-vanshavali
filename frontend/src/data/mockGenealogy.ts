import type { Gender, Person, TreeRole } from "../types/person";

type PersonInput = {
  firstName: string;
  middleName?: string;
  lastName?: string;
  gender: Gender;
  dobYear: number;
  fatherId?: string;
  motherId?: string;
  generation: number;
  branch: string;
  profession?: string;
  education?: string;
  province?: string;
  district?: string;
  municipality?: string;
  ward?: number;
  isAlive?: boolean;
  photo?: string;
  treeRole?: TreeRole;
};

const branchColors: Record<string, string> = {
  "Hari Branch": "#2f9e74",
  "Shyam Branch": "#3b9bd6",
  "Krishna Branch": "#9f86d9",
  "Bishnu Branch": "#d8a23a",
  "Root Branch": "#64748b",
  "New Records": "#3c9a91",
};

const professions = [
  "Farmer",
  "Teacher",
  "Engineer",
  "Doctor",
  "Business Owner",
  "Civil Servant",
  "Nurse",
  "Carpenter",
  "Student",
  "Accountant",
  "Lawyer",
  "Social Worker",
  "Software Engineer",
  "Retired",
];

const educationLevels = [
  "Basic",
  "Secondary",
  "Higher Secondary",
  "Bachelor",
  "Master",
  "PhD",
];

const locations = [
  ["Bagmati", "Kathmandu", "Kathmandu Metropolitan City"],
  ["Bagmati", "Lalitpur", "Lalitpur Metropolitan City"],
  ["Bagmati", "Bhaktapur", "Madhyapur Thimi Municipality"],
  ["Gandaki", "Kaski", "Pokhara Metropolitan City"],
  ["Gandaki", "Gorkha", "Gorkha Municipality"],
  ["Koshi", "Morang", "Biratnagar Metropolitan City"],
  ["Koshi", "Jhapa", "Birtamod Municipality"],
  ["Lumbini", "Rupandehi", "Butwal Sub-Metropolitan City"],
  ["Madhesh", "Siraha", "Lahan Municipality"],
  ["Karnali", "Surkhet", "Birendranagar Municipality"],
  ["Sudurpaschim", "Kailali", "Dhangadhi Sub-Metropolitan City"],
];

const maleNames = [
  "Aarav",
  "Abhishek",
  "Arjun",
  "Bimal",
  "Binod",
  "Deepak",
  "Dinesh",
  "Gopal",
  "Ishan",
  "Kamal",
  "Kiran",
  "Lokendra",
  "Mahesh",
  "Nabin",
  "Niraj",
  "Rajan",
  "Ramesh",
  "Rohan",
  "Sagar",
  "Sandeep",
  "Sanjay",
  "Santosh",
  "Saroj",
  "Suman",
  "Suresh",
  "Umesh",
  "Yogesh",
];

const femaleNames = [
  "Aasha",
  "Anita",
  "Bimala",
  "Deepa",
  "Gauri",
  "Jamuna",
  "Kalpana",
  "Laxmi",
  "Mina",
  "Nisha",
  "Puja",
  "Radha",
  "Rekha",
  "Rita",
  "Rupa",
  "Sabina",
  "Sarita",
  "Shanti",
  "Sita",
  "Uma",
];

let nextId = 1;
let generatedNameIndex = 0;

const peopleDraft: Person[] = [];

function nextPersonId() {
  const id = `P${String(nextId).padStart(3, "0")}`;
  nextId += 1;
  return id;
}

function pick<T>(items: T[], index: number) {
  return items[index % items.length];
}

function makeFullName(firstName: string, middleName: string, lastName: string) {
  return [firstName, middleName, lastName].filter(Boolean).join(" ");
}

function addPerson(input: PersonInput) {
  const id = nextPersonId();
  const middleName = input.middleName ?? "";
  const lastName = input.lastName ?? "Sharma";
  const locationSeed = id.charCodeAt(id.length - 1) + input.generation;
  const [province, district, municipality] = pick(locations, locationSeed);
  const isAlive = input.isAlive ?? input.dobYear > 1945;
  const person: Person = {
    id,
    familyId: id,
    firstName: input.firstName,
    middleName,
    lastName,
    fullName: makeFullName(input.firstName, middleName, lastName),
    gender: input.gender,
    dob: `${input.dobYear}-0${((input.generation + 2) % 9) + 1}-12`,
    fatherId: input.fatherId,
    motherId: input.motherId,
    treeRole: input.treeRole ?? "lineage",
    childrenCount: 0,
    generation: input.generation,
    generationLevel: input.generation,
    branch: input.branch,
    profession: input.profession ?? pick(professions, locationSeed),
    education: input.education ?? pick(educationLevels, locationSeed),
    province: input.province ?? province,
    district: input.district ?? district,
    municipality: input.municipality ?? municipality,
    ward: input.ward ?? ((locationSeed % 28) + 1),
    address: {
      district: input.district ?? district,
      municipality: input.municipality ?? municipality,
      ward: input.ward ?? ((locationSeed % 28) + 1),
    },
    isAlive,
    isDeceased: !isAlive,
    photo:
      input.photo ??
      `https://api.dicebear.com/9.x/initials/svg?seed=${encodeURIComponent(
        input.firstName,
      )}`,
  };

  peopleDraft.push(person);
  return person;
}

function linkSpouses(first: Person, second: Person) {
  first.spouseId = second.id;
  second.spouseId = first.id;
  first.spouseIds = [...(first.spouseIds ?? []), second.id];
  second.spouseIds = [...(second.spouseIds ?? []), first.id];
}

function addSpouse(person: Person, firstName?: string) {
  const spouseGender: Gender = person.gender === "Female" ? "Male" : "Female";
  const namePool = spouseGender === "Female" ? femaleNames : maleNames;
  const spouse = addPerson({
    firstName: firstName ?? pick(namePool, generatedNameIndex + person.generation),
    gender: spouseGender,
    dobYear: Number(person.dob.slice(0, 4)) + (spouseGender === "Female" ? 2 : -2),
    generation: person.generation,
    branch: person.branch,
    profession: pick(professions, generatedNameIndex + 4),
    education: pick(educationLevels, generatedNameIndex + 2),
    province: person.province,
    district: person.district,
    municipality: person.municipality,
    ward: person.ward,
    treeRole: "spouse",
  });

  linkSpouses(person, spouse);
  generatedNameIndex += 1;
  return spouse;
}

function nextChildName(gender: Gender) {
  generatedNameIndex += 1;
  return gender === "Female"
    ? pick(femaleNames, generatedNameIndex)
    : pick(maleNames, generatedNameIndex);
}

function addChildren(
  father: Person,
  mother: Person,
  count: number,
  names: string[] = [],
) {
  const children: Person[] = [];

  for (let index = 0; index < count; index += 1) {
    const gender: Gender = index % 3 === 1 ? "Female" : "Male";
    const child = addPerson({
      firstName: names[index] ?? nextChildName(gender),
      gender,
      dobYear: Number(father.dob.slice(0, 4)) + 24 + index,
      fatherId: father.id,
      motherId: mother.id,
      generation: father.generation + 1,
      branch: father.branch,
      profession: pick(professions, generatedNameIndex + index),
      education: pick(educationLevels, generatedNameIndex + index + 1),
      province: index % 4 === 0 ? undefined : father.province,
      district: index % 4 === 0 ? undefined : father.district,
      municipality: index % 4 === 0 ? undefined : father.municipality,
      ward: ((father.ward + index) % 28) + 1,
      isAlive: Number(father.dob.slice(0, 4)) + 24 + index > 1942,
    });

    children.push(child);
  }

  return children;
}

function growCompactBranch(parent: Person, spouse: Person, finalGeneration: number) {
  if (parent.generation >= finalGeneration) {
    return;
  }

  const childCount = parent.generation <= 4 ? 3 : parent.generation <= 6 ? 2 : 1;
  const children = addChildren(parent, spouse, childCount);
  const continuingChildren = children.slice(0, parent.generation <= 4 ? 2 : 1);

  continuingChildren.forEach((child) => {
    const childSpouse = addSpouse(child);
    growCompactBranch(child, childSpouse, finalGeneration);
  });
}

function growDeepAnkitLine(parent: Person, spouse: Person) {
  const deepNames = [
    "Niraj",
    "Suresh",
    "Deepak",
    "Binod",
    "Rohan",
    "Ankit",
    "Kabir",
    "Ishan",
  ];

  let currentParent = parent;
  let currentSpouse = spouse;

  deepNames.forEach((name, index) => {
    const children = addChildren(currentParent, currentSpouse, index === 0 ? 3 : 2, [
      name,
      index % 2 === 0 ? "Rupa" : "Mina",
    ]);
    const next = children[0];
    const nextSpouse = addSpouse(next);
    currentParent = next;
    currentSpouse = nextSpouse;
  });
}

const root = addPerson({
  firstName: "Som",
  middleName: "Bahadur",
  gender: "Male",
  dobYear: 1930,
  generation: 1,
  branch: "Root Branch",
  profession: "Farmer",
  education: "Basic",
  province: "Bagmati",
  district: "Kathmandu",
  municipality: "Kathmandu Metropolitan City",
  ward: 4,
  isAlive: false,
  treeRole: "spouse",
});

const rootSpouse = addPerson({
  firstName: "Gauri",
  gender: "Female",
  dobYear: 1934,
  generation: 1,
  branch: "Root Branch",
  profession: "Homemaker",
  education: "Basic",
  province: "Bagmati",
  district: "Kathmandu",
  municipality: "Kathmandu Metropolitan City",
  ward: 4,
  isAlive: false,
});

linkSpouses(root, rootSpouse);

const branchHeads = addChildren(root, rootSpouse, 4, [
  "Hari",
  "Shyam",
  "Krishna",
  "Bishnu",
]);

branchHeads.forEach((head, index) => {
  const branch = `${head.firstName} Branch`;
  head.branch = branch;
  const spouse = addSpouse(head, ["Sita", "Laxmi", "Radha", "Kamala"][index]);
  spouse.branch = branch;

  if (head.firstName === "Hari") {
    const children = addChildren(head, spouse, 9, [
      "Ram",
      "Gita",
      "Mohan",
      "Aasha",
      "Bimal",
      "Kalpana",
      "Saroj",
      "Rupa",
      "Nabin",
    ]);
    const ram = children[0];
    const mohan = children[2];
    const aasha = children[3];
    growCompactBranch(ram, addSpouse(ram), 7);
    growDeepAnkitLine(mohan, addSpouse(mohan));
    growCompactBranch(aasha, addSpouse(aasha), 6);
    return;
  }

  if (head.firstName === "Shyam") {
    const children = addChildren(head, spouse, 6, [
      "Prakash",
      "Sunita",
      "Mahesh",
      "Rekha",
      "Sagar",
      "Puja",
    ]);
    children.slice(0, 3).forEach((child) => {
      growCompactBranch(child, addSpouse(child), 7);
    });
    return;
  }

  if (head.firstName === "Krishna") {
    const children = addChildren(head, spouse, 5, [
      "Lokendra",
      "Sabina",
      "Kamal",
      "Nisha",
      "Suman",
    ]);
    children.slice(0, 3).forEach((child) => {
      growCompactBranch(child, addSpouse(child), 7);
    });
    return;
  }

  const children = addChildren(head, spouse, 5, [
    "Dinesh",
    "Anita",
    "Umesh",
    "Sarita",
    "Yogesh",
  ]);
  children.slice(0, 2).forEach((child) => {
    growCompactBranch(child, addSpouse(child), 8);
  });
});

peopleDraft.forEach((person) => {
  const childCount = peopleDraft.filter(
    (child) => child.fatherId === person.id || child.motherId === person.id,
  ).length;
  person.childrenCount = childCount;
});

export const branchPalette = branchColors;

export const people: Person[] = peopleDraft;
