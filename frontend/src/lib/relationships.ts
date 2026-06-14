import type { Person } from "../types/Person";

/**
 * Relationship Engine
 * -------------------
 * Pure, dependency-free helpers that derive family relationships dynamically
 * from the existing `Person[]` data (the single-root `fatherId` hierarchy).
 *
 * Nothing here mutates state or touches the backend. Every function operates on
 * a `FamilyIndex` — a pair of lookup maps built once per members array — so that
 * relationship lookups stay O(1)/O(children) instead of repeatedly scanning the
 * full members list. This keeps profiles responsive at 1000s of members.
 *
 * Reusable by: MemberProfile, Tree Explorer, Lineage Explorer, Branch Explorer,
 * Search Results, and future analytics.
 */

export type FamilyIndex = {
  /** id -> Person */
  byId: Map<number, Person>;
  /** fatherId -> direct children (insertion order preserved) */
  childrenByFather: Map<number, Person[]>;
};

/**
 * Build the lookup maps once. Wrap the call in `useMemo(() => buildFamilyIndex(members), [members])`
 * so the maps are rebuilt only when the members array changes.
 */
export function buildFamilyIndex(members: Person[]): FamilyIndex {
  const byId = new Map<number, Person>();
  const childrenByFather = new Map<number, Person[]>();

  for (const member of members) {
    byId.set(member.id, member);
  }
  for (const member of members) {
    if (member.fatherId == null) continue;
    const bucket = childrenByFather.get(member.fatherId);
    if (bucket) bucket.push(member);
    else childrenByFather.set(member.fatherId, [member]);
  }

  return { byId, childrenByFather };
}

/* -------------------------------------------------------------------------- */
/* Direct relationships                                                       */
/* -------------------------------------------------------------------------- */

/** The member whose id === person.fatherId, or undefined for the root father. */
export function getFather(index: FamilyIndex, person: Person): Person | undefined {
  if (person.fatherId == null) return undefined;
  return index.byId.get(person.fatherId);
}

/** Members whose fatherId === person.id. */
export function getChildren(index: FamilyIndex, person: Person): Person[] {
  return index.childrenByFather.get(person.id) ?? [];
}

/** Members sharing the same fatherId, excluding the person themselves. */
export function getSiblings(index: FamilyIndex, person: Person): Person[] {
  if (person.fatherId == null) return [];
  const siblings = index.childrenByFather.get(person.fatherId) ?? [];
  return siblings.filter((member) => member.id !== person.id);
}

/* -------------------------------------------------------------------------- */
/* Extended relationships (generic by distance — future-proof)                */
/* -------------------------------------------------------------------------- */

/**
 * Walk up the father chain and return the ancestor `distance` steps above the
 * person. distance 1 = father, 2 = grandfather, 3 = great-grandfather, ...
 */
export function getAncestorAtDistance(index: FamilyIndex, person: Person, distance: number): Person | undefined {
  let current: Person | undefined = person;
  for (let step = 0; step < distance && current; step += 1) {
    current = getFather(index, current);
  }
  return current && current.id !== person.id ? current : undefined;
}

/**
 * Collect every descendant exactly `distance` generations below the person.
 * distance 1 = children, 2 = grandchildren, 3 = great-grandchildren, ...
 */
export function getDescendantsAtDistance(index: FamilyIndex, person: Person, distance: number): Person[] {
  let frontier: Person[] = [person];
  for (let step = 0; step < distance; step += 1) {
    const next: Person[] = [];
    for (const node of frontier) {
      const kids = index.childrenByFather.get(node.id);
      if (kids) next.push(...kids);
    }
    frontier = next;
    if (frontier.length === 0) break;
  }
  return frontier;
}

/** Convenience wrappers — thin aliases so call sites read naturally. */
export const getGrandfather = (index: FamilyIndex, person: Person) => getAncestorAtDistance(index, person, 2);
export const getGreatGrandfather = (index: FamilyIndex, person: Person) => getAncestorAtDistance(index, person, 3);
export const getGrandchildren = (index: FamilyIndex, person: Person) => getDescendantsAtDistance(index, person, 2);
export const getGreatGrandchildren = (index: FamilyIndex, person: Person) => getDescendantsAtDistance(index, person, 3);

/* -------------------------------------------------------------------------- */
/* Lineage & founder                                                          */
/* -------------------------------------------------------------------------- */

/**
 * The chain of ancestors from the root founder down to (and including) the
 * person. e.g. [Dhan Bahadur, Hari Kumar, Ram Kumar] for Ram Kumar.
 * Guarded against malformed/cyclic data via a visited set.
 */
export function getLineagePath(index: FamilyIndex, person: Person): Person[] {
  const chainFromPerson: Person[] = [];
  const seen = new Set<number>();
  let current: Person | undefined = person;
  while (current && !seen.has(current.id)) {
    seen.add(current.id);
    chainFromPerson.push(current);
    current = getFather(index, current);
  }
  return chainFromPerson.reverse();
}

/** The root founder reachable from this person (the ancestor with no father). */
export function getFounder(index: FamilyIndex, person: Person): Person | undefined {
  return getLineagePath(index, person)[0];
}

/**
 * Distance from the founder, derived by walking the father chain (does not rely
 * on a possibly-stale generationLevel). 0 = the founder themselves.
 */
export function getDistanceFromFounder(index: FamilyIndex, person: Person): number {
  return getLineagePath(index, person).length - 1;
}

/**
 * Human label for the person's position relative to the founder, gender-aware:
 *   0 -> "Founder"
 *   1 -> "Son" / "Daughter"
 *   2 -> "Grandson" / "Granddaughter"
 *   3 -> "Great Grandson" / "Great Granddaughter"
 *   4 -> "Great Great Grandson" / ...   (extends automatically)
 */
export function describeFounderDistance(distance: number, gender: Person["gender"]): string {
  if (distance <= 0) return "Founder";
  if (distance === 1) return gender === "Female" ? "Daughter" : "Son";
  const grandLabel = gender === "Female" ? "Granddaughter" : "Grandson";
  const greats = "Great ".repeat(distance - 2);
  return `${greats}${grandLabel}`;
}

export type FounderRelationship = {
  /** "Founder", "Grandson", "Great Granddaughter", ... */
  label: string;
  /** Steps from the founder (0 for the founder). */
  distance: number;
  /** The root founder, if one is reachable. */
  founder: Person | undefined;
};

/** One-stop founder relationship: label + distance + the founder record. */
export function getFounderRelationship(index: FamilyIndex, person: Person): FounderRelationship {
  const path = getLineagePath(index, person);
  const founder = path[0];
  const distance = path.length - 1;
  return {
    label: describeFounderDistance(distance, person.gender),
    distance,
    founder: founder && founder.id !== person.id ? founder : person.fatherId == null ? person : founder,
  };
}

/* -------------------------------------------------------------------------- */
/* Statistics                                                                 */
/* -------------------------------------------------------------------------- */

/**
 * Total number of descendants (children, grandchildren, ... all the way down).
 * Iterative DFS over the children map — each descendant is visited exactly once,
 * so this is O(descendants), not O(members²). A visited set guards cycles.
 */
export function getDescendantCount(index: FamilyIndex, person: Person): number {
  let count = 0;
  const stack: number[] = [person.id];
  const seen = new Set<number>([person.id]);

  while (stack.length > 0) {
    const currentId = stack.pop() as number;
    const kids = index.childrenByFather.get(currentId);
    if (!kids) continue;
    for (const child of kids) {
      if (seen.has(child.id)) continue;
      seen.add(child.id);
      count += 1;
      stack.push(child.id);
    }
  }

  return count;
}
