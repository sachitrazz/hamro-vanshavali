import { Handle, Position } from "reactflow";
import { useNavigate } from "react-router-dom";
import { resolvePhotoUrl } from "../lib/api";
import { useLang } from "../context/LanguageContext";
import { adToBs } from "../lib/nepali-date";

type FamilyNodeData = {
  id: number;
  fullName: string;
  nameNe?: string;
  profession?: string;
  professionNe?: string;
  generationLevel: number;
  photo?: string;
  isDeceased?: boolean;
  gender?: string;
  dob?: string;
};

function FamilyNode({ data }: { data: FamilyNodeData }) {
  const navigate = useNavigate();
  const { memberName, memberProfession } = useLang();
  const photo = resolvePhotoUrl(data.photo);
  const isFemale = data.gender === "Female";
  const accentColor = data.isDeceased ? "#78716c" : isFemale ? "#8b5e7e" : "#4B7A27";
  const dobYear = data.dob ? data.dob.slice(0, 4) : null;
  const dobBs = data.dob ? adToBs(data.dob) : null;

  const displayName = memberName({ fullName: data.fullName, nameNe: data.nameNe });
  const displayProfession = memberProfession({ profession: data.profession, professionNe: data.professionNe });

  return (
    <>
      <Handle type="target" position={Position.Top} style={{ opacity: 0, width: 0, height: 0 }} />

      <div
        onClick={() => navigate(`/member/${data.id}`)}
        className={`w-56 cursor-pointer overflow-hidden rounded-2xl border bg-white shadow-sm transition hover:-translate-y-0.5 hover:shadow-md ${data.isDeceased ? "border-stone-300 opacity-80" : "border-stone-200 hover:border-[#b9cda2]"}`}
      >
        <div className="h-1.5 w-full" style={{ background: accentColor }} />

        <div className="p-4 text-center">
          <div
            className="mx-auto mb-3 h-14 w-14 overflow-hidden rounded-full border-2 bg-[linear-gradient(135deg,#eaf4df,#f8efe1)]"
            style={{ borderColor: accentColor + "55" }}
          >
            {photo ? (
              <img src={photo} alt={displayName} className="h-full w-full object-cover" />
            ) : (
              <div className="flex h-full w-full items-center justify-center font-serif text-xl font-semibold" style={{ color: accentColor }}>
                {displayName.trim().charAt(0) || "?"}
              </div>
            )}
          </div>

          <h2 className="truncate font-serif text-base font-semibold text-stone-950">{displayName}</h2>

          <div className="mt-1.5 flex items-center justify-center gap-1.5 flex-wrap">
            <span className="rounded-full px-2.5 py-0.5 text-xs font-semibold text-white" style={{ backgroundColor: accentColor }}>
              Gen {data.generationLevel}
            </span>
            {dobYear && (
              <span className="rounded-full border border-stone-200 bg-[#fbf8f1] px-2.5 py-0.5 text-xs font-semibold text-stone-500">
                b. {dobBs ? `${dobBs.year} BS · ` : ""}{dobYear}
              </span>
            )}
            {data.isDeceased && (
              <span className="rounded-full border border-stone-300 bg-stone-100 px-2.5 py-0.5 text-xs font-semibold text-stone-500">
                †
              </span>
            )}
          </div>

          {displayProfession && displayProfession !== "Unknown" && (
            <p className="mt-1.5 truncate text-xs text-stone-500">{displayProfession}</p>
          )}
        </div>
      </div>

      <Handle type="source" position={Position.Bottom} style={{ opacity: 0, width: 0, height: 0 }} />
    </>
  );
}

export default FamilyNode;
