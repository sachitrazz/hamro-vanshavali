import type { Family } from "../types/family";
import { people } from "./People";

export const family: Family = {
  id: 1,

  familyName: "Sharma",

  subdomain: "sharma",

  description:
    "Preserving the lineage, history, and heritage of the Sharma family.",

  totalGenerations: Math.max(...people.map((person) => person.generation)),

  totalMembers: people.length,
};
