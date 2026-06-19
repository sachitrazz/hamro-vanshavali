import type { Person } from "../types/person";
import { adToBs, BS_MONTHS } from "./nepali-date";

export type TimelineEventKind = "birth" | "marriage" | "child" | "death" | "custom";

export type TimelineEvent = {
  kind: TimelineEventKind;
  sortKey: string;
  year: string;
  bsYear: string;
  title: string;
  titleNe: string;
  detail?: string;
};

type BuildOptions = {
  hideDates?: boolean;
};

function yearOf(date?: string): string {
  if (!date) return "";
  const match = /^(\d{4})/.exec(date.trim());
  return match ? match[1] : "";
}

function bsYearOf(date?: string): string {
  if (!date) return "";
  const bs = adToBs(date);
  if (!bs) return "";
  return `${bs.day} ${BS_MONTHS[bs.month - 1]} ${bs.year} BS`;
}

export function buildTimeline(person: Person, children: Person[], options: BuildOptions = {}): TimelineEvent[] {
  const hide = Boolean(options.hideDates);
  const events: TimelineEvent[] = [];

  if (person.dob) {
    events.push({ kind: "birth", sortKey: person.dob, year: hide ? "" : yearOf(person.dob), bsYear: hide ? "" : bsYearOf(person.dob), title: "Born", titleNe: "जन्मनु भयो" });
  }

  if (person.marriageDate) {
    const spouseEn = person.spouseName ? `Married ${person.spouseName}` : "Married";
    const spouseNe = person.spouseName ? `विवाह भयो — ${person.spouseName}` : "विवाह भयो";
    events.push({ kind: "marriage", sortKey: person.marriageDate, year: hide ? "" : yearOf(person.marriageDate), bsYear: hide ? "" : bsYearOf(person.marriageDate), title: spouseEn, titleNe: spouseNe });
  }

  const datedChildren = children.filter((child) => child.dob).sort((a, b) => a.dob.localeCompare(b.dob));
  datedChildren.forEach((child, idx) => {
    events.push({
      kind: "child",
      sortKey: child.dob,
      year: hide ? "" : yearOf(child.dob),
      bsYear: hide ? "" : bsYearOf(child.dob),
      title: idx === 0 ? "First child born" : "Child born",
      titleNe: idx === 0 ? "पहिलो सन्तान जन्मे" : "सन्तान जन्मे",
      detail: child.nameNe || child.fullName,
    });
  });

  if (person.dateOfDeath) {
    events.push({ kind: "death", sortKey: person.dateOfDeath, year: hide ? "" : yearOf(person.dateOfDeath), bsYear: hide ? "" : bsYearOf(person.dateOfDeath), title: "Passed away", titleNe: "निधन भयो" });
  } else if (person.isDeceased) {
    events.push({ kind: "death", sortKey: "9999-12-31", year: "", bsYear: "", title: "Passed away", titleNe: "निधन भयो" });
  }

  return events.sort((a, b) => a.sortKey.localeCompare(b.sortKey));
}
