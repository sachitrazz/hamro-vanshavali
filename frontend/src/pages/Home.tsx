import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowRight, GitBranch, Search, Users } from "lucide-react";
import Footer from "../components/Footer";
import Navbar from "../components/Navbar";
import { familyArchiveName } from "../lib/family";
import { transliterateName } from "../lib/transliterate";
import { useMembers } from "../context/MembersContext";
import { useFamily } from "../context/FamilyContext";
import { resolvePhotoUrl } from "../lib/api";
import { buildFamilyIndex, getChildren, getDescendantCount, getLineagePath } from "../lib/relationships";
import { getBranchFounders, getBranches } from "../lib/branches";
import { useLang } from "../context/LanguageContext";
import type { Person } from "../types/person";
import type { HeroSlide } from "../types/family";

function formatNumber(value: number) {
  return value.toLocaleString();
}

function Home() {
  const { members } = useMembers();
  const navigate = useNavigate();
  const { family } = useFamily();
  const { memberName, t, lang } = useLang();
  const [query, setQuery] = useState("");
  const index = useMemo(() => buildFamilyIndex(members), [members]);

  const stats = useMemo(() => {
    const totalMembers = members.length;
    const female = members.filter((m) => m.gender === "Female").length;
    const male = totalMembers - female;
    const totalGenerations = members.reduce((max, m) => Math.max(max, m.generationLevel ?? 0), 0);
    const rootFather = members.find((m) => m.fatherId == null);
    const branches = getBranchFounders(index, members).length;
    const founderDescendants = rootFather ? getDescendantCount(index, rootFather) : 0;
    return { totalMembers, male, female, totalGenerations, rootFather, branches, founderDescendants };
  }, [members, index]);

  const branches = useMemo(() => getBranches(index, members), [index, members]);

  const recentMembers = useMemo(() => [...members].slice(-6).reverse(), [members]);

  const familyName = lang === "ne" ? transliterateName(family.familyName) : family.familyName;

  function branchLabel(member: Person) {
    const path = getLineagePath(index, member);
    const founder = path.length > 1 ? path[1] : null;
    if (!founder) return t("Root line", "मूल वंश");
    const first = memberName(founder).trim().split(/\s+/)[0];
    return `${first} ${t("Branch", "शाखा")}`;
  }

  function runSearch() {
    const q = query.trim();
    navigate(q ? `/members?search=${encodeURIComponent(q)}` : "/members");
  }

  return (
    <div className="min-h-screen bg-[#f7f4ef] text-stone-950">
      <Navbar />

      {/* ── HERO ── */}
      <section className="border-b border-stone-200 bg-white">
        <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
          <div className="grid gap-10 lg:grid-cols-[1fr_380px] lg:items-center">

            {/* Left: text + search */}
            <div>
              <div className="flex flex-wrap items-center gap-3">
                <p className="text-xs font-semibold uppercase tracking-[0.28em] text-[#6e7f47]">
                  {familyArchiveName(family)}
                </p>
                {stats.totalMembers > 0 && (
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-[#cfddbc] bg-[#eef6e7] px-2.5 py-0.5 text-xs font-semibold text-[#35571e]">
                    <Users size={12} />
                    {formatNumber(stats.totalMembers)} {t("records", "अभिलेख")}
                  </span>
                )}
              </div>

              <h1 className="mt-5 font-serif text-5xl font-semibold leading-[1.35] tracking-tight text-stone-950 sm:text-6xl sm:leading-[1.3]">
                {familyName}{" "}
                <span className="text-[#9a7b3f]">वंशावली</span>
                {lang === "en" && <><br /><span className="text-stone-400 text-4xl sm:text-5xl">family archive</span></>}
              </h1>

              {family.description && (
                <p className="mt-4 max-w-lg text-base leading-7 text-stone-500">{family.description}</p>
              )}

              <div className="mt-7 flex max-w-xl flex-col gap-2 sm:flex-row">
                <label className="relative flex-1">
                  <Search className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-stone-400" size={17} />
                  <input
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    onKeyDown={(e) => e.key === "Enter" && runSearch()}
                    placeholder={t("Search by name, village, generation…", "नाम, गाउँ, पुस्ताले खोज्नुहोस्…")}
                    className="w-full rounded-xl border border-stone-300 bg-[#fbf8f1] py-3 pl-11 pr-4 text-sm text-stone-950 outline-none transition focus:border-[#4B7A27] focus:bg-white focus:ring-2 focus:ring-[#dcebcf]"
                  />
                </label>
                <button
                  type="button"
                  onClick={runSearch}
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#4B7A27] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#3d651f]"
                >
                  {t("Search", "खोज्नुहोस्")}
                  <ArrowRight size={15} />
                </button>
              </div>

              <div className="mt-4 flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => navigate("/tree")}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-stone-200 bg-[#fbf8f1] px-3 py-2 text-xs font-semibold text-stone-700 transition hover:border-stone-300 hover:bg-white"
                >
                  <GitBranch size={13} />
                  {t("Family tree", "वंश वृक्ष")}
                </button>
                <button
                  type="button"
                  onClick={() => navigate("/members")}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-stone-200 bg-[#fbf8f1] px-3 py-2 text-xs font-semibold text-stone-700 transition hover:border-stone-300 hover:bg-white"
                >
                  <Users size={13} />
                  {t("Browse all members", "सबै सदस्य")}
                </button>
              </div>
            </div>

            {/* Right: revolving carousel */}
            <HeroCarousel
              root={stats.rootFather}
              founderDescendants={stats.founderDescendants}
              heroSlides={family.heroSlides}
            />
          </div>
        </div>
      </section>

      <main className="mx-auto max-w-7xl px-4 pb-16 pt-10 sm:px-6 lg:px-8">

        {/* ── STATS ROW ── */}
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <StatCard value={formatNumber(stats.totalMembers)} label={t("Members", "सदस्यहरू")} accent="#4B7A27" />
          <StatCard value={formatNumber(stats.totalGenerations)} label={t("Generations", "पुस्ता")} accent="#9a7b3f" />
          <StatCard value={formatNumber(stats.branches)} label={t("Branches", "शाखाहरू")} accent="#4B7A27" />
          <StatCard
            value={`${formatNumber(stats.male)} / ${formatNumber(stats.female)}`}
            label={t("Male / Female", "पुरुष / महिला")}
            accent="#9a7b3f"
          />
        </div>

        {/* ── ROOT ANCESTOR ── */}
        {stats.rootFather && (
          <div className="mt-10">
            <p className="mb-3 text-[11px] font-semibold uppercase tracking-[0.26em] text-stone-400">
              {t("Root ancestor", "मूल पूर्वज")}
            </p>
            <Link
              to={`/member/${stats.rootFather.id}`}
              className="group flex items-center gap-4 rounded-2xl border border-stone-200 bg-white p-4 transition hover:border-[#b9cda2] sm:gap-6 sm:p-5"
            >
              <div className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-stone-100 bg-[#eef6e7] font-serif text-3xl font-semibold text-[#4B7A27]">
                {stats.rootFather.photo
                  ? <img src={resolvePhotoUrl(stats.rootFather.photo)} alt="" className="h-full w-full object-cover" />
                  : memberName(stats.rootFather).charAt(0)}
              </div>
              <div className="min-w-0 flex-1">
                <p className="font-serif text-2xl font-semibold text-stone-950 sm:text-3xl">{memberName(stats.rootFather)}</p>
                <p className="mt-0.5 text-sm text-stone-500">
                  {stats.founderDescendants} {t("descendants across", "सन्तति,")} {stats.totalGenerations} {t("generations", "पुस्ता")}
                </p>
              </div>
              <span className="hidden shrink-0 items-center gap-1 text-sm font-semibold text-[#35571e] sm:inline-flex">
                {t("View profile", "प्रोफाइल")}
                <ArrowRight size={15} className="transition group-hover:translate-x-0.5" />
              </span>
            </Link>
          </div>
        )}

        {/* ── FAMILY BRANCHES ── */}
        {branches.length > 0 && (
          <section className="mt-12">
            <div className="flex items-center justify-between gap-4 pb-3 border-b border-stone-200">
              <h2 className="font-serif text-2xl font-semibold text-stone-950">
                {t("Family branches", "पारिवारिक शाखाहरू")}
              </h2>
              <Link to="/branches" className="text-sm font-semibold text-[#35571e] hover:underline">
                {t("Explore branches", "शाखाहरू हेर्नुहोस्")} →
              </Link>
            </div>
            <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {branches.slice(0, 6).map((branch) => (
                <Link
                  key={branch.founder.id}
                  to="/branches"
                  className="group rounded-xl border border-stone-200 bg-white p-4 transition hover:border-[#b9cda2]"
                >
                  <div className="flex items-center justify-between gap-3">
                    <p className="truncate font-serif text-lg font-semibold text-stone-950">
                      {memberName(branch.founder).trim().split(/\s+/)[0]} {t("Branch", "शाखा")}
                    </p>
                    <span className="shrink-0 rounded-full bg-[#eef6e7] px-2.5 py-0.5 text-xs font-semibold text-[#35571e]">
                      {branch.stats.total} {t("members", "सदस्य")}
                    </span>
                  </div>
                  <p className="mt-1 truncate text-sm text-stone-500">
                    {t("Founded by", "संस्थापक")} {memberName(branch.founder)}
                  </p>
                  <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs text-stone-500">
                    <span>{branch.stats.generations} {t("generations", "पुस्ता")}</span>
                    <span>{branch.stats.living} {t("living", "जीवित")}</span>
                    {branch.stats.deceased > 0 && (
                      <span>{branch.stats.deceased} {t("deceased", "दिवंगत")}</span>
                    )}
                  </div>
                </Link>
              ))}
            </div>
          </section>
        )}

        {/* ── RECENTLY ADDED ── */}
        {recentMembers.length > 0 && (
          <section className="mt-12">
            <div className="flex items-center justify-between gap-4 pb-3 border-b border-stone-200">
              <h2 className="font-serif text-2xl font-semibold text-stone-950">
                {t("Recently added", "हालै थपिएका")}
              </h2>
              <Link to="/members" className="text-sm font-semibold text-[#35571e] hover:underline">
                {t("View all", "सबै")} →
              </Link>
            </div>
            <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {recentMembers.map((member) => (
                <Link
                  key={member.id}
                  to={`/member/${member.id}`}
                  className="group flex items-center gap-3 rounded-xl border border-stone-200 bg-white p-4 transition hover:border-[#b9cda2]"
                >
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-full border border-stone-100 bg-[#eef6e7] font-serif text-base font-semibold text-[#4B7A27]">
                    {member.photo
                      ? <img src={resolvePhotoUrl(member.photo)} alt={memberName(member)} className="h-full w-full object-cover" />
                      : memberName(member).charAt(0)}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-semibold text-stone-950">{memberName(member)}</p>
                    <p className="truncate text-xs text-stone-500">{branchLabel(member)} · {t("Gen", "पु.")} {member.generationLevel}</p>
                  </div>
                  <span className="shrink-0 text-[10px] font-semibold text-stone-400">#{member.id}</span>
                </Link>
              ))}
            </div>
          </section>
        )}

        {/* ── CONTRIBUTE CTA ── */}
        <section className="mt-12 rounded-2xl border border-[#cfddbc] bg-[#eef6e7] px-6 py-8 sm:px-8">
          <div className="flex flex-col gap-5 lg:flex-row lg:items-start lg:justify-between">
            <div className="max-w-xl">
              <h2 className="font-serif text-2xl font-semibold text-[#33521c] sm:text-3xl">
                {t("Know someone missing from this archive?", "यस अभिलेखमा कोही छुटेको छ?")}
              </h2>
              <p className="mt-2 text-sm leading-7 text-[#4a6835]">
                {t(
                  "If you know a relative not yet in the record — share their name, dates, and any photos. The admin reviews and adds them.",
                  "कुनै नातेदार अभिलेखमा छैन भने — नाम, मिति र तस्बिर साझा गर्नुहोस्। प्रशासकले हेरेर थप्नेछन्।"
                )}
              </p>
              <ul className="mt-4 space-y-1 text-xs font-medium text-[#4a6835]">
                <li>→ {t("Births and new family members", "जन्म र नयाँ परिवारका सदस्यहरू")}</li>
                <li>→ {t("Marriages and family connections", "विवाह र पारिवारिक सम्बन्धहरू")}</li>
                <li>→ {t("Old photos and historical records", "पुराना तस्बिर र ऐतिहासिक अभिलेखहरू")}</li>
                <li>→ {t("Corrections to existing entries", "अवस्थित प्रविष्टिमा सुधार")}</li>
              </ul>
            </div>
            <div className="flex shrink-0 flex-col gap-2">
              <Link
                to="/about"
                className="rounded-xl bg-[#4B7A27] px-6 py-3 text-center text-sm font-semibold text-white transition hover:bg-[#3d651f]"
              >
                {t("Contact admin", "प्रशासकलाई सम्पर्क")}
              </Link>
              <Link
                to="/members"
                className="rounded-xl border border-[#b9cda2] px-6 py-3 text-center text-sm font-semibold text-[#35571e] transition hover:bg-[#e0edce]"
              >
                {t("Browse the archive", "अभिलेख हेर्नुहोस्")}
              </Link>
            </div>
          </div>
        </section>

        {/* ── MINI LINEAGE ── */}
        {stats.rootFather && (
          <section className="mt-12">
            <div className="flex items-center justify-between gap-4 pb-3 border-b border-stone-200">
              <h2 className="font-serif text-2xl font-semibold text-stone-950">
                {t("Lineage preview", "वंश झलक")}
              </h2>
              <Link to="/tree" className="text-sm font-semibold text-[#35571e] hover:underline">
                {t("Open full tree", "पूरा वृक्ष")} →
              </Link>
            </div>
            <MiniLineage root={stats.rootFather} index={index} />
          </section>
        )}
      </main>

      <Footer />
    </div>
  );
}

/* ── Sub-components ── */

/* ── Hero carousel ── */
type CarouselSlide = {
  key: string;
  to?: string;
  photoUrl?: string;
  initial: string;
  badge?: string;
  title: string;
  caption?: string;
};

function HeroCarousel({
  root,
  founderDescendants,
  heroSlides,
}: {
  root?: Person;
  founderDescendants: number;
  heroSlides?: HeroSlide[];
}) {
  const { memberName, t } = useLang();
  const [active, setActive] = useState(0);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const slides: CarouselSlide[] = useMemo(() => {
    const list: CarouselSlide[] = [];
    if (root) {
      const name = memberName(root);
      list.push({
        key: "founder",
        to: `/member/${root.id}`,
        photoUrl: resolvePhotoUrl(root.photo),
        initial: name.trim().charAt(0) || "?",
        badge: t("The Founder", "मूल पूर्वज"),
        title: name,
        caption: `${founderDescendants} ${t("descendants", "सन्तति")}`,
      });
    }
    for (const s of heroSlides ?? []) {
      if (!s.photoUrl) continue;
      list.push({
        key: `hero-${s.id}`,
        photoUrl: resolvePhotoUrl(s.photoUrl),
        initial: (s.title || "").trim().charAt(0) || "★",
        title: s.title || "",
        caption: s.caption || "",
      });
    }
    return list;
  }, [root, founderDescendants, heroSlides, memberName, t]);

  function restart() {
    if (timerRef.current) clearInterval(timerRef.current);
    timerRef.current = setInterval(() => setActive((a) => (a + 1) % Math.max(slides.length, 1)), 3500);
  }

  useEffect(() => {
    if (slides.length < 2) return;
    restart();
    return () => { if (timerRef.current) clearInterval(timerRef.current); };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [slides.length]);

  function goTo(idx: number) {
    setActive(idx);
    restart();
  }

  if (slides.length === 0) return null;

  // Clamp during render so a shrinking slide list never points out of bounds.
  const activeIndex = active % slides.length;
  const slide = slides[activeIndex];

  const inner = (
    <>
      {slide.badge && (
        <span className="absolute left-5 top-5 z-10 rounded-md bg-[#33521c] px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.18em] text-white">
          {slide.badge}
        </span>
      )}
      {/* Photo area */}
      <div className="aspect-[4/5] w-full overflow-hidden rounded-xl border border-stone-100 bg-[linear-gradient(135deg,#eaf4df,#f8efe1)]">
        {slide.photoUrl ? (
          <img
            src={slide.photoUrl}
            alt={slide.title}
            key={slide.key}
            className="h-full w-full object-cover transition duration-500 group-hover:scale-[1.03]"
          />
        ) : (
          <div key={slide.key} className="flex h-full w-full items-center justify-center font-serif text-8xl font-semibold text-[#4B7A27]">
            {slide.initial}
          </div>
        )}
      </div>
      {/* Caption */}
      {(slide.title || slide.caption) && (
        <div className="flex items-end justify-between gap-2 px-2 pb-1 pt-4">
          <div className="min-w-0">
            {slide.title && <p className="truncate font-serif text-2xl font-semibold text-stone-950">{slide.title}</p>}
            {slide.caption && <p className="mt-0.5 text-sm text-stone-500">{slide.caption}</p>}
          </div>
          {slide.to && (
            <span className="shrink-0 text-sm font-semibold text-[#35571e]">
              {t("View", "हेर्नुहोस्")} <ArrowRight size={14} className="inline transition group-hover:translate-x-0.5" />
            </span>
          )}
        </div>
      )}
    </>
  );

  const cardClass =
    "group relative block overflow-hidden rounded-2xl border border-stone-200 bg-white p-3 shadow-[0_24px_48px_-36px_rgba(28,25,23,0.5)] transition-shadow hover:shadow-[0_28px_56px_-32px_rgba(28,25,23,0.6)]";

  return (
    <div className="relative select-none">
      {slide.to ? (
        <Link to={slide.to} className={cardClass}>
          {inner}
        </Link>
      ) : (
        <div className={cardClass}>{inner}</div>
      )}

      {/* Dots */}
      {slides.length > 1 && (
        <div className="mt-3 flex justify-center gap-1.5">
          {slides.map((s, i) => (
            <button
              key={s.key}
              type="button"
              onClick={() => goTo(i)}
              aria-label={`Slide ${i + 1}`}
              className={`h-1.5 rounded-full transition-all ${i === activeIndex ? "w-6 bg-[#4B7A27]" : "w-1.5 bg-stone-300 hover:bg-stone-400"}`}
            />
          ))}
        </div>
      )}
    </div>
  );
}

function StatCard({ value, label, accent }: { value: string; label: string; accent: string }) {
  return (
    <div className="rounded-2xl border border-stone-200 bg-white px-5 py-5">
      <p className="font-serif text-3xl font-semibold" style={{ color: accent }}>{value}</p>
      <p className="mt-1 text-xs font-semibold uppercase tracking-[0.16em] text-stone-500">{label}</p>
    </div>
  );
}

function MiniLineage({ root, index }: { root: Person; index: ReturnType<typeof buildFamilyIndex> }) {
  const { memberName, t } = useLang();

  const nodes = useMemo(() => {
    const children = getChildren(index, root).slice(0, 3);
    const focusChild = children[0];
    const focus = focusChild ? getChildren(index, focusChild)[0] : undefined;
    return { children, focus, focusParent: focusChild };
  }, [root, index]);

  const short = (person: Person) => memberName(person).trim().split(/\s+/)[0];

  return (
    <div className="mt-5 overflow-hidden rounded-2xl border border-stone-200 bg-white">
      <div className="bg-[linear-gradient(135deg,#eef3ea,#f7f4ef_50%,#edf2f8)] p-6">
        <div className="flex flex-col items-center gap-0">
          <TreeBox label={short(root)} variant="focus" />
          <span className="h-5 w-px bg-stone-300" />
          <div className="flex items-start justify-center gap-3">
            {nodes.children.map((child) => (
              <div key={child.id} className="flex flex-col items-center">
                <TreeBox label={short(child)} variant={child.gender === "Female" ? "female" : "male"} />
                {nodes.focus && nodes.focusParent?.id === child.id && (
                  <>
                    <span className="h-5 w-px bg-stone-300" />
                    <TreeBox label={short(nodes.focus)} variant={nodes.focus.gender === "Female" ? "female" : "male"} />
                  </>
                )}
              </div>
            ))}
            {nodes.children.length === 0 && (
              <p className="py-4 text-xs text-stone-500">{t("No descendants recorded.", "सन्तति अभिलेख छैन।")}</p>
            )}
          </div>
        </div>
        <div className="mt-6 flex items-center justify-center gap-4 text-[11px] font-medium text-stone-500">
          <LegendDot color="#4B7A27" label={t("Male", "पुरुष")} />
          <LegendDot color="#8b5e7e" label={t("Female", "महिला")} />
          <LegendDot color="#9a7b3f" label={t("Founder", "पूर्वज")} />
        </div>
      </div>
    </div>
  );
}

function TreeBox({ label, variant }: { label: string; variant: "male" | "female" | "focus" }) {
  const styles =
    variant === "focus"
      ? "border-[#caa35a] bg-[#fbf2e2] text-[#7a5a1f]"
      : variant === "female"
        ? "border-[#d8b9cd] bg-[#fbeaf3] text-[#7a4263]"
        : "border-[#c2d3ac] bg-[#eef6e7] text-[#35571e]";
  return (
    <div className={`max-w-[88px] truncate rounded-lg border px-3 py-2 text-center text-xs font-semibold ${styles}`}>{label}</div>
  );
}

function LegendDot({ color, label }: { color: string; label: string }) {
  return (
    <span className="inline-flex items-center gap-1.5">
      <span className="h-2.5 w-2.5 rounded-sm" style={{ backgroundColor: color }} />
      {label}
    </span>
  );
}

export default Home;
