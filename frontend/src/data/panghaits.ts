export type Panghait = {
  slug: string; name: string; founder: string; origin: string;
  province: string; members: number; generations: number; established: string;
  description: string;
};

export const panghaits: Panghait[] = [
  { slug: "bahiraraksu", name: "Bahiraraksu", founder: "Shree Harinath Chaudhary", origin: "Sunsari", province: "Koshi", members: 245, generations: 11, established: "c. 1760", description: "A living record of the Bahiraraksu lineage, its migrations, relationships, and shared heritage." },
  { slug: "raut", name: "Raut", founder: "Shree Dev Narayan Raut", origin: "Saptari", province: "Madhesh", members: 182, generations: 9, established: "c. 1820", description: "The Raut Panghait preserves nine generations of family history across eastern Nepal." },
  { slug: "sharma", name: "Sharma", founder: "Pandit Gopal Sharma", origin: "Gorkha", province: "Gandaki", members: 138, generations: 8, established: "c. 1850", description: "A carefully maintained lineage linking the Sharma family's branches and stories." },
  { slug: "shrestha", name: "Shrestha", founder: "Kaji Ratna Shrestha", origin: "Bhaktapur", province: "Bagmati", members: 213, generations: 10, established: "c. 1790", description: "Ten generations of Shrestha ancestry, community, and cultural memory." },
];

export const totalMembers = panghaits.reduce((sum, item) => sum + item.members, 0);
