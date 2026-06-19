import { useEffect, useRef, useState } from "react";
import { NavLink, useLocation, useNavigate } from "react-router-dom";
import { ChevronDown, Menu, Moon, Network, ScrollText, Sun, X } from "lucide-react";
import { familyArchiveName } from "../lib/family";
import { useFamily } from "../context/FamilyContext";
import { resolvePhotoUrl } from "../lib/api";
import { useLang } from "../context/LanguageContext";
import { NAV_LABELS_NE } from "../lib/ne-translations";
import { transliterateName } from "../lib/transliterate";
import { useTheme } from "../context/ThemeContext";

const NAV_LINKS: [string, string][] = [
  ["Home", "/"],
  ["Members", "/members"],
  ["Branches", "/branches"],
  ["News", "/news"],
  ["About", "/about"],
];

// Grouped under the "Views" dropdown — different ways to visualize the lineage.
const VIEW_LINKS: { label: string; to: string; icon: typeof Network }[] = [
  { label: "Family Tree", to: "/tree", icon: Network },
  { label: "Lineage", to: "/lineage", icon: ScrollText },
];

function Navbar() {
  const [open, setOpen] = useState(false);
  const [viewsOpen, setViewsOpen] = useState(false);
  const viewsRef = useRef<HTMLLIElement>(null);
  const navigate = useNavigate();
  const location = useLocation();
  const { family } = useFamily();
  const { lang, toggle, t } = useLang();
  const { theme, toggle: toggleTheme } = useTheme();

  const onViewRoute = VIEW_LINKS.some((view) => view.to === location.pathname);

  // Close the Views dropdown when clicking outside of it.
  useEffect(() => {
    if (!viewsOpen) return;
    function handle(event: MouseEvent) {
      if (viewsRef.current && !viewsRef.current.contains(event.target as Node)) setViewsOpen(false);
    }
    document.addEventListener("mousedown", handle);
    return () => document.removeEventListener("mousedown", handle);
  }, [viewsOpen]);

  const famName = t(family.familyName, transliterateName(family.familyName));
  const archiveName = t(familyArchiveName(family), `${transliterateName(family.familyName)} अभिलेख`);

  const activeLinkClass = "text-stone-950 font-semibold";
  const baseLinkClass = "transition text-stone-700 hover:text-stone-950";

  return (
    <header className="sticky top-0 z-50 border-b border-stone-200 bg-white/95 backdrop-blur-xl">
      <div className="mx-auto flex max-w-7xl flex-col gap-3 px-4 py-3 sm:px-6 md:flex-row md:items-center md:justify-between lg:px-8">
        <div className="flex items-center justify-between gap-6">
          <NavLink to="/" onClick={() => setOpen(false)} className="flex items-center gap-3">
            {family.logoUrl && (
              <img src={resolvePhotoUrl(family.logoUrl)} alt={family.familyName} className="h-10 w-10 rounded-lg object-cover" />
            )}
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.24em] text-[#6e7f47]">{famName}</p>
              <h1 className="font-serif text-xl font-semibold tracking-tight text-stone-950">{archiveName}</h1>
            </div>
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
            {NAV_LINKS.map(([label, to]) => (
              <li key={to}>
                <NavLink
                  to={to}
                  end={to === "/"}
                  onClick={() => setOpen(false)}
                  className={({ isActive }) => `${baseLinkClass} ${isActive ? activeLinkClass : ""}`}
                >
                  {t(label, NAV_LABELS_NE[label] ?? label)}
                </NavLink>
              </li>
            ))}

            {/* Views dropdown — groups the Family Tree and Lineage views */}
            <li ref={viewsRef} className="relative">
              <button
                type="button"
                onClick={() => setViewsOpen((value) => !value)}
                aria-haspopup="menu"
                aria-expanded={viewsOpen}
                className={`inline-flex items-center gap-1 ${baseLinkClass} ${onViewRoute ? activeLinkClass : ""}`}
              >
                {t("Views", "दृश्यहरू")}
                <ChevronDown size={15} className={`transition ${viewsOpen ? "rotate-180" : ""}`} />
              </button>

              {viewsOpen && (
                <div
                  role="menu"
                  className="mt-2 flex flex-col gap-1 rounded-xl border border-stone-200 bg-white p-1.5 md:absolute md:right-0 md:z-50 md:mt-3 md:w-56 md:shadow-[0_18px_45px_-30px_rgba(28,25,23,0.6)]"
                >
                  {VIEW_LINKS.map(({ label, to, icon: Icon }) => (
                    <NavLink
                      key={to}
                      to={to}
                      end
                      onClick={() => {
                        setViewsOpen(false);
                        setOpen(false);
                      }}
                      className={({ isActive }) =>
                        `flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm transition ${
                          isActive ? "bg-[#edf6e7] font-semibold text-[#35571e]" : "text-stone-700 hover:bg-stone-50"
                        }`
                      }
                    >
                      <Icon size={16} />
                      {t(label, NAV_LABELS_NE[label] ?? label)}
                    </NavLink>
                  ))}
                </div>
              )}
            </li>
          </ul>
        </nav>

        <div className="flex items-center gap-2">
          {/* Theme toggle */}
          <button
            type="button"
            onClick={toggleTheme}
            title={theme === "dark" ? t("Switch to light theme", "उज्यालो थिममा बदल्नुहोस्") : t("Switch to dark theme", "अँध्यारो थिममा बदल्नुहोस्")}
            aria-label="Toggle theme"
            className="inline-flex items-center justify-center rounded-xl border border-stone-200 bg-[#fbf8f1] p-2 text-stone-600 transition hover:border-stone-300 hover:text-stone-900"
          >
            {theme === "dark" ? <Sun size={17} /> : <Moon size={17} />}
          </button>

          {/* Language toggle */}
          <button
            type="button"
            onClick={toggle}
            title={lang === "en" ? "Switch to Nepali" : "Switch to English"}
            className="inline-flex items-center gap-0 overflow-hidden rounded-xl border border-stone-200 bg-[#fbf8f1] text-xs font-semibold transition hover:border-stone-300"
          >
            <span className={`px-3 py-2 transition ${lang === "en" ? "bg-[#4B7A27] text-white" : "text-stone-500 hover:text-stone-700"}`}>
              EN
            </span>
            <span className={`px-3 py-2 transition ${lang === "ne" ? "bg-[#4B7A27] text-white" : "text-stone-500 hover:text-stone-700"}`}>
              नेपाली
            </span>
          </button>

          <button
            type="button"
            onClick={() => {
              navigate("/admin");
              setOpen(false);
            }}
            className={`${open ? "inline-flex" : "hidden"} justify-center rounded-xl border border-stone-200 bg-[#fbf8f1] px-4 py-2 text-sm font-semibold text-stone-700 transition hover:bg-stone-100 md:inline-flex`}
          >
            {t("Admin", "प्रशासन")}
          </button>
        </div>
      </div>
    </header>
  );
}

export default Navbar;
