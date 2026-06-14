import { useMemo } from "react";
import { Link, useNavigate } from "react-router-dom";
import Footer from "../components/Footer";
import Navbar from "../components/Navbar";
import { useMembers } from "../context/MembersContext";
import { familyArchiveName, readStoredFamily } from "../lib/family";
import { resolvePhotoUrl } from "../lib/api";

function formatNumber(value: number) {
  return value.toLocaleString();
}

function Home() {
  const { members } = useMembers();
  const navigate = useNavigate();
  const family = readStoredFamily();

  const stats = useMemo(() => {
    const totalMembers = members.length;
    const maleMembers = members.filter((member) => member.gender === "Male").length;
    const femaleMembers = members.filter((member) => member.gender === "Female").length;
    const totalGenerations = members.reduce((max, member) => Math.max(max, member.generationLevel ?? 0), 0);
    const rootFather = members.find((member) => member.fatherId == null);
    const familyUnits = members.filter((member) => members.some((child) => child.fatherId === member.id)).length;

    return { totalMembers, maleMembers, femaleMembers, totalGenerations, rootFather, familyUnits };
  }, [members]);

  const generationBreakdown = useMemo(() => {
    const counts = new Map<number, number>();
    members.forEach((member) => counts.set(member.generationLevel, (counts.get(member.generationLevel) ?? 0) + 1));
    return Array.from(counts.entries())
      .sort((a, b) => b[1] - a[1])
      .map(([generationLevel, count]) => ({ generationLevel, count }))
      .slice(0, 8);
  }, [members]);

  const recentMembers = useMemo(() => [...members].slice(-6).reverse(), [members]);

  return (
    <div className="min-h-screen bg-[#f7f4ef] text-stone-950">
      <Navbar />

      <main className="mx-auto max-w-7xl px-4 pb-12 pt-6 sm:px-6 lg:px-8">
        <section className="overflow-hidden rounded-2xl border border-stone-200 bg-white">
          <div className="h-2 bg-[linear-gradient(90deg,#4B7A27,#d6a14a,#6f8fb8)]" />
          <div className="grid gap-8 bg-[linear-gradient(135deg,#fffaf0_0%,#edf6e7_48%,#e8f0fb_100%)] p-6 sm:p-10 lg:grid-cols-[1fr_420px] lg:items-center">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.24em] text-[#6e7f47]">{familyArchiveName(family)}</p>
              <h1 className="mt-4 font-serif text-5xl font-semibold tracking-tight text-stone-950 sm:text-6xl">
                {family.familyName} family, in one archive.
              </h1>
              <div className="mt-8 flex flex-col gap-3 sm:flex-row">
                <button
                  type="button"
                  onClick={() => navigate("/members")}
                  className="rounded-xl bg-stone-950 px-5 py-3 text-sm font-semibold text-white transition hover:bg-stone-800"
                >
                  Search archive
                </button>
                <button
                  type="button"
                  onClick={() => navigate("/tree")}
                  className="rounded-xl border border-stone-300 bg-white/80 px-5 py-3 text-sm font-semibold text-stone-950 transition hover:bg-white"
                >
                  Explore tree
                </button>
              </div>
            </div>

            <div className="grid gap-3 rounded-2xl border border-white/70 bg-white/70 p-4">
              <Stat label="Total recorded" value={formatNumber(stats.totalMembers)} />
              <div className="grid grid-cols-2 gap-3">
                <Stat label="Male" value={formatNumber(stats.maleMembers)} />
                <Stat label="Female" value={formatNumber(stats.femaleMembers)} />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <Stat label="Family units" value={formatNumber(stats.familyUnits)} />
                <Stat label="Generations" value={formatNumber(stats.totalGenerations)} />
              </div>
              <div className="rounded-xl border border-stone-200 bg-white px-4 py-3">
                <p className="text-xs font-semibold uppercase tracking-[0.18em] text-stone-500">Root father</p>
                <p className="mt-1 truncate font-serif text-xl font-semibold text-stone-950">{stats.rootFather?.fullName ?? "Not set"}</p>
              </div>
            </div>
          </div>
        </section>

        <section className="mt-6 grid gap-6 xl:grid-cols-[1.1fr_0.9fr]">
          <div className="rounded-2xl border border-stone-200 bg-white p-5">
            <Header eyebrow="Browse by generation" title="पुस्ता अनुसार" />
            <div className="mt-5 grid gap-3 sm:grid-cols-2">
              {generationBreakdown.map((item) => (
                <button
                  key={item.generationLevel}
                  type="button"
                  onClick={() => navigate(`/members?gen=${item.generationLevel}`)}
                  className="group flex items-center justify-between rounded-xl border border-stone-200 bg-[#fbf8f1] p-4 text-left transition hover:border-[#b9cda2] hover:bg-white"
                >
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-[0.18em] text-stone-500">Generation {item.generationLevel}</p>
                    <p className="mt-1 font-serif text-2xl font-semibold text-stone-950">{item.count} people</p>
                  </div>
                  <span className="text-xl text-stone-400 transition group-hover:translate-x-1">→</span>
                </button>
              ))}
            </div>
          </div>

          <div className="rounded-2xl border border-stone-200 bg-white p-5">
            <Header eyebrow="Recently added" title="हाल थपिएका" />
            <div className="mt-5 grid gap-3">
              {recentMembers.map((member) => (
                <Link
                  key={member.id}
                  to={`/member/${member.id}`}
                  className="flex items-center gap-3 rounded-xl border border-stone-200 bg-[#fbf8f1] p-3 transition hover:border-[#b9cda2] hover:bg-white"
                >
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-[linear-gradient(135deg,#eaf4df,#f8efe1)] font-serif text-xl font-semibold text-[#4B7A27]">
                    {member.photo ? <img src={resolvePhotoUrl(member.photo)} alt={member.fullName} className="h-full w-full object-cover" /> : member.fullName.charAt(0)}
                  </div>
                  <div className="min-w-0">
                    <p className="truncate font-semibold text-stone-950">{member.fullName}</p>
                    <p className="text-xs uppercase tracking-[0.14em] text-stone-500">Gen {member.generationLevel} · {member.gender}</p>
                  </div>
                </Link>
              ))}
              {recentMembers.length === 0 && <p className="rounded-xl border border-dashed border-stone-300 p-5 text-sm text-stone-600">No records yet.</p>}
            </div>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}

function Header({ eyebrow, title }: { eyebrow: string; title: string }) {
  return (
    <div>
      <p className="text-xs font-semibold uppercase tracking-[0.24em] text-[#6e7f47]">{eyebrow}</p>
      <h2 className="mt-2 font-serif text-3xl font-semibold text-stone-950">{title}</h2>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl border border-stone-200 bg-white px-4 py-3">
      <p className="text-xs font-semibold uppercase tracking-[0.18em] text-stone-500">{label}</p>
      <p className="mt-1 font-serif text-3xl font-semibold text-stone-950">{value}</p>
    </div>
  );
}

export default Home;
