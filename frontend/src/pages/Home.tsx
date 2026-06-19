import { Link } from "react-router-dom";

function Home() {
  return (
    <main className="min-h-screen bg-[radial-gradient(circle_at_18%_14%,#dcfce7,transparent_30%),linear-gradient(135deg,#f8fafc_0%,#eef7f1_52%,#ffffff_100%)] text-slate-950">
      <header className="mx-auto flex w-full max-w-7xl items-center justify-between px-5 py-5 sm:px-8">
        <Link to="/" className="flex items-center gap-3">
          <span className="flex size-12 overflow-hidden rounded-2xl border border-emerald-100 bg-white shadow-sm">
            <img
              src="/logo_tree.png"
              alt="Hamro Vansavali tree logo"
              className="h-full w-full object-cover"
            />
          </span>
          <span>
            <span className="block text-lg font-black">Hamro Vansavali</span>
            <span className="block text-xs font-semibold uppercase tracking-[0.18em] text-emerald-700">
              Family Heritage
            </span>
          </span>
        </Link>

        <nav className="hidden items-center gap-6 text-sm font-bold text-slate-600 sm:flex">
          <Link to="/panghaits" className="transition hover:text-emerald-700">
            Panghait Directory
          </Link>
          <Link to="/members" className="transition hover:text-emerald-700">
            Members
          </Link>
          <Link to="/login" className="transition hover:text-emerald-700">
            Login
          </Link>
          <Link
            to="/register"
            className="rounded-full bg-emerald-700 px-5 py-2.5 text-white shadow-lg shadow-emerald-700/20 transition hover:bg-emerald-800"
          >
            Add Record
          </Link>
        </nav>
      </header>

      <section className="mx-auto grid min-h-[calc(100vh-88px)] w-full max-w-7xl items-center gap-10 px-5 pb-10 pt-4 sm:px-8 lg:grid-cols-[minmax(0,1fr)_470px]">
        <div className="max-w-3xl">
          <p className="text-sm font-bold uppercase tracking-[0.24em] text-emerald-700">
            Digital Family Heredity Record System
          </p>
          <h1 className="mt-5 text-5xl font-black leading-[1.02] tracking-normal text-slate-950 sm:text-6xl lg:text-7xl">
            Preserving Our Roots, Connecting Generations
          </h1>
          <p className="mt-6 max-w-2xl text-lg leading-8 text-slate-600">
            Explore your family history, document your ancestry, and build a
            living legacy for generations to come with Hamro Vansavali.
          </p>

          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <Link
              to="/register"
              className="inline-flex items-center justify-center rounded-2xl bg-emerald-700 px-6 py-3 text-sm font-black text-white shadow-xl shadow-emerald-700/20 transition hover:-translate-y-0.5 hover:bg-emerald-800"
            >
              Start Family Record
            </Link>
            <Link
              to="/panghaits"
              className="inline-flex items-center justify-center rounded-2xl border border-emerald-200 bg-white px-6 py-3 text-sm font-black text-emerald-800 shadow-sm transition hover:-translate-y-0.5 hover:border-emerald-500 hover:bg-emerald-50"
            >
              Explore Panghaits
            </Link>
          </div>

          <div className="mt-10 grid gap-4 sm:grid-cols-3">
            {[
              ["Panghaits", "Each lineage owns its members, history, and tree."],
              ["Records", "Keep achievements and documents structured."],
              ["Legacy", "Safeguard culture and memories for the future."],
            ].map(([title, text]) => (
              <article
                key={title}
                className="rounded-3xl border border-emerald-100 bg-white/85 p-5 shadow-xl shadow-emerald-950/5 backdrop-blur"
              >
                <h2 className="text-sm font-black text-slate-950">{title}</h2>
                <p className="mt-2 text-sm leading-6 text-slate-500">{text}</p>
              </article>
            ))}
          </div>
        </div>

        <aside className="rounded-[2rem] border border-emerald-100 bg-white p-5 shadow-2xl shadow-emerald-950/10">
          <div className="overflow-hidden rounded-[1.5rem] bg-emerald-50">
            <img
              src="/logo_tree.png"
              alt="Hamro Vansavali heritage tree"
              className="aspect-square w-full object-cover"
            />
          </div>
          <div className="mt-5 rounded-3xl bg-slate-50 p-5">
            <p className="text-sm font-bold uppercase tracking-[0.18em] text-emerald-700">
              Nepali Heritage Focus
            </p>
            <p className="mt-3 text-sm leading-7 text-slate-600">
              Hamro Vansavali provides a centralized system where families can
              maintain genealogical records, trace relationships, and pass their
              legacy on securely and meaningfully.
            </p>
          </div>
        </aside>
      </section>
    </main>
  );
}

export default Home;
