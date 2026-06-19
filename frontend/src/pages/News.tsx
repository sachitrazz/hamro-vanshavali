import { useEffect, useMemo, useState } from "react";
import { Baby, Calendar, Flower2, Heart, MapPin, Megaphone, Newspaper, Users } from "lucide-react";
import Footer from "../components/Footer";
import Navbar from "../components/Navbar";
import EmptyState from "../components/EmptyState";
import { useLang } from "../context/LanguageContext";
import { resolvePhotoUrl, fetchNews } from "../lib/api";
import { formatWithBs } from "../lib/nepali-date";
import { EMPTY_NEWS } from "../data/news";
import type { NewsData, NewsPost, NewsPostType } from "../types/news";

type TypeConfig = {
  icon: typeof Heart;
  en: string;
  ne: string;
  /** badge background / text classes */
  badge: string;
  dot: string;
};

const TYPE_CONFIG: Record<NewsPostType, TypeConfig> = {
  birth: { icon: Baby, en: "Birth", ne: "जन्म", badge: "bg-[#eef6e7] text-[#35571e]", dot: "#4B7A27" },
  marriage: { icon: Heart, en: "Marriage", ne: "विवाह", badge: "bg-[#fbeaef] text-[#8b3a5a]", dot: "#b6557e" },
  death: { icon: Flower2, en: "Remembrance", ne: "श्रद्धाञ्जली", badge: "bg-stone-100 text-stone-600", dot: "#78716c" },
  gathering: { icon: Users, en: "Gathering", ne: "भेला", badge: "bg-[#e7eef8] text-[#37527a]", dot: "#6f8fb8" },
  announcement: { icon: Megaphone, en: "Announcement", ne: "सूचना", badge: "bg-[#fbf2e2] text-[#946321]", dot: "#c9962f" },
};

const FILTERS: (NewsPostType | "all")[] = ["all", "birth", "marriage", "death", "gathering", "announcement"];

function formatEventBadge(date: string) {
  const d = new Date(`${date}T00:00:00`);
  if (Number.isNaN(d.getTime())) return { day: "—", month: "" };
  return { day: String(d.getDate()), month: d.toLocaleString("en", { month: "short" }) };
}

function News() {
  const { t, lang } = useLang();
  const [data, setData] = useState<NewsData>(EMPTY_NEWS);
  const [filter, setFilter] = useState<NewsPostType | "all">("all");

  useEffect(() => {
    let cancelled = false;
    fetchNews()
      .then((remote) => {
        if (cancelled || !remote) return;
        setData({ posts: remote.posts ?? [], events: remote.events ?? [] });
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, []);

  const sortedPosts = useMemo(
    () => [...data.posts].sort((a, b) => (a.date < b.date ? 1 : -1)),
    [data.posts]
  );

  const counts = useMemo(() => {
    const map = new Map<string, number>();
    for (const post of data.posts) map.set(post.type, (map.get(post.type) ?? 0) + 1);
    return map;
  }, [data.posts]);

  const visiblePosts = useMemo(
    () => (filter === "all" ? sortedPosts : sortedPosts.filter((post) => post.type === filter)),
    [sortedPosts, filter]
  );

  const upcoming = useMemo(() => {
    const todayKey = new Date().toISOString().slice(0, 10);
    return [...data.events]
      .filter((event) => event.date >= todayKey)
      .sort((a, b) => (a.date < b.date ? -1 : 1));
  }, [data.events]);

  function relativeLabel(date: string) {
    const days = Math.ceil((new Date(`${date}T00:00:00`).getTime() - Date.now()) / 86_400_000);
    if (days <= 0) return t("Today", "आज");
    if (days === 1) return t("Tomorrow", "भोलि");
    return t(`In ${days} days`, `${days} दिनमा`);
  }

  return (
    <div className="min-h-screen bg-[#f7f4ef] text-stone-950">
      <Navbar />
      <main className="mx-auto max-w-7xl px-4 pb-12 pt-6 sm:px-6 lg:px-8">
        {/* Hero */}
        <section className="overflow-hidden rounded-2xl border border-stone-200 bg-white">
          <div className="bg-[linear-gradient(135deg,#fffaf0_0%,#edf6e7_48%,#e7eef8_100%)] px-5 py-6 sm:px-7">
            <div className="flex items-center gap-2 text-[#6e7f47]">
              <Newspaper size={16} />
              <p className="text-xs font-semibold uppercase tracking-[0.24em]">{t("Community", "समुदाय")}</p>
            </div>
            <h1 className="mt-2 font-serif text-4xl font-semibold text-stone-950 sm:text-5xl">{t("Family News", "पारिवारिक समाचार")}</h1>
            <p className="mt-3 max-w-2xl text-sm leading-6 text-stone-600">
              {t(
                "Births, marriages, remembrances, gatherings and announcements from across the family — plus what's coming up next.",
                "परिवारभरका जन्म, विवाह, श्रद्धाञ्जली, भेला र सूचनाहरू — साथै आगामी कार्यक्रमहरू।"
              )}
            </p>
          </div>
        </section>

        <section className="mt-5 grid gap-5 xl:grid-cols-[1fr_340px]">
          {/* Feed */}
          <div>
            {/* Type filter menu */}
            <div className="flex flex-wrap gap-2">
              {FILTERS.map((key) => {
                const active = filter === key;
                const cfg = key === "all" ? null : TYPE_CONFIG[key];
                const label = key === "all" ? t("All", "सबै") : t(cfg!.en, cfg!.ne);
                const count = key === "all" ? data.posts.length : counts.get(key) ?? 0;
                const Icon = cfg?.icon;
                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setFilter(key)}
                    className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold transition ${
                      active
                        ? "border-[#4B7A27] bg-[#4B7A27] text-white"
                        : "border-stone-300 bg-white text-stone-700 hover:bg-stone-50"
                    }`}
                  >
                    {Icon && <Icon size={14} />}
                    {label}
                    <span className={`rounded-full px-1.5 text-[10px] ${active ? "bg-white/25" : "bg-stone-100 text-stone-500"}`}>{count}</span>
                  </button>
                );
              })}
            </div>

            {/* Posts */}
            <div className="mt-4 space-y-4">
              {visiblePosts.map((post) => (
                <PostCard key={post.id} post={post} />
              ))}
              {visiblePosts.length === 0 && (
                <EmptyState
                  title={t("No posts yet", "अझै कुनै समाचार छैन")}
                  description={t("Community updates will appear here as they are shared.", "साझा गरिएपछि सामुदायिक समाचारहरू यहाँ देखिनेछन्।")}
                />
              )}
            </div>
          </div>

          {/* Upcoming events sidebar */}
          <aside className="xl:sticky xl:top-24 xl:self-start">
            <div className="overflow-hidden rounded-2xl border border-stone-200 bg-white">
              <div className="flex items-center gap-2 border-b border-stone-200 bg-[#fbf8f1] px-5 py-4 text-[#6e7f47]">
                <Calendar size={16} />
                <p className="text-xs font-semibold uppercase tracking-[0.2em]">{t("Upcoming Events", "आगामी कार्यक्रम")}</p>
              </div>
              <div className="divide-y divide-stone-200">
                {upcoming.map((event) => {
                  const badge = formatEventBadge(event.date);
                  const title = lang === "ne" && event.titleNe ? event.titleNe : event.title;
                  const location = lang === "ne" && event.locationNe ? event.locationNe : event.location;
                  return (
                    <div key={event.id} className="flex gap-3 px-5 py-4">
                      <div className="flex h-14 w-14 shrink-0 flex-col items-center justify-center rounded-xl border border-[#cfddbc] bg-[#eef6e7] text-[#35571e]">
                        <span className="font-serif text-xl font-semibold leading-none">{badge.day}</span>
                        <span className="text-[10px] font-semibold uppercase tracking-wide">{badge.month}</span>
                      </div>
                      <div className="min-w-0">
                        <p className="font-semibold text-stone-950">{title}</p>
                        {location && (
                          <p className="mt-0.5 inline-flex items-center gap-1 text-xs text-stone-500">
                            <MapPin size={12} />
                            {location}
                          </p>
                        )}
                        <p className="mt-1 text-xs text-stone-400">{formatWithBs(event.date)}</p>
                        <span className="mt-1 inline-block rounded-full bg-[#edf6e7] px-2 py-0.5 text-[11px] font-semibold text-[#35571e]">
                          {relativeLabel(event.date)}
                        </span>
                      </div>
                    </div>
                  );
                })}
                {upcoming.length === 0 && (
                  <p className="px-5 py-8 text-center text-sm text-stone-500">{t("No upcoming events scheduled.", "कुनै आगामी कार्यक्रम छैन।")}</p>
                )}
              </div>
            </div>
          </aside>
        </section>
      </main>
      <Footer />
    </div>
  );
}

function PostCard({ post }: { post: NewsPost }) {
  const { t, lang } = useLang();
  const cfg = TYPE_CONFIG[post.type] ?? TYPE_CONFIG.announcement;
  const Icon = cfg.icon;
  const title = lang === "ne" && post.titleNe ? post.titleNe : post.title;
  const body = lang === "ne" && post.bodyNe ? post.bodyNe : post.body;
  const image = resolvePhotoUrl(post.image);

  return (
    <article className="overflow-hidden rounded-2xl border border-stone-200 bg-white transition hover:border-[#b9cda2]">
      {image && (
        <div className="aspect-[16/7] w-full overflow-hidden border-b border-stone-200 bg-[#fbf8f1]">
          <img src={image} alt={title} className="h-full w-full object-cover" />
        </div>
      )}
      <div className="p-5">
        <div className="flex items-center justify-between gap-3">
          <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold ${cfg.badge}`}>
            <Icon size={13} />
            {t(cfg.en, cfg.ne)}
          </span>
          <span className="text-xs text-stone-400">{formatWithBs(post.date)}</span>
        </div>
        <h2 className="mt-3 font-serif text-2xl font-semibold text-stone-950">{title}</h2>
        <p className="mt-2 text-sm leading-7 text-stone-600">{body}</p>
      </div>
    </article>
  );
}

export default News;
