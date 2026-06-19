import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import Navbar from "../components/Navbar";
import { panghaits } from "../data/panghaits";

export default function PanghaitDirectory() {
  const [query, setQuery] = useState("");
  const [province, setProvince] = useState("All");
  const visible = useMemo(() => panghaits.filter((p) =>
    (province === "All" || p.province === province) &&
    `${p.name} ${p.founder} ${p.origin}`.toLowerCase().includes(query.toLowerCase())), [query, province]);
  return <main className="min-h-screen bg-slate-50"><Navbar />
    <section className="bg-emerald-950 px-5 py-16 text-white"><div className="mx-auto max-w-7xl">
      <p className="text-xs font-black uppercase tracking-[.25em] text-emerald-300">Our lineages</p>
      <h1 className="mt-3 text-4xl font-black sm:text-5xl">Panghait Directory</h1>
      <p className="mt-4 max-w-2xl text-emerald-100">Discover the distinct clans that make up Hamro Vansavali. Each Panghait owns and protects its own family tree.</p>
    </div></section>
    <section className="mx-auto max-w-7xl px-5 py-10">
      <div className="grid gap-3 rounded-3xl border bg-white p-4 shadow-sm sm:grid-cols-[1fr_240px]">
        <input aria-label="Search Panghaits" value={query} onChange={e=>setQuery(e.target.value)} placeholder="Search Panghait, founder, or district…" className="rounded-2xl border border-slate-200 px-5 py-3 outline-none focus:border-emerald-600" />
        <select value={province} onChange={e=>setProvince(e.target.value)} className="rounded-2xl border border-slate-200 px-4 py-3"><option>All</option>{[...new Set(panghaits.map(p=>p.province))].map(p=><option key={p}>{p}</option>)}</select>
      </div>
      <p className="mt-6 text-sm font-bold text-slate-500">{visible.length} Panghaits found</p>
      <div className="mt-4 grid gap-5 md:grid-cols-2">{visible.map(p=><article key={p.slug} className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm transition hover:-translate-y-1 hover:shadow-xl">
        <div className="flex items-start justify-between"><div><p className="text-xs font-black uppercase tracking-widest text-emerald-700">{p.origin}, {p.province}</p><h2 className="mt-2 text-2xl font-black">{p.name} Panghait</h2><p className="mt-1 text-sm text-slate-500">Founded by {p.founder}</p></div><span className="rounded-2xl bg-emerald-50 px-3 py-2 text-sm font-black text-emerald-700">{p.generations} gen.</span></div>
        <p className="mt-5 text-sm leading-6 text-slate-600">{p.description}</p><div className="mt-6 flex items-center justify-between border-t pt-5"><span className="font-black">{p.members.toLocaleString()} <span className="font-medium text-slate-500">members</span></span><Link to={`/panghait/${p.slug}`} className="rounded-xl bg-emerald-700 px-4 py-2 text-sm font-bold text-white">View profile →</Link></div>
      </article>)}</div>
    </section>
  </main>
}
