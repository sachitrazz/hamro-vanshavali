import { useCallback, useMemo } from "react";
import ReactFlow, { Background, Controls, type Edge, type Node, type ReactFlowInstance } from "reactflow";
import dagre from "dagre";
import "reactflow/dist/style.css";
import FamilyNode from "./FamilyNode";
import type { Person } from "../types/person";

const nodeWidth = 230;
const nodeHeight = 110;
const nodeTypes = { familyNode: FamilyNode };

/**
 * Reusable ReactFlow + dagre canvas that renders any subset of members as a
 * top-down family tree. Edges are only drawn between members present in the
 * subset, so a branch renders as a focused mini-tree rooted at its founder.
 */
function layoutNodes(nodes: Node[], edges: Edge[]) {
  const graph = new dagre.graphlib.Graph();
  graph.setDefaultEdgeLabel(() => ({}));
  graph.setGraph({ rankdir: "TB", nodesep: 58, ranksep: 125 });
  nodes.forEach((node) => graph.setNode(node.id, { width: nodeWidth, height: nodeHeight }));
  edges.forEach((edge) => graph.setEdge(edge.source, edge.target));
  dagre.layout(graph);
  return nodes.map((node) => {
    const positioned = graph.node(node.id);
    return { ...node, position: { x: positioned.x - nodeWidth / 2, y: positioned.y - nodeHeight / 2 } };
  });
}

type Props = {
  members: Person[];
  selectedId?: number | null;
  onSelect?: (id: number) => void;
};

export default function FamilyTreeCanvas({ members, selectedId, onSelect }: Props) {
  const ids = useMemo(() => new Set(members.map((member) => member.id)), [members]);

  const edges = useMemo<Edge[]>(
    () =>
      members
        .filter((member) => member.fatherId != null && ids.has(member.fatherId))
        .map((member) => ({
          id: `e-${member.fatherId}-${member.id}`,
          source: String(member.fatherId),
          target: String(member.id),
          type: "smoothstep",
          animated: selectedId === member.id || selectedId === member.fatherId,
          style: {
            stroke: selectedId === member.id || selectedId === member.fatherId ? "#4B7A27" : "#a8b4a0",
            strokeWidth: selectedId === member.id || selectedId === member.fatherId ? 2.4 : 1.4,
          },
        })),
    [members, ids, selectedId]
  );

  const nodes = useMemo<Node[]>(
    () =>
      members.map((member) => ({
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
        style: selectedId === member.id ? { filter: "drop-shadow(0 18px 26px rgba(75, 122, 39, 0.28))" } : undefined,
      })),
    [members, selectedId]
  );

  const layoutedNodes = useMemo(() => layoutNodes(nodes, edges), [nodes, edges]);
  const onInit = useCallback((instance: ReactFlowInstance) => instance.fitView({ padding: 0.15 }), []);

  if (members.length === 0) {
    return <div className="flex h-full items-center justify-center p-8 text-center text-sm text-stone-500">No members to display.</div>;
  }

  return (
    <ReactFlow
      nodes={layoutedNodes}
      edges={edges}
      nodeTypes={nodeTypes}
      fitView
      fitViewOptions={{ padding: 0.15 }}
      onInit={onInit}
      onNodeClick={(_, node) => onSelect?.(Number(node.id))}
      nodesDraggable={false}
      nodesConnectable={false}
      panOnScroll
      zoomOnScroll
      attributionPosition="bottom-left"
    >
      <Controls showInteractive={false} />
      <Background color="#c8d3c0" gap={28} />
    </ReactFlow>
  );
}
