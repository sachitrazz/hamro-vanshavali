import { useMemo } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, GitBranch } from "lucide-react";
import Footer from "../components/Footer";
import Navbar from "../components/Navbar";
import EmptyState from "../components/EmptyState";
import { useMembers } from "../context/MembersContext";
import { buildFamilyIndex } from "../lib/relationships";
import { getBranches, getRootFather, mostCommon } from "../lib/branches";
import { useLang } from "../context/LanguageContext";
import { formatWithBs } from "../lib/nepali-date";

function Branches() {
  const { members } = useMembers();
  const { memberName, t, district } = useLang();
  const index = useMemo(() => buildFamilyIndex(members), [members]);
  const rootFather = useMemo(() => getRootFather(members), [members]);
  const branches = useMemo(() => getBranches(index, members), [index, members]);

  const insights = useMemo(() => {
    if (branches.length === 0) return null;
    const largest = branches[0];
    const oldest = members
      .filter((member) => member.dob)
      .sort((a, b) => (a.dob < b.dob ? -1 : 1))[0];
    const deepestGen = Math.max(0, ...members.map((member) => member.generationLevel));
    const childrenEdges = members.filter((member) => member.fatherId != null).length;
    const avgChildren = members.length > 0 ? Math.round((childrenEdges / members.length) * 10) / 10 : 0;
    return {
      largest,
      oldest,
      deepestGen,
      avgChildren,
      profession: mostCommon(members, (m) => m.profession),
      district: mostCommon(members, (m) => m.address?.district),
    };
  }, [branches, members]);

  return (
    <div className="min-h-screen bg-[#f7f4ef] text-stone-950">
      <Navbar />
      <main className="mx-auto max-w-7xl px-4 pb-12 pt-6 sm:px-6 lg:px-8">
        <section className="overflow-hidden rounded-2xl border border-stone-200 bg-white">
          <div className="bg-[linear-gradient(135deg,#fffaf0_0%,#edf6e7_48%,#e7eef8_100%)] px-5 py-6 sm:px-7">
            <p className="text-xs font-semibold uppercase tracking-[0.24em] text-[#6e7f47]">{t("Lineage", "वंशावली")}</p>
            <h1 className="mt-2 font-serif text-4xl font-semibold text-stone-950 sm:text-5xl">{t("Family Branches", "परिवार शाखाहरू")}</h1>
            <p className="mt-3 max-w-2xl text-sm leading-6 text-stone-600">
              {t("Explore the major branches of the family lineage and their descendants", "परिवारका प्रमुख शाखाहरू र तिनका सन्ततिहरू अन्वेषण गर्नुहोस्")}
              {rootFather ? <>, {t("each descending from", "सबै")} <span className="font-semibold text-stone-800">{memberName(rootFather)}</span>{t(" के वंशज।", " बाट उत्पन्न।")}</> : "."}
            </p>
          </div>
        </section>

        {branches.length === 0 ? (
          <div className="mt-5">
            <EmptyState
              title={t("No branches yet", "अझै कुनै शाखा छैन")}
              description={t("Branches appear once the root father has children. Add members to grow the lineage.", "मूल पूर्वजका सन्तान भएपछि शाखाहरू देखिन्छन्। वंशावली बढाउन सदस्यहरू थप्नुहोस्।")}
            />
          </div>
        ) : (
          <>
            <section className="mt-5 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {branches.map(({ founder, stats }) => {
                const displayBranchName = `${memberName(founder).trim().split(/\s+/)[0]} ${t("Branch", "शाखा")}`;
                return (
                <div key={founder.id} className="flex flex-col overflow-hidden rounded-2xl border border-stone-200 bg-white transition hover:border-[#b9cda2]">
                  <div className="border-b border-stone-200 bg-[#fbf8f1] px-5 py-4">
                    <div className="flex items-center gap-2 text-[#6e7f47]">
                      <GitBranch size={15} />
                      <p className="text-xs font-semibold uppercase tracking-[0.2em]">{t("Branch", "शाखा")}</p>
                    </div>
                    <h2 className="mt-2 font-serif text-3xl font-semibold text-stone-950">{displayBranchName}</h2>
                    <p className="mt-1 text-sm text-stone-500">{t("Founder", "संस्थापक")}: {memberName(founder)}</p>
                  </div>
                  <div className="grid grid-cols-2 gap-3 p-5">
                    <Stat label={t("Members", "सदस्यहरू")} value={stats.total} />
                    <Stat label={t("Generations", "पुस्ताहरू")} value={stats.generations} />
                    <Stat label={t("Living", "जीवित")} value={stats.living} />
                    <Stat label={t("Deceased", "दिवंगत")} value={stats.deceased} />
                  </div>
                  <div className="mt-auto p-5 pt-0">
                    <Link
                      to={`/branches/${founder.id}`}
                      className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#4B7A27] px-4 py-3 text-sm font-semibold text-white transition hover:bg-[#3d651f]"
                    >
                      {t("Explore Branch", "शाखा हेर्नुहोस्")}
                      <ArrowRight size={16} />
                    </Link>
                  </div>
                </div>
              );
              })}
            </section>

            {insights && (
              <section className="mt-6 rounded-2xl border border-stone-200 bg-white p-6">
                <p className="text-xs font-semibold uppercase tracking-[0.24em] text-[#6e7f47]">{t("Genealogy Insights", "वंशावली अन्तर्दृष्टि")}</p>
                <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  <Insight label={t("Largest branch", "सबैभन्दा ठूलो शाखा")} value={`${memberName(insights.largest.founder).trim().split(/\s+/)[0]} ${t("Branch", "शाखा")}`} sub={`${insights.largest.stats.total} ${t("members", "सदस्यहरू")}`} />
                  <Insight label={t("Oldest recorded member", "सबैभन्दा जेठो सदस्य")} value={insights.oldest ? memberName(insights.oldest) : "—"} sub={insights.oldest?.dob ? formatWithBs(insights.oldest.dob) : undefined} />
                  <Insight label={t("Deepest generation", "गहिरो पुस्ता")} value={`${t("Generation", "पुस्ता")} ${insights.deepestGen}`} />
                  <Insight label={t("Most common profession", "प्रमुख पेशा")} value={insights.profession?.value ?? "—"} sub={insights.profession ? `${insights.profession.count} ${t("members", "सदस्यहरू")}` : undefined} />
                  <Insight label={t("Most common district", "प्रमुख जिल्ला")} value={insights.district ? district(insights.district.value) : "—"} sub={insights.district ? `${insights.district.count} ${t("members", "सदस्यहरू")}` : undefined} />
                  <Insight label={t("Avg. children per member", "औसत सन्तान प्रति सदस्य")} value={String(insights.avgChildren)} />
                </div>
              </section>
            )}
          </>
        )}
      </main>
      <Footer />
    </div>
  );
}

function Stat({ label, value }: { label: string; value: number }) {
  return (
    <div className="rounded-xl border border-stone-200 bg-[#fbf8f1] p-3 text-center">
      <p className="font-serif text-2xl font-semibold text-stone-950">{value}</p>
      <p className="mt-0.5 text-[11px] font-semibold uppercase tracking-[0.14em] text-stone-500">{label}</p>
    </div>
  );
}

function Insight({ label, value, sub }: { label: string; value: string; sub?: string }) {
  return (
    <div className="rounded-xl border border-stone-200 bg-[#fbf8f1] p-4">
      <p className="text-xs font-semibold uppercase tracking-[0.16em] text-stone-500">{label}</p>
      <p className="mt-2 font-serif text-xl font-semibold text-stone-950">{value}</p>
      {sub && <p className="mt-0.5 text-xs text-stone-500">{sub}</p>}
    </div>
  );
}

export default Branches;
