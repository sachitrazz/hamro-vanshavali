import type { VisibilitySettings } from "../lib/visibility";

/** A past contributor to the archive — e.g. authors of the original family book,
 *  elders who supplied records — shown on the public About page. Not a login account. */
export type Contributor = {
  id: number;
  name: string;
  /** Role or honorific, e.g. "Author, 2052 BS family book". */
  role?: string;
  /** Short note about their contribution. */
  note?: string;
  /** Optional portrait URL. */
  photoUrl?: string;
};

/** A photo slide in the Home page hero carousel, managed by the admin. */
export type HeroSlide = {
  id: number;
  photoUrl: string;
  /** Bold heading shown under the photo. */
  title?: string;
  /** Sub-caption shown beneath the title. */
  caption?: string;
};

export type Family = {
  id: number;

  familyName: string;

  subdomain: string;

  description: string;

  totalGenerations: number;

  totalMembers: number;

  /** Public-facing field visibility controls (admins always see everything). */
  visibility?: VisibilitySettings;

  /** URL to the site logo shown in the navbar. */
  logoUrl?: string;

  /** URL to the favicon (shown in browser tab). */
  faviconUrl?: string;

  /** Public admin contact email (used by the "Contact admin" call-to-action). */
  contactEmail?: string;

  /** Public admin contact phone. */
  contactPhone?: string;

  /** Past contributors (book authors, record keepers) shown on the About page. */
  contributors?: Contributor[];

  /** Admin-managed photo slides for the Home page hero carousel. */
  heroSlides?: HeroSlide[];
};
