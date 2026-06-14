import { Link } from "react-router-dom";
import { familyArchiveName, readStoredFamily } from "../lib/family";

function Footer() {
  const family = readStoredFamily();

  return (
    <footer className="border-t border-stone-200 bg-[#fffdf8]">
      <div className="mx-auto grid max-w-7xl gap-8 px-4 py-8 sm:px-6 md:grid-cols-[1.4fr_1fr_1fr] lg:px-8">
        <div>
          <p className="font-serif text-2xl font-semibold text-stone-950">{familyArchiveName(family)}</p>
          <p className="mt-3 max-w-md text-sm leading-6 text-stone-600">
            पुर्ख्यौलीको पहिचान · वंशावलीको संरक्षण
          </p>
        </div>
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.22em] text-[#6e7f47]">Explore</p>
          <div className="mt-3 grid gap-2 text-sm text-stone-700">
            <Link to="/members" className="hover:text-stone-950">Members</Link>
            <Link to="/tree" className="hover:text-stone-950">Family Tree</Link>
            <Link to="/lineage" className="hover:text-stone-950">Lineage</Link>
          </div>
        </div>
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.22em] text-[#6e7f47]">Archive</p>
          <div className="mt-3 grid gap-2 text-sm text-stone-700">
            <Link to="/admin/login" className="hover:text-stone-950">Admin Login</Link>
            <Link to="/members" className="hover:text-stone-950">Search Records</Link>
          </div>
        </div>
      </div>
      <div className="border-t border-stone-200 px-4 py-4 text-center text-xs text-stone-500">
        © 2026 {familyArchiveName(family)}
      </div>
    </footer>
  );
}

export default Footer;
