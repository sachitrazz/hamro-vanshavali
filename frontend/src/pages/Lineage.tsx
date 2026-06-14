import Footer from "../components/Footer";
import LineageNode from "../components/LineageNode";
import Navbar from "../components/Navbar";
import SectionHeader from "../components/SectionHeader";
import { useMembers } from "../context/MembersContext";

function Lineage() {
  const { members } = useMembers();
  const roots = members.filter((member) => member.fatherId == null);

  return (
    <div className="min-h-screen bg-[#f7f4ef] text-stone-950">
      <Navbar />
      <main className="mx-auto max-w-6xl px-4 pb-10 pt-6 sm:px-6 lg:px-8">
        <SectionHeader eyebrow="Lineage" title="Lineage explorer" />

        <div className="mt-6 rounded-2xl border border-stone-200 bg-white p-5">
          <div className="grid gap-3 sm:grid-cols-3">
            <Metric label="Root ancestors" value={roots.length} />
            <Metric label="Total members" value={members.length} />
            <Metric label="Max generation" value={Math.max(...members.map((member) => member.generationLevel), 0)} />
          </div>

          <div className="mt-6 space-y-4">
            {roots.map((root) => (
              <div key={root.id} className="rounded-2xl border border-stone-200 bg-[#fbf8f1] p-5">
                <LineageNode person={root} />
              </div>
            ))}
            {roots.length === 0 && <p className="rounded-xl border border-dashed border-stone-300 p-5 text-sm text-stone-600">No root ancestor is recorded.</p>}
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
}

function Metric({ label, value }: { label: string; value: number }) {
  return (
    <div className="rounded-xl border border-stone-200 bg-[#fbf8f1] p-4">
      <p className="text-xs font-semibold uppercase tracking-[0.18em] text-stone-500">{label}</p>
      <p className="mt-2 font-serif text-3xl font-semibold text-stone-950">{value}</p>
    </div>
  );
}

export default Lineage;
