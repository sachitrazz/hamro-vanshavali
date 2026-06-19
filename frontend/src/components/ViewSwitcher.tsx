import { NavLink } from "react-router-dom";
import { Network, ScrollText } from "lucide-react";
import { useLang } from "../context/LanguageContext";

/**
 * Segmented control for switching between the two genealogy views
 * (Family Tree and Lineage). Rendered in the header of each view so the
 * user can flip between them in context, mirroring the navbar "Views" menu.
 */
const VIEWS = [
  { to: "/tree", icon: Network, en: "Family Tree", ne: "वंश वृक्ष" },
  { to: "/lineage", icon: ScrollText, en: "Lineage", ne: "वंश परम्परा" },
];

export default function ViewSwitcher() {
  const { t } = useLang();
  return (
    <div className="inline-flex items-center gap-1 rounded-xl border border-stone-200 bg-[#fbf8f1] p-1">
      {VIEWS.map(({ to, icon: Icon, en, ne }) => (
        <NavLink
          key={to}
          to={to}
          end
          className={({ isActive }) =>
            `inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
              isActive ? "bg-[#4B7A27] text-white shadow-sm" : "text-stone-600 hover:text-stone-900"
            }`
          }
        >
          <Icon size={14} />
          {t(en, ne)}
        </NavLink>
      ))}
    </div>
  );
}
