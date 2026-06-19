import { Link } from "react-router-dom";
import Navbar from "../components/Navbar";
import { panghaits, totalMembers } from "../data/panghaits";

const stats = [
  ["Total Panghaits", panghaits.length, "bg-emerald-50 text-emerald-800"],
  ["Total Members", totalMembers, "bg-sky-50 text-sky-800"],
  ["Pending Members", 14, "bg-amber-50 text-amber-800"],
  ["Pending Tree Changes", 8, "bg-violet-50 text-violet-800"],
  ["Pending User Requests", 11, "bg-rose-50 text-rose-800"],
];

export default function Admin() { return <main className="min-h-screen bg-slate-50"><Navbar />
  <section className="mx-auto max-w-7xl px-5 py-10"><div className="flex flex-wrap items-end justify-between gap-4"><div><p className="text-xs font-black uppercase tracking-[.2em] text-emerald-700">Governance workspace</p><h1 className="mt-2 text-4xl font-black">Admin Dashboard</h1><p className="mt-2 text-slate-500">Review records and manage every Panghait.</p></div><Link to="/admin/panghaits" className="rounded-2xl bg-emerald-700 px-5 py-3 font-bold text-white">Explore all Panghaits</Link></div>
  <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">{stats.map(([label,value,color])=><article key={String(label)} className={`rounded-3xl p-5 ${color}`}><p className="text-3xl font-black">{value}</p><p className="mt-2 text-sm font-bold">{label}</p></article>)}</div>
  <div className="mt-8 grid gap-6 lg:grid-cols-[1fr_360px]"><section className="rounded-3xl border bg-white p-6"><div className="flex justify-between"><h2 className="text-xl font-black">Panghait overview</h2><Link to="/admin/panghaits" className="text-sm font-bold text-emerald-700">View directory →</Link></div><div className="mt-4 divide-y">{panghaits.map(p=><div key={p.slug} className="flex items-center justify-between gap-3 py-4"><div><p className="font-black">{p.name} Panghait</p><p className="text-sm text-slate-500">{p.members} members · {p.generations} generations</p></div><Link to={`/panghait/${p.slug}/tree`} className="rounded-xl border px-3 py-2 text-sm font-bold">Open tree</Link></div>)}</div></section>
  <aside className="rounded-3xl border bg-white p-6"><h2 className="text-xl font-black">Approval queue</h2>{[["Member records",14],["Tree corrections",8],["Account requests",11]].map(([l,n])=><div key={String(l)} className="mt-4 flex justify-between rounded-2xl bg-slate-50 p-4"><span className="font-bold">{l}</span><span className="rounded-full bg-amber-100 px-2.5 py-1 text-xs font-black text-amber-800">{n}</span></div>)}</aside></div></section></main> }
