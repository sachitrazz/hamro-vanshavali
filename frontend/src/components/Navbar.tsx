import { useState } from "react";
import { NavLink, useNavigate } from "react-router-dom";
import { Menu, X } from "lucide-react";
import { familyArchiveName, readStoredFamily } from "../lib/family";

function Navbar() {
  const [open, setOpen] = useState(false);
  const navigate = useNavigate();
  const family = readStoredFamily();

  const activeLinkClass = "text-stone-950 font-semibold";
  const baseLinkClass = "transition text-stone-700 hover:text-stone-950";

  return (
    <header className="sticky top-0 z-50 border-b border-stone-200 bg-white/95 backdrop-blur-xl">
      <div className="mx-auto flex max-w-7xl flex-col gap-3 px-4 py-3 sm:px-6 md:flex-row md:items-center md:justify-between lg:px-8">
        <div className="flex items-center justify-between gap-6">
          <NavLink to="/" onClick={() => setOpen(false)}>
            <p className="text-xs font-semibold uppercase tracking-[0.24em] text-[#6e7f47]">{family.familyName}</p>
            <h1 className="font-serif text-xl font-semibold tracking-tight text-stone-950">{familyArchiveName(family)}</h1>
          </NavLink>
          <button
            className="inline-flex items-center rounded-xl border border-stone-200 bg-white p-2 text-stone-700 transition hover:bg-stone-50 md:hidden"
            onClick={() => setOpen((value) => !value)}
            aria-label="Toggle navigation"
          >
            {open ? <X size={19} /> : <Menu size={19} />}
          </button>
        </div>

        <nav className={`${open ? "block" : "hidden"} md:block`}>
          <ul className="flex flex-col gap-3 text-sm font-medium md:flex-row md:items-center md:gap-7">
            {[
              ["Home", "/"],
              ["Members", "/members"],
              ["Family Tree", "/tree"],
              ["Lineage", "/lineage"],
            ].map(([label, to]) => (
              <li key={to}>
                <NavLink
                  to={to}
                  end={to === "/"}
                  onClick={() => setOpen(false)}
                  className={({ isActive }) => `${baseLinkClass} ${isActive ? activeLinkClass : ""}`}
                >
                  {label}
                </NavLink>
              </li>
            ))}
          </ul>
        </nav>

        <button
          type="button"
          onClick={() => {
            navigate("/admin");
            setOpen(false);
          }}
          className={`${open ? "inline-flex" : "hidden"} justify-center rounded-xl border border-stone-200 bg-[#fbf8f1] px-4 py-2 text-sm font-semibold text-stone-700 transition hover:bg-stone-100 md:inline-flex`}
        >
          Admin
        </button>
      </div>
    </header>
  );
}

export default Navbar;
