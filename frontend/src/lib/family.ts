import { family as defaultFamily } from "../data/FamilyData";
import type { Family } from "../types/family";

export function readStoredFamily(): Family {
  if (typeof window === "undefined") return defaultFamily;

  const savedFamilyRaw = localStorage.getItem("hamro_family_data");
  if (!savedFamilyRaw) return defaultFamily;

  try {
    return { ...defaultFamily, ...JSON.parse(savedFamilyRaw) };
  } catch {
    return defaultFamily;
  }
}

export function familyArchiveName(family: Pick<Family, "familyName">) {
  const name = family.familyName?.trim() || "FamilyName";
  return `${name} Archive`;
}
