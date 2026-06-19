import { Link, useParams } from "react-router-dom";
import Navbar from "../components/Navbar";
import { panghaits } from "../data/panghaits";

export default function PanghaitProfile() {
  const { slug } = useParams(); const p = panghaits.find(item=>item.slug===slug);
  if (!p) return <><Navbar/><div className="p-12 text-center"><h1 className="text-3xl font-black">Panghait not found</h1><Link className="text-emerald-700" to="/panghaits">Return to directory</Link></div></>;
  return <main className="min-h-screen bg-slate-50"><Navbar/><section className="bg-emerald-950 px-5 py-14 text-white"><div className="mx-auto max-w-6xl"><Link to="/panghaits" className="text-sm font-bold text-emerald-300">← All Panghaits</Link><h1 className="mt-5 text-5xl font-black">{p.name} Panghait</h1><p className="mt-4 max-w-2xl text-emerald-100">{p.description}</p></div></section>
  <section className="mx-auto max-w-6xl px-5 py-10"><div className="grid gap-4 sm:grid-cols-3">{[[p.members,"Members"],[p.generations,"Generations"],[p.established,"Established"]].map(([v,l])=><div key={l} className="rounded-3xl border bg-white p-6"><strong className="text-3xl text-emerald-800">{v}</strong><p className="mt-1 text-sm text-slate-500">{l}</p></div>)}</div>
  <div className="mt-8 grid gap-6 lg:grid-cols-[1fr_320px]"><article className="rounded-3xl border bg-white p-8"><h2 className="text-2xl font-black">History & origin</h2><p className="mt-4 leading-7 text-slate-600">The lineage begins with {p.founder} in {p.origin}, {p.province}. This shared space preserves verified relationships, milestones, oral histories, and records for future generations.</p></article><aside className="rounded-3xl bg-emerald-700 p-7 text-white"><h2 className="text-xl font-black">Explore this Panghait</h2><div className="mt-5 grid gap-3"><Link to={`/panghait/${p.slug}/tree`} className="rounded-xl bg-white px-4 py-3 text-center font-bold text-emerald-800">View family tree</Link><Link to={`/panghait/${p.slug}/members`} className="rounded-xl border border-emerald-400 px-4 py-3 text-center font-bold">Browse members</Link></div></aside></div></section></main>
}
