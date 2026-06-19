import { useCallback, useMemo, useState } from "react";
import ReactFlow, { Background, Controls, MiniMap, type Edge, type Node, type ReactFlowInstance } from "reactflow";
import dagre from "dagre";
import { Link } from "react-router-dom";
import { GitBranch, RotateCcw, Search } from "lucide-react";
import Footer from "../components/Footer";
import FamilyNode from "../components/FamilyNode";
import "reactflow/dist/style.css";
import Navbar from "../components/Navbar";
import ViewSwitcher from "../components/ViewSwitcher";
import { useMembers } from "../context/MembersContext";
import { resolvePhotoUrl } from "../lib/api";
import { buildFamilyIndex, getDescendantCount, getFounderRelationship } from "../lib/relationships";
import { useLang } from "../context/LanguageContext";

const dagreGraph = new dagre.graphlib.Graph();
dagreGraph.setDefaultEdgeLabel(() => ({}));

const nodeWidth = 230;
const nodeHeight = 110;
const fieldClass =
  "w-full rounded-xl border border-stone-300 bg-white/95 px-4 py-3 text-sm text-stone-950 outline-none transition focus:border-[#4B7A27] focus:ring-2 focus:ring-[#dcebcf]";

function getLayoutedElements(nodes: Node[], edges: Edge[]) {
  dagreGraph.setGraph({ rankdir: "TB", nodesep: 58, ranksep: 125 });

  nodes.forEach((node) => {
    dagreGraph.setNode(node.id, { width: nodeWidth, height: nodeHeight });
  });

  edges.forEach((edge) => {
    dagreGraph.setEdge(edge.source, edge.target);
  });

  dagre.layout(dagreGraph);

  return nodes.map((node) => {
    const nodeWithPosition = dagreGraph.node(node.id);
    return {
      ...node,
      position: {
        x: nodeWithPosition.x - nodeWidth / 2,
        y: nodeWithPosition.y - nodeHeight / 2,
      },
    };
  });
}

const nodeTypes = { familyNode: FamilyNode };

function Tree() {
  const { members } = useMembers();
  const { t, memberName, memberProfession, district } = useLang();
  const [searchTerm, setSearchTerm] = useState("");
  const [generationFilter, setGenerationFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [branchOnly, setBranchOnly] = useState(false);
  const [selectedMemberId, setSelectedMemberId] = useState<number | null>(null);

  const generations = useMemo(
    () => [...new Set(members.map((member) => member.generationLevel))].sort((a, b) => a - b),
    [members]
  );

  const childCounts = useMemo(() => {
    const counts = new Map<number, number>();
    members.forEach((member) => {
      if (member.fatherId != null) counts.set(member.fatherId, (counts.get(member.fatherId) ?? 0) + 1);
    });
    return counts;
  }, [members]);

  const filteredMembers = useMemo(() => {
    const query = searchTerm.trim().toLowerCase();
    return members.filter((member) => {
      const father = members.find((candidate) => candidate.id === member.fatherId);
      const haystack = [
        member.fullName,
        father?.fullName,
        member.profession,
        member.address?.district,
        member.address?.municipality,
        member.gender,
        member.isDeceased ? "deceased" : "alive",
        `generation ${member.generationLevel}`,
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();

      if (query && !haystack.includes(query)) return false;
      if (generationFilter && member.generationLevel !== Number(generationFilter)) return false;
      if (statusFilter === "Alive" && member.isDeceased) return false;
      if (statusFilter === "Deceased" && !member.isDeceased) return false;
      if (branchOnly && !childCounts.has(member.id) && member.fatherId != null) return false;
      return true;
    });
  }, [branchOnly, childCounts, generationFilter, members, searchTerm, statusFilter]);

  const visibleIds = useMemo(() => new Set(filteredMembers.map((member) => member.id)), [filteredMembers]);

  const edges = useMemo(
    () =>
      members
        .filter((member) => member.fatherId != null && visibleIds.has(member.id) && visibleIds.has(member.fatherId))
        .map((member) => ({
          id: `e-${member.fatherId}-${member.id}`,
          source: String(member.fatherId),
          target: String(member.id),
          animated: selectedMemberId === member.id || selectedMemberId === member.fatherId,
          type: "smoothstep",
          style: {
            stroke: selectedMemberId === member.id || selectedMemberId === member.fatherId ? "#4B7A27" : "#a8b4a0",
            strokeWidth: selectedMemberId === member.id || selectedMemberId === member.fatherId ? 2.4 : 1.4,
          },
        })),
    [members, selectedMemberId, visibleIds]
  );

  const nodes = useMemo(
    () =>
      filteredMembers.map((member) => {
        const selected = selectedMemberId === member.id;
        return {
          id: String(member.id),
          type: "familyNode",
          data: {
            id: member.id,
            fullName: member.fullName,
            nameNe: member.nameNe,
            profession: member.profession || "Unknown",
            professionNe: member.professionNe,
            generationLevel: member.generationLevel,
            photo: member.photo,
            isDeceased: member.isDeceased,
            gender: member.gender,
            dob: member.dob,
          },
          position: { x: 0, y: 0 },
          style: selected
            ? {
                filter: "drop-shadow(0 18px 26px rgba(75, 122, 39, 0.28))",
              }
            : undefined,
        };
      }),
    [filteredMembers, selectedMemberId]
  );

  const layoutedNodes = useMemo(() => getLayoutedElements(nodes, edges), [nodes, edges]);

  // Reuse the relationship engine for the selected-record panel.
  const familyIndex = useMemo(() => buildFamilyIndex(members), [members]);
  const selectedMember = selectedMemberId ? members.find((member) => member.id === selectedMemberId) : null;
  const selectedInsights = useMemo(() => {
    if (!selectedMember) return null;
    return {
      founderLabel:
        selectedMember.fatherId == null ? "Founder" : getFounderRelationship(familyIndex, selectedMember).label,
      descendants: getDescendantCount(familyIndex, selectedMember),
    };
  }, [familyIndex, selectedMember]);

  const onInit = useCallback((instance: ReactFlowInstance) => {
    instance.fitView({ padding: 0.12 });
  }, []);

  function resetFilters() {
    setSearchTerm("");
    setGenerationFilter("");
    setStatusFilter("");
    setBranchOnly(false);
    setSelectedMemberId(null);
  }

  return (
    <div className="min-h-screen bg-[#f7f4ef] text-stone-950">
      <Navbar />
      <main className="px-4 pb-8 pt-5 sm:px-6 lg:px-8">
        <section className="overflow-hidden rounded-2xl border border-stone-200 bg-white">
          <div className="bg-[linear-gradient(135deg,#fffaf0_0%,#edf6e7_48%,#e8f0fb_100%)] px-5 py-5 sm:px-7">
            <div className="flex flex-col gap-4 xl:flex-row xl:items-end xl:justify-between">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.24em] text-[#6e7f47]">{t("Family Tree", "वंश वृक्ष")}</p>
                <h1 className="mt-2 font-serif text-4xl font-semibold text-stone-950 sm:text-5xl">{t("Tree Explorer", "वृक्ष अन्वेषक")}</h1>
                <div className="mt-4">
                  <ViewSwitcher />
                </div>
              </div>
              <div className="grid grid-cols-3 gap-2 text-center sm:min-w-[390px]">
                <Metric label={t("Visible", "दृश्यमान")} value={filteredMembers.length} />
                <Metric label={t("Links", "जडानहरू")} value={edges.length} />
                <Metric label={t("Max Gen", "अधिकतम पुस्ता")} value={Math.max(...members.map((member) => member.generationLevel), 0)} />
              </div>
            </div>
          </div>

          <div className="grid gap-3 border-t border-stone-200 p-4 lg:grid-cols-[1fr_160px_150px_auto_auto]">
            <label className="relative block">
              <Search className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-stone-400" size={18} />
              <input
                value={searchTerm}
                onChange={(event) => setSearchTerm(event.target.value)}
                placeholder={t("Search person, father, place, profession...", "नाम, पिता, ठाउँ, पेशा खोज्नुहोस्...")}
                className={`${fieldClass} pl-11`}
              />
            </label>
            <select value={generationFilter} onChange={(event) => setGenerationFilter(event.target.value)} className={fieldClass}>
              <option value="">{t("All generations", "सबै पुस्ता")}</option>
              {generations.map((generation) => (
                <option key={generation} value={generation}>
                  {t("Gen", "पुस्ता")} {generation}
                </option>
              ))}
            </select>
            <select value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)} className={fieldClass}>
              <option value="">{t("Any status", "सबै अवस्था")}</option>
              <option value="Alive">{t("Alive", "जीवित")}</option>
              <option value="Deceased">{t("Deceased", "दिवंगत")}</option>
            </select>
            <button
              type="button"
              onClick={() => setBranchOnly((value) => !value)}
              className={`inline-flex items-center justify-center gap-2 rounded-xl border px-4 py-3 text-sm font-semibold transition ${
                branchOnly ? "border-[#b9cda2] bg-[#edf6e7] text-[#35571e]" : "border-stone-300 bg-white text-stone-800 hover:bg-stone-50"
              }`}
            >
              <GitBranch size={17} />
              {t("Branches", "शाखाहरू")}
            </button>
            <button
              type="button"
              onClick={resetFilters}
              className="inline-flex items-center justify-center gap-2 rounded-xl border border-stone-300 bg-white px-4 py-3 text-sm font-semibold text-stone-800 transition hover:bg-stone-50"
            >
              <RotateCcw size={17} />
              {t("Reset", "रिसेट")}
            </button>
          </div>
        </section>

        <section className="mt-4 grid gap-4 xl:grid-cols-[1fr_320px]">
          <div className="h-[72vh] min-h-[560px] overflow-hidden rounded-2xl border border-stone-200 bg-[linear-gradient(135deg,#eef3ea,#f7f4ef_50%,#edf2f8)]">
            {layoutedNodes.length > 0 ? (
              <ReactFlow
                nodes={layoutedNodes}
                edges={edges}
                nodeTypes={nodeTypes}
                fitView
                fitViewOptions={{ padding: 0.12 }}
                onInit={onInit}
                onNodeClick={(_, node) => setSelectedMemberId(Number(node.id))}
                nodesDraggable={false}
                nodesConnectable={false}
                panOnScroll
                zoomOnScroll
                attributionPosition="bottom-left"
              >
                <MiniMap nodeColor={(node) => (Number(node.id) === selectedMemberId ? "#4B7A27" : "#a8b4a0")} nodeStrokeWidth={2} zoomable={false} pannable={false} />
                <Controls showInteractive={false} />
                <Background color="#c8d3c0" gap={28} />
              </ReactFlow>
            ) : (
              <div className="flex h-full items-center justify-center p-8 text-center">
                <div>
                  <p className="font-serif text-2xl font-semibold">{t("No tree nodes match", "कुनै नोड मेल खाएन")}</p>
                  <p className="mt-2 text-sm text-stone-600">{t("Reset the filters or search a broader family detail.", "फिल्टर रिसेट गर्नुहोस् वा फराकिलो खोजी गर्नुहोस्।")}</p>
                </div>
              </div>
            )}
          </div>

          <aside className="rounded-2xl border border-stone-200 bg-white p-5">
            <p className="text-xs font-semibold uppercase tracking-[0.24em] text-[#6e7f47]">{t("Selected record", "चयनित अभिलेख")}</p>
            {selectedMember ? (
              <div className="mt-4">
                <div className="flex items-center gap-3">
                  <div className="h-16 w-16 overflow-hidden rounded-xl border border-stone-200 bg-[linear-gradient(135deg,#eaf4df,#f8efe1)]">
                    {selectedMember.photo ? (
                      <img src={resolvePhotoUrl(selectedMember.photo)} alt={memberName(selectedMember)} className="h-full w-full object-cover" />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center font-serif text-2xl font-semibold text-[#4B7A27]">
                        {memberName(selectedMember).charAt(0)}
                      </div>
                    )}
                  </div>
                  <div className="min-w-0">
                    <p className="truncate font-serif text-2xl font-semibold">{memberName(selectedMember)}</p>
                    <p className="text-sm text-stone-500">{t("Generation", "पुस्ता")} {selectedMember.generationLevel}</p>
                  </div>
                </div>
                <div className="mt-5 space-y-3 text-sm text-stone-700">
                  <Info label={t("Lineage position", "वंश स्थान")} value={selectedInsights?.founderLabel ?? "—"} />
                  <Info label={t("Profession", "पेशा")} value={memberProfession(selectedMember) || t("Not recorded", "उल्लेख छैन")} />
                  <Info label={t("Status", "अवस्था")} value={selectedMember.isDeceased ? t("Deceased", "दिवंगत") : t("Alive", "जीवित")} />
                  <Info label={t("District", "जिल्ला")} value={district(selectedMember.address?.district) || t("Not recorded", "उल्लेख छैन")} />
                  <Info label={t("Children", "सन्तान")} value={String(childCounts.get(selectedMember.id) ?? 0)} />
                  <Info label={t("Descendants", "सन्तति")} value={String(selectedInsights?.descendants ?? 0)} />
                </div>
                <Link
                  to={`/member/${selectedMember.id}`}
                  className="mt-5 inline-flex w-full justify-center rounded-xl bg-[#4B7A27] px-4 py-3 text-sm font-semibold text-white transition hover:bg-[#3d651f]"
                >
                  {t("Open Profile", "प्रोफाइल खोल्नुहोस्")}
                </Link>
              </div>
            ) : (
              <p className="mt-4 text-sm leading-6 text-stone-600">{t("Click any node to inspect the member and open their profile. Filters above can narrow the tree before selection.", "कुनै नोडमा क्लिक गरेर सदस्यको विवरण हेर्नुहोस् र प्रोफाइल खोल्नुहोस्। माथिका फिल्टरले वृक्ष साँघुरो पार्न मद्दत गर्छन्।")}</p>
            )}
          </aside>
        </section>
      </main>
      <Footer />
    </div>
  );
}

function Metric({ label, value }: { label: string; value: number }) {
  return (
    <div className="rounded-xl border border-white/70 bg-white/70 px-3 py-3">
      <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-stone-500">{label}</p>
      <p className="mt-1 font-serif text-2xl font-semibold text-stone-950">{value}</p>
    </div>
  );
}

function Info({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl border border-stone-200 bg-[#fbf8f1] p-3">
      <p className="text-xs font-semibold uppercase tracking-[0.16em] text-stone-500">{label}</p>
      <p className="mt-1 font-medium text-stone-950">{value}</p>
    </div>
  );
}

export default Tree;
