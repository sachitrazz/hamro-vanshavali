import { ChevronRight, ChevronDown } from "lucide-react";
import { useState } from "react";
import { Link } from "react-router-dom";
import { useMembers } from "../context/MembersContext";
import { resolvePhotoUrl } from "../lib/api";
import type { Person } from "../types/person";
import { useLang } from "../context/LanguageContext";

type Props = { person: Person; level?: number };

function LineageNode({ person, level = 0 }: Props) {
  const { members } = useMembers();
  const { memberName, t } = useLang();
  const children = members.filter((member) => member.fatherId === person.id);
  const [expanded, setExpanded] = useState(level < 2);
  const displayName = memberName(person);

  return (
    <div>
      <div
        className="flex items-center gap-2 rounded-lg py-2 hover:bg-stone-100"
        style={{ paddingLeft: `${level * 24}px` }}
      >
        {children.length > 0 ? (
          <button onClick={() => setExpanded(!expanded)} className="w-5 text-stone-500">
            {expanded ? <ChevronDown size={16} /> : <ChevronRight size={16} />}
          </button>
        ) : (
          <span className="w-5 text-stone-400 text-center">•</span>
        )}

        <Link
          to={`/member/${person.id}`}
          className="flex items-center gap-2 font-medium text-stone-800 hover:text-stone-950"
        >
          <span className="h-7 w-7 shrink-0 overflow-hidden rounded-full border border-stone-200 bg-[linear-gradient(135deg,#eaf4df,#f8efe1)]">
            {resolvePhotoUrl(person.photo) ? (
              <img src={resolvePhotoUrl(person.photo)} alt={displayName} className="h-full w-full object-cover" />
            ) : (
              <span className="flex h-full w-full items-center justify-center font-serif text-xs font-semibold text-[#4B7A27]">
                {displayName.trim().charAt(0) || "?"}
              </span>
            )}
          </span>

          {displayName}

          <span className="ml-1 rounded-full bg-stone-100 px-2 py-0.5 text-xs text-stone-600">
            {t("Gen", "पुस्ता")} {person.generationLevel}
          </span>
        </Link>
      </div>

      {expanded && children.map((child) => (
        <LineageNode key={child.id} person={child} level={level + 1} />
      ))}
    </div>
  );
}

export default LineageNode;
