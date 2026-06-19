/**
 * Public Visibility Settings
 * --------------------------
 * Families control what fields are visible to anonymous public visitors.
 * Logged-in admins/editors always bypass these (they manage the data).
 *
 * Settings live inside the existing Family Settings record, so they sync
 * through the same backend/localStorage path as the rest of the family config.
 */

export type VisibilityKey =
  | "showPhotos"
  | "showDob"
  | "showProfession"
  | "showAddress"
  | "showContact"
  | "showTimeline"
  | "showRelationshipInsights"
  | "showBranchInfo"
  | "showDeceasedStatus"
  | "showGeneration";

export type VisibilitySettings = Record<VisibilityKey, boolean>;

// Sensible defaults: open archive, but contact details private until enabled.
export const DEFAULT_VISIBILITY: VisibilitySettings = {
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

export const VISIBILITY_OPTIONS: { key: VisibilityKey; label: string; description: string }[] = [
  { key: "showPhotos", label: "Show Photos", description: "Display member portraits on public pages." },
  { key: "showDob", label: "Show Date of Birth", description: "Reveal birth dates (and timeline years)." },
  { key: "showProfession", label: "Show Profession", description: "Display each member's profession." },
  { key: "showAddress", label: "Show Address", description: "Display district, municipality and ward." },
  { key: "showContact", label: "Show Contact Information", description: "Display mobile and email publicly." },
  { key: "showTimeline", label: "Show Timeline", description: "Show the life-events timeline on profiles." },
  { key: "showRelationshipInsights", label: "Show Relationship Insights", description: "Show lineage position and genealogy analytics." },
  { key: "showBranchInfo", label: "Show Branch Information", description: "Allow the public Branch Explorer." },
  { key: "showDeceasedStatus", label: "Show Deceased Status", description: "Show whether a member is living or deceased." },
  { key: "showGeneration", label: "Show Generation Information", description: "Display generation numbers." },
];

export function mergeVisibility(partial?: Partial<VisibilitySettings> | null): VisibilitySettings {
  return { ...DEFAULT_VISIBILITY, ...(partial ?? {}) };
}
