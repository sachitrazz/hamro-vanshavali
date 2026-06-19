import type { NewsData } from "../types/news";

/** Default empty news state used before the backend responds (or if it's offline). */
export const EMPTY_NEWS: NewsData = { posts: [], events: [] };
