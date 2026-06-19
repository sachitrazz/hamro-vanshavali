import type { Person } from "../types/person";
import { type FamilyIndex, getChildren } from "./relationships";

/**
 * Branch Engine
 * -------------
 * Derives "family branches" dynamically from the existing single-root
 * `fatherId` hierarchy — no branch field is stored on members.
 *
 * A branch = one direct child of the Root Father (the "branch founder") plus
 * every descendant beneath them. All helpers operate on a `FamilyIndex`
 * (built once via buildFamilyIndex) so lookups stay O(branch size), keeping
 * the explorer responsive at thousands of members.
 *
 * Reusable by: Branch Explorer, Tree Explorer, Lineage Explorer, Admin, and
 * future analytics/reports.
 */

export function getRootFather(members: Person[]): Person | undefined {
  return members.find((member) => member.fatherId == null);
}

/** Every descendant below `person` (excludes the person). Iterative DFS, cycle-safe. */
export function getBranchDescendants(index: FamilyIndex, person: Person): Person[] {
  const out: Person[] = [];
  const seen = new Set<number>([person.id]);
  const stack: Person[] = [...(index.childrenByFather.get(person.id) ?? [])];
  while (stack.length > 0) {
    const node = stack.pop() as Person;
    if (seen.has(node.id)) continue;
    seen.add(node.id);
    out.push(node);
    const kids = index.childrenByFather.get(node.id);
    if (kids) stack.push(...kids);
  }
  return out;
}

/** The direct children of the Root Father — each one founds a branch. */
export function getBranchFounders(index: FamilyIndex, members: Person[]): Person[] {
  const root = getRootFather(members);
  if (!root) return [];
  return getChildren(index, root);
}

/** A branch founder + all their descendants. */
export function getBranchMembers(index: FamilyIndex, founder: Person): Person[] {
  return [founder, ...getBranchDescendants(index, founder)];
}

/** Short human label, e.g. founder "Hari Kumar Thapa" -> "Hari Branch". */
export function branchName(founder: Person): string {
  const first = founder.fullName.trim().split(/\s+/)[0] || founder.fullName.trim();
  return `${first} Branch`;
}

export type BranchStats = {
  total: number;
  living: number;
  deceased: number;
  male: number;
  female: number;
  generations: number;
  avgPerGeneration: number;
  youngest?: Person;
  oldest?: Person;
};

export function getBranchStats(branchMembers: Person[]): BranchStats {
  const total = branchMembers.length;
  let living = 0;
  let deceased = 0;
  let male = 0;
  let female = 0;
  let youngest: Person | undefined;
  let oldest: Person | undefined;

  const gens = new Set<number>();
  for (const member of branchMembers) {
    if (member.isDeceased) deceased += 1;
    else living += 1;
    if (member.gender === "Female") female += 1;
    else male += 1;
    gens.add(member.generationLevel);

    if (member.dob) {
      if (!oldest || (oldest.dob && member.dob < oldest.dob)) oldest = member;
      if (!youngest || (youngest.dob && member.dob > youngest.dob)) youngest = member;
    }
  }

  const generations = gens.size;
  return {
    total,
    living,
    deceased,
    male,
    female,
    generations,
    avgPerGeneration: generations > 0 ? Math.round((total / generations) * 10) / 10 : 0,
    youngest,
    oldest,
  };
}

/** Per-generation member counts within a branch, sorted by generation. */
export function getBranchGenerations(branchMembers: Person[]): { generation: number; count: number }[] {
  const counts = new Map<number, number>();
  for (const member of branchMembers) {
    counts.set(member.generationLevel, (counts.get(member.generationLevel) ?? 0) + 1);
  }
  return [...counts.entries()]
    .map(([generation, count]) => ({ generation, count }))
    .sort((a, b) => a.generation - b.generation);
}

export type Branch = {
  founder: Person;
  name: string;
  members: Person[];
  stats: BranchStats;
};

/** All branches descending from the Root Father, largest first. */
export function getBranches(index: FamilyIndex, members: Person[]): Branch[] {
  return getBranchFounders(index, members)
    .map((founder) => {
      const branchMembers = getBranchMembers(index, founder);
      return { founder, name: branchName(founder), members: branchMembers, stats: getBranchStats(branchMembers) };
    })
    .sort((a, b) => b.stats.total - a.stats.total);
}

/** Most frequent non-empty value among the picked field, with its count. */
export function mostCommon<T>(items: T[], pick: (item: T) => string | undefined): { value: string; count: number } | null {
  const counts = new Map<string, number>();
  for (const item of items) {
    const raw = pick(item);
    const value = (raw ?? "").trim();
    if (!value) continue;
    counts.set(value, (counts.get(value) ?? 0) + 1);
  }
  let best: { value: string; count: number } | null = null;
  for (const [value, count] of counts) {
    if (!best || count > best.count) best = { value, count };
  }
  return best;
}
