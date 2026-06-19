/** Community news & events shown on the public News page. */

export type NewsPostType = "birth" | "marriage" | "death" | "gathering" | "announcement";

export type NewsPost = {
  id: number;
  type: NewsPostType;
  title: string;
  titleNe?: string;
  body: string;
  bodyNe?: string;
  /** Event / publish date (AD, YYYY-MM-DD). */
  date: string;
  /** Optional banner image URL. */
  image?: string;
  createdAt?: string;
};

export type UpcomingEvent = {
  id: number;
  type: string;
  title: string;
  titleNe?: string;
  /** Event date (AD, YYYY-MM-DD). */
  date: string;
  location?: string;
  locationNe?: string;
};

export type NewsData = {
  posts: NewsPost[];
  events: UpcomingEvent[];
};
