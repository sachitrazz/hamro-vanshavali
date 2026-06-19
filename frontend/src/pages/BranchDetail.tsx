import { useMemo, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, Filter, GitBranch, Search } from "lucide-react";
import Footer from "../components/Footer";
import Navbar from "../components/Navbar";
import FamilyTreeCanvas from "../components/FamilyTreeCanvas";
import EmptyState from "../components/EmptyState";
import { MemberArchiveCard } from "./Members";
import { useMembers } from "../context/MembersContext";
import { buildFamilyIndex } from "../lib/relationships";
import { getBranchGenerations, getBranchMembers, getBranchStats, getRootFather } from "../lib/branches";
import { useLang } from "../context/LanguageContext";
import { formatWithBs } from "../lib/nepali-date";

const fieldClass =
  "w-full rounded-xl border border-stone-300 bg-white/95 px-4 py-3 text-sm text-stone-950 outline-none transition focus:border-[#4B7A27] focus:ring-2 focus:ring-[#dcebcf]";

function BranchDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { members } = useMembers();
  const { t, memberName } = useLang();
  const founderId = Number(id);

  const index = useMemo(() => buildFamilyIndex(members), [members]);
  const rootFather = useMemo(() => getRootFather(members), [members]);
  const founder = index.byId.get(founderId);
  const isBranchFounder = Boolean(founder && rootFather && founder.fatherId === rootFather.id);

  const branchMembers = useMemo(
    () => (founder && isBranchFounder ? getBranchMembers(index, founder) : []),
    [founder, isBranchFounder, index]
  );
  const stats = useMemo(() => getBranchStats(branchMembers), [branchMembers]);
  const generations = useMemo(() => getBranchGenerations(branchMembers), [branchMembers]);
  const genList = useMemo(() => [...new Set(branchMembers.map((m) => m.generationLevel))].sort((a, b) => a - b), [branchMembers]);

  const [search, setSearch] = useState("");
  const [genFilter, setGenFilter] = useState("");
  const [genderFilter, setGenderFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [sort, setSort] = useState("generation");

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase();
    return branchMembers
      .filter((member) => {
        if (query && !member.fullName.toLowerCase().includes(query) && !(member.nameNe ?? "").toLowerCase().includes(query) && !(member.profession ?? "").toLowerCase().includes(query)) return false;
        if (genFilter && member.generationLevel !== Number(genFilter)) return false;
        if (genderFilter && member.gender !== genderFilter) return false;
        if (statusFilter === "Alive" && member.isDeceased) return false;
        if (statusFilter === "Deceased" && !member.isDeceased) return false;
        return true;
      })
      .sort((a, b) => {
        if (sort === "name") return a.fullName.localeCompare(b.fullName);
        if (sort === "oldest") return (a.dob || "9999").localeCompare(b.dob || "9999");
        if (sort === "newest") return (b.dob || "").localeCompare(a.dob || "");
        return a.generationLevel - b.generationLevel || a.fullName.localeCompare(b.fullName);
      });
  }, [branchMembers, search, genFilter, genderFilter, statusFilter, sort]);

  if (!founder || !isBranchFounder) {
    return (
      <div className="min-h-screen bg-[#f7f4ef] text-stone-950">
        <Navbar />
        <main className="mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:px-8">
          <div className="rounded-2xl border border-stone-200 bg-white p-8 text-center">
            <p className="text-xs font-semibold uppercase tracking-[0.24em] text-[#6e7f47]">{t("Branch not found", "शाखा फेला परेन")}</p>
            <h1 className="mt-3 font-serif text-3xl font-semibold">
              {founder
                ? t(`${founder.fullName} is not a branch founder.`, `${memberName(founder)} शाखा संस्थापक होइनन्।`)
                : t("No branch exists for this id.", "यो आईडीको लागि कुनै शाखा छैन।")}
            </h1>
            <p className="mt-2 text-sm text-stone-600">
              {t("Branches are founded by the direct children of the root father.", "शाखाहरू मूल पूर्वजका प्रत्यक्ष सन्तानहरूद्वारा स्थापना हुन्छन्।")}
            </p>
            <Link to="/branches" className="mt-6 inline-flex rounded-xl bg-stone-950 px-5 py-3 text-sm font-semibold text-white">
              {t("Back to branches", "शाखाहरूमा फर्कनुहोस्")}
            </Link>
          </div>
        </main>
        <Footer />
      </div>
    );
  }

  const maxGenCount = Math.max(1, ...generations.map((g) => g.count));

  return (
    <div className="min-h-screen bg-[#f7f4ef] text-stone-950">
      <Navbar />
      <main className="mx-auto max-w-7xl px-4 pb-12 pt-6 sm:px-6 lg:px-8">
        <Link to="/branches" className="inline-flex items-center gap-1.5 text-sm font-semibold text-stone-600 hover:text-stone-950">
          <ArrowLeft size={16} />
          {t("All branches", "सबै शाखाहरू")}
        </Link>

        {/* Header */}
        <section className="mt-3 overflow-hidden rounded-2xl border border-stone-200 bg-white">
          <div className="h-2 bg-[linear-gradient(90deg,#4B7A27,#d6a14a,#6f8fb8)]" />
          <div className="px-6 py-6 sm:px-8">
            <div className="flex items-center gap-2 text-[#6e7f47]">
              <GitBranch size={16} />
              <p className="text-xs font-semibold uppercase tracking-[0.24em]">{t("Branch", "शाखा")}</p>
            </div>
            <h1 className="mt-2 font-serif text-4xl font-semibold sm:text-5xl">{`${memberName(founder).trim().split(/\s+/)[0]} ${t("Branch", "शाखा")}`}</h1>
            <p className="mt-2 text-stone-600">
              {t("Founder", "संस्थापक")}:{" "}
              <Link to={`/member/${founder.id}`} className="font-semibold text-[#35571e] hover:underline">
                {memberName(founder)}
              </Link>
            </p>
          </div>
        </section>

        {/* Analytics */}
        <section className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <Analytic label={t("Total Members", "कुल सदस्यहरू")} value={stats.total} highlight />
          <Analytic label={t("Living", "जीवित")} value={stats.living} />
          <Analytic label={t("Deceased", "दिवंगत")} value={stats.deceased} />
          <Analytic label={t("Generations", "पुस्ताहरू")} value={stats.generations} />
          <Analytic label={t("Male", "पुरुष")} value={stats.male} />
          <Analytic label={t("Female", "महिला")} value={stats.female} />
          <Analytic label={t("Avg / Generation", "औसत / पुस्ता")} value={stats.avgPerGeneration} />
          <Analytic label={t("Direct Children", "प्रत्यक्ष सन्तान")} value={(index.childrenByFather.get(founder.id) ?? []).length} />
        </section>

        <section className="mt-5 grid gap-3 sm:grid-cols-2">
          <PersonStat label={t("Oldest member", "सबैभन्दा जेठो सदस्य")} person={stats.oldest} memberNameFn={memberName} t={t} />
          <PersonStat label={t("Youngest member", "सबैभन्दा कान्छो सदस्य")} person={stats.youngest} memberNameFn={memberName} t={t} />
        </section>

        {/* Generation breakdown + tree */}
        <section className="mt-5 grid gap-5 lg:grid-cols-[320px_1fr]">
          <div className="rounded-2xl border border-stone-200 bg-white p-6">
            <p className="text-xs font-semibold uppercase tracking-[0.24em] text-[#6e7f47]">{t("Generation Breakdown", "पुस्ता विवरण")}</p>
            <div className="mt-4 space-y-3">
              {generations.map(({ generation, count }) => (
                <div key={generation}>
                  <div className="flex items-center justify-between text-sm">
                    <span className="font-semibold text-stone-700">{t("Generation", "पुस्ता")} {generation}</span>
                    <span className="text-stone-500">{count}</span>
                  </div>
                  <div className="mt-1 h-2.5 overflow-hidden rounded-full bg-stone-100">
                    <div className="h-full rounded-full bg-[#4B7A27]" style={{ width: `${(count / maxGenCount) * 100}%` }} />
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="overflow-hidden rounded-2xl border border-stone-200 bg-[linear-gradient(135deg,#eef3ea,#f7f4ef_50%,#edf2f8)]">
            <div className="border-b border-stone-200 bg-white/70 px-5 py-3">
              <p className="text-xs font-semibold uppercase tracking-[0.24em] text-[#6e7f47]">{t("Branch Tree", "शाखा वृक्ष")}</p>
            </div>
            <div className="h-[60vh] min-h-[440px]">
              <FamilyTreeCanvas members={branchMembers} onSelect={(memberId) => navigate(`/member/${memberId}`)} />
            </div>
          </div>
        </section>

        {/* Members */}
        <section className="mt-6">
          <div className="rounded-2xl border border-stone-200 bg-white p-4 sm:p-5">
            <div className="grid gap-3 lg:grid-cols-[1fr_150px_140px_140px_150px]">
              <label className="relative block">
                <Search className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-stone-400" size={18} />
                <input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder={t("Search this branch...", "यो शाखामा खोज्नुहोस्...")}
                  className={`${fieldClass} pl-11`}
                />
              </label>
              <select value={genFilter} onChange={(e) => setGenFilter(e.target.value)} className={fieldClass}>
                <option value="">{t("All generations", "सबै पुस्ता")}</option>
                {genList.map((g) => (
                  <option key={g} value={g}>
                    {t("Gen", "पुस्ता")} {g}
                  </option>
                ))}
              </select>
              <select value={genderFilter} onChange={(e) => setGenderFilter(e.target.value)} className={fieldClass}>
                <option value="">{t("All genders", "सबै लिङ्ग")}</option>
                <option value="Male">{t("Male", "पुरुष")}</option>
                <option value="Female">{t("Female", "महिला")}</option>
              </select>
              <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className={fieldClass}>
                <option value="">{t("Any status", "सबै अवस्था")}</option>
                <option value="Alive">{t("Alive", "जीवित")}</option>
                <option value="Deceased">{t("Deceased", "दिवंगत")}</option>
              </select>
              <select value={sort} onChange={(e) => setSort(e.target.value)} className={fieldClass}>
                <option value="generation">{t("Sort: Generation", "क्रम: पुस्ता")}</option>
                <option value="name">{t("Sort: Name", "क्रम: नाम")}</option>
                <option value="oldest">{t("Sort: Oldest", "क्रम: जेठो")}</option>
                <option value="newest">{t("Sort: Newest", "क्रम: कान्छो")}</option>
              </select>
            </div>
            <p className="mt-4 inline-flex items-center gap-2 border-t border-stone-200 pt-4 text-sm text-stone-600">
              <Filter size={16} />
              {t("Showing", "देखाइएको")} <span className="font-semibold text-stone-950">{filtered.length}</span> {t("of", "मध्ये")} {branchMembers.length} {t("branch members", "शाखा सदस्यहरू")}
            </p>
          </div>

          <div className="mt-4 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {filtered.map((member) => (
              <MemberArchiveCard
                key={member.id}
                member={member}
                father={member.fatherId != null ? index.byId.get(member.fatherId) : undefined}
                childCount={(index.childrenByFather.get(member.id) ?? []).length}
              />
            ))}
            {filtered.length === 0 && (
              <EmptyState
                className="sm:col-span-2 xl:col-span-3"
                title={t("No members match", "कोही सदस्य मेल खाएन")}
                description={t("Try removing a filter or broadening your search.", "फिल्टर हटाउनुहोस् वा फराकिलो खोजी गर्नुहोस्।")}
              />
            )}
          </div>
        </section>
      </main>
      <Footer />
    </div>
  );
}

function Analytic({ label, value, highlight }: { label: string; value: number; highlight?: boolean }) {
  return (
    <div className={`rounded-xl border p-4 ${highlight ? "border-[#cfddbc] bg-[#f1f8ea]" : "border-stone-200 bg-white"}`}>
      <p className="font-serif text-3xl font-semibold text-stone-950">{value}</p>
      <p className="mt-1 text-xs font-semibold uppercase tracking-[0.14em] text-stone-500">{label}</p>
    </div>
  );
}

function PersonStat({
  label,
  person,
  memberNameFn,
  t,
}: {
  label: string;
  person?: { id: number; fullName: string; nameNe?: string; dob: string };
  memberNameFn: (m: { fullName: string; nameNe?: string }) => string;
  t: (en: string, ne: string) => string;
}) {
  return (
    <div className="rounded-2xl border border-stone-200 bg-white p-5">
      <p className="text-xs font-semibold uppercase tracking-[0.2em] text-stone-500">{label}</p>
      {person ? (
        <Link to={`/member/${person.id}`} className="mt-2 block">
          <p className="font-serif text-2xl font-semibold text-stone-950 hover:text-[#35571e]">{memberNameFn(person)}</p>
          <p className="mt-0.5 text-sm text-stone-500">{person.dob ? formatWithBs(person.dob) : t("Date of birth not recorded", "जन्म मिति उल्लेख छैन")}</p>
        </Link>
      ) : (
        <p className="mt-2 text-stone-600">{t("No dated records.", "कुनै मिति अभिलेख छैन।")}</p>
      )}
    </div>
  );
}

export default BranchDetail;
