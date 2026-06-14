import { Handle, Position } from "reactflow";
import { useNavigate } from "react-router-dom";
import { resolvePhotoUrl } from "../lib/api";

type FamilyNodeData = {
  id: number;
  fullName: string;
  profession?: string;
  generationLevel: number;
  photo?: string;
  isDeceased?: boolean;
};

function FamilyNode({ data }: { data: FamilyNodeData }) {
  const navigate = useNavigate();
  const photo = resolvePhotoUrl(data.photo);

  return (
    <>
      <Handle type="target" position={Position.Top} style={{ opacity: 0, width: 0, height: 0 }} />

      <div
        onClick={() => navigate(`/member/${data.id}`)}
        className="w-52 cursor-pointer rounded-2xl border border-stone-200 bg-white p-4 text-center shadow-sm transition hover:-translate-y-0.5 hover:border-[#b9cda2] hover:shadow-md"
      >
        {/* AVATAR */}
        <div className="mx-auto mb-3 h-14 w-14 overflow-hidden rounded-full border border-stone-200 bg-[linear-gradient(135deg,#eaf4df,#f8efe1)]">
          {photo ? (
            <img src={photo} alt={data.fullName} className="h-full w-full object-cover" />
          ) : (
            <div className="flex h-full w-full items-center justify-center font-serif text-xl font-semibold text-[#4B7A27]">
              {data.fullName.trim().charAt(0) || "?"}
            </div>
          )}
        </div>

        {/* NAME */}
        <h2 className="truncate font-serif text-base font-semibold text-stone-950">{data.fullName}</h2>

        {/* GENERATION */}
        <div className="mt-2 inline-block rounded-full bg-[#fbf8f1] px-2.5 py-0.5 text-xs font-semibold text-stone-600">
          Gen {data.generationLevel}
        </div>

        {/* PROFESSION */}
        {data.profession && data.profession !== "Unknown" && (
          <p className="mt-1 truncate text-xs text-stone-500">{data.profession}</p>
        )}
      </div>

      <Handle type="source" position={Position.Bottom} style={{ opacity: 0, width: 0, height: 0 }} />
    </>
  );
}

export default FamilyNode;
