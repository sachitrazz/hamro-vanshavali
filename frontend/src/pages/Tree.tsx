import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent,
  type PointerEvent,
  type ReactNode,
  type WheelEvent,
} from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";

import Navbar from "../components/Navbar";
import { branchPalette } from "../data/People";
import { useMembers } from "../context/useMembers";
import type { Person } from "../types/person";

type ViewMode = "full" | "paternal" | "maternal" | "bloodline";
type SortMode =
  | "birthOrder"
  | "nameAsc"
  | "nameDesc"
  | "ageOldest"
  | "ageYoungest"
  | "generationAsc"
  | "generationDesc"
  | "childrenCount"
  | "recentlyAdded";

type Filters = {
  rootId: string;
  sortBy: SortMode;
  depth: string;
  startGeneration: string;
  endGeneration: string;
  branch: string;
  province: string;
  district: string;
  gender: string;
  living: string;
  marital: string;
  education: string;
  profession: string;
};

type NodePosition = {
  person: Person;
  x: number;
  y: number;
};

type TreeEdge = {
  id: string;
  sourceId: string;
  targetId: string;
  color: string;
};

type FocusTarget = {
  id: string;
  scale: number;
};

type TreeOffset = {
  x: number;
  y: number;
};

type TreeStateSnapshot = {
  selectedId: string | null;
  expandedIds: string[];
  filters: Filters;
  viewMode: ViewMode;
  showControlsPanel: boolean;
  showDetailsPanel: boolean;
  scale: number;
  offset: TreeOffset;
};

const NODE_WIDTH = 194;
const NODE_HEIGHT = 74;
const HORIZONTAL_GAP = 68;
const BRANCH_GAP = 118;
const VERTICAL_GAP = 196;
const CANVAS_PADDING = 132;
const MIN_SCALE = 0.25;
const MAX_SCALE = 4;
const DEFAULT_SCALE = 1;
const DEFAULT_OFFSET: TreeOffset = { x: 40, y: 42 };

const defaultFilters: Filters = {
  rootId: "All",
  sortBy: "birthOrder",
  depth: "All",
  startGeneration: "All",
  endGeneration: "All",
  branch: "All",
  province: "All",
  district: "All",
  gender: "All",
  living: "All",
  marital: "All",
  education: "All",
  profession: "All",
};

let treeStateSnapshot: TreeStateSnapshot | null = null;

function clampScale(value: number) {
  return Math.min(MAX_SCALE, Math.max(MIN_SCALE, value));
}

function uniqueValues(members: Person[], getter: (person: Person) => string) {
  return [...new Set(members.map(getter).filter(Boolean))].sort();
}

function formatDate(value: string) {
  if (!value || value === "Unknown") {
    return "Unknown";
  }

  return new Intl.DateTimeFormat("en", {
    year: "numeric",
    month: "short",
    day: "numeric",
  }).format(new Date(value));
}

function branchColor(branch: string) {
  return branchPalette[branch] ?? "#0f766e";
}

function getAgeSortValue(person: Person) {
  return Number(person.dob.slice(0, 4)) || 9999;
}

function getIdSortValue(person: Person) {
  return Number(person.id.replace(/\D/g, "")) || 0;
}

function comparePeople(first: Person, second: Person, sortBy: SortMode) {
  switch (sortBy) {
    case "nameAsc":
      return first.fullName.localeCompare(second.fullName);
    case "nameDesc":
      return second.fullName.localeCompare(first.fullName);
    case "ageOldest":
      return getAgeSortValue(first) - getAgeSortValue(second);
    case "ageYoungest":
      return getAgeSortValue(second) - getAgeSortValue(first);
    case "generationAsc":
      return first.generation - second.generation || getIdSortValue(first) - getIdSortValue(second);
    case "generationDesc":
      return second.generation - first.generation || getIdSortValue(first) - getIdSortValue(second);
    case "childrenCount":
      return second.childrenCount - first.childrenCount || getIdSortValue(first) - getIdSortValue(second);
    case "recentlyAdded":
      return getIdSortValue(second) - getIdSortValue(first);
    case "birthOrder":
    default:
      return getAgeSortValue(first) - getAgeSortValue(second) || getIdSortValue(first) - getIdSortValue(second);
  }
}

function Tree() {
  const { members } = useMembers();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const viewportRef = useRef<HTMLDivElement | null>(null);
  const miniMapRef = useRef<HTMLSpanElement | null>(null);
  const hasInitializedTree = useRef(false);
  const focusedQueryPersonId = useRef<string | null>(null);
  const dragRef = useRef({ active: false, x: 0, y: 0 });
  const miniMapDragRef = useRef(false);
  const lastKeyboardMoveRef = useRef(0);

  const [restoredTreeState] = useState<TreeStateSnapshot | null>(() => treeStateSnapshot);
  const [query, setQuery] = useState("");
  const [selectedId, setSelectedId] = useState<string | null>(
    () => restoredTreeState?.selectedId ?? null,
  );
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [pulseId, setPulseId] = useState<string | null>(null);
  const [expandedIds, setExpandedIds] = useState<Set<string>>(
    () => new Set(restoredTreeState?.expandedIds ?? []),
  );
  const [filters, setFilters] = useState<Filters>(
    () => ({ ...(restoredTreeState?.filters ?? defaultFilters) }),
  );
  const [viewMode, setViewMode] = useState<ViewMode>(
    () => restoredTreeState?.viewMode ?? "full",
  );
  const [showMiniMap, setShowMiniMap] = useState(true);
  const [showControlsPanel, setShowControlsPanel] = useState(
    () => restoredTreeState?.showControlsPanel ?? true,
  );
  const [showDetailsPanel, setShowDetailsPanel] = useState(
    () => restoredTreeState?.showDetailsPanel ?? true,
  );
  const [scale, setScale] = useState(
    () => clampScale(restoredTreeState?.scale ?? DEFAULT_SCALE),
  );
  const [offset, setOffset] = useState<TreeOffset>(
    () => ({ ...(restoredTreeState?.offset ?? DEFAULT_OFFSET) }),
  );
  const [viewportSize, setViewportSize] = useState({ width: 0, height: 0 });
  const [focusTarget, setFocusTarget] = useState<FocusTarget | null>(null);

  const memberById = useMemo(
    () => new Map(members.map((person) => [person.id, person])),
    [members],
  );

  const lineageMembers = useMemo(
    () => members.filter((person) => person.treeRole === "lineage"),
    [members],
  );

  const childrenByParent = useMemo(() => {
    const map = new Map<string, Person[]>();

    lineageMembers.forEach((person) => {
      [person.fatherId, person.motherId].forEach((parentId) => {
        if (!parentId) {
          return;
        }

        const children = map.get(parentId) ?? [];
        if (!children.some((child) => child.id === person.id)) {
          children.push(person);
        }
        map.set(parentId, children);
      });
    });

    map.forEach((children) => {
      children.sort((first, second) => comparePeople(first, second, filters.sortBy));
    });

    return map;
  }, [filters.sortBy, lineageMembers]);

  const roots = useMemo(
    () =>
      lineageMembers
        .filter((person) => person.generation === 1)
        .sort((first, second) => first.fullName.localeCompare(second.fullName)),
    [lineageMembers],
  );

  const selectedPerson = selectedId ? memberById.get(selectedId) ?? null : null;
  const hoveredPerson = hoveredId ? memberById.get(hoveredId) ?? null : null;

  const branchOptions = useMemo(
    () => uniqueValues(lineageMembers, (person) => person.branch),
    [lineageMembers],
  );
  const provinceOptions = useMemo(
    () => uniqueValues(lineageMembers, (person) => person.province),
    [lineageMembers],
  );
  const districtOptions = useMemo(
    () => uniqueValues(lineageMembers, (person) => person.district),
    [lineageMembers],
  );
  const educationOptions = useMemo(
    () => uniqueValues(lineageMembers, (person) => person.education),
    [lineageMembers],
  );
  const professionOptions = useMemo(
    () => uniqueValues(lineageMembers, (person) => person.profession),
    [lineageMembers],
  );
  const generationOptions = useMemo(
    () =>
      uniqueValues(lineageMembers, (person) => String(person.generation)).sort(
        (first, second) => Number(first) - Number(second),
      ),
    [lineageMembers],
  );

  const rootOptions = useMemo(
    () =>
      lineageMembers
        .filter((person) => person.generation <= 2 && person.childrenCount > 0)
        .sort((first, second) => first.generation - second.generation),
    [lineageMembers],
  );

  const getAncestorIds = useCallback(
    (personId: string) => {
      const ancestors: string[] = [];
      const visited = new Set<string>();
      let current = memberById.get(personId);

      while (current) {
        const parentId = current.fatherId ?? current.motherId;
        if (!parentId || visited.has(parentId)) {
          break;
        }

        ancestors.push(parentId);
        visited.add(parentId);
        current = memberById.get(parentId);
      }

      return ancestors;
    },
    [memberById],
  );

  const expandPathToPerson = useCallback(
    (personId: string) => {
      const nextIds = new Set<string>([personId, ...getAncestorIds(personId)]);
      const person = memberById.get(personId);
      if (person?.fatherId) {
        nextIds.add(person.fatherId);
      }
      if (person?.motherId) {
        nextIds.add(person.motherId);
      }
      setExpandedIds((current) => {
        const expanded = new Set(current);
        nextIds.forEach((id) => expanded.add(id));
        return expanded;
      });
    },
    [getAncestorIds, memberById],
  );

  const focusPerson = useCallback(
    (personId: string, nextScale = DEFAULT_SCALE) => {
      const person = memberById.get(personId);
      if (!person || person.treeRole !== "lineage") {
        return;
      }

      expandPathToPerson(personId);
      setSelectedId(personId);
      setPulseId(personId);
      setFocusTarget({ id: personId, scale: clampScale(nextScale) });

      window.setTimeout(() => {
        setPulseId((current) => (current === personId ? null : current));
      }, 3000);
    },
    [expandPathToPerson, memberById],
  );

  useEffect(() => {
    if (hasInitializedTree.current || lineageMembers.length === 0) {
      return;
    }

    hasInitializedTree.current = true;

    if (restoredTreeState) {
      return;
    }

    const frame = window.requestAnimationFrame(() => {
      const initiallyExpanded = new Set(
        lineageMembers
          .filter((person) => person.childrenCount > 0 && person.generation <= 3)
          .map((person) => person.id),
      );

      setExpandedIds(initiallyExpanded);
      setSelectedId(roots[0]?.id ?? null);

      if (roots[0]) {
        setFocusTarget({ id: roots[0].id, scale: DEFAULT_SCALE });
      }
    });

    return () => window.cancelAnimationFrame(frame);
  }, [lineageMembers, restoredTreeState, roots]);

  useEffect(() => {
    const viewport = viewportRef.current;
    if (!viewport) {
      return;
    }

    const observer = new ResizeObserver(([entry]) => {
      setViewportSize({
        width: entry.contentRect.width,
        height: entry.contentRect.height,
      });
    });

    observer.observe(viewport);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const queryPersonId = searchParams.get("personId");
    const queryPerson = memberById.get(queryPersonId ?? "");
    if (
      !queryPersonId ||
      queryPerson?.treeRole !== "lineage" ||
      focusedQueryPersonId.current === queryPersonId
    ) {
      return;
    }

    focusedQueryPersonId.current = queryPersonId;

    const frame = window.requestAnimationFrame(() => {
      focusPerson(queryPersonId, scale);
    });

    return () => window.cancelAnimationFrame(frame);
  }, [focusPerson, memberById, scale, searchParams]);

  const searchResults = useMemo(() => {
    const normalized = query.trim().toLowerCase();
    if (!normalized) {
      return [];
    }

    return lineageMembers
      .filter((person) => {
        return (
          person.fullName.toLowerCase().includes(normalized) ||
          person.id.toLowerCase().includes(normalized) ||
          person.familyId.toLowerCase().includes(normalized)
        );
      })
      .slice(0, 8);
  }, [lineageMembers, query]);

  const bloodlineIds = useMemo(() => {
    if (!selectedId) {
      return new Set<string>();
    }

    const ids = new Set<string>([selectedId, ...getAncestorIds(selectedId)]);
    const collectDescendants = (personId: string) => {
      (childrenByParent.get(personId) ?? []).forEach((child) => {
        ids.add(child.id);
        collectDescendants(child.id);
      });
    };

    collectDescendants(selectedId);
    return ids;
  }, [childrenByParent, getAncestorIds, selectedId]);

  const expandedPersonIds = useMemo(() => {
    const ids = new Set<string>();
    const rootId = filters.rootId === "All" ? roots[0]?.id : filters.rootId;
    const rootPerson = rootId ? memberById.get(rootId) : roots[0];

    if (!rootPerson) {
      return ids;
    }

    ids.add(rootPerson.id);

    const sortedMembers = [...lineageMembers].sort(
      (first, second) => first.generation - second.generation,
    );

    sortedMembers.forEach((person) => {
      const visibleFather = person.fatherId ? ids.has(person.fatherId) : false;
      const visibleMother = person.motherId ? ids.has(person.motherId) : false;
      const expandedFather = person.fatherId ? expandedIds.has(person.fatherId) : false;
      const expandedMother = person.motherId ? expandedIds.has(person.motherId) : false;

      if ((visibleFather && expandedFather) || (visibleMother && expandedMother)) {
        ids.add(person.id);
      }
    });

    return ids;
  }, [expandedIds, filters.rootId, lineageMembers, memberById, roots]);

  const visiblePersonIds = useMemo(() => {
    const ids = new Set<string>();
    const rootPerson = filters.rootId === "All" ? roots[0] : memberById.get(filters.rootId);
    const maxDepth = filters.depth === "All" ? null : Number(filters.depth);
    const startGeneration =
      filters.startGeneration === "All" ? null : Number(filters.startGeneration);
    const endGeneration =
      filters.endGeneration === "All" ? null : Number(filters.endGeneration);
    const rootGeneration = rootPerson?.generation ?? 1;

    const passesFilters = (person: Person) => {
      if (person.treeRole !== "lineage") {
        return false;
      }
      if (maxDepth && person.generation > rootGeneration + maxDepth - 1) {
        return false;
      }
      if (startGeneration && person.generation < startGeneration) {
        return false;
      }
      if (endGeneration && person.generation > endGeneration) {
        return false;
      }
      if (filters.branch !== "All" && person.branch !== filters.branch) {
        return false;
      }
      if (filters.province !== "All" && person.province !== filters.province) {
        return false;
      }
      if (filters.district !== "All" && person.district !== filters.district) {
        return false;
      }
      if (filters.gender !== "All" && person.gender !== filters.gender) {
        return false;
      }
      if (filters.living === "Alive" && !person.isAlive) {
        return false;
      }
      if (filters.living === "Deceased" && person.isAlive) {
        return false;
      }
      if (filters.marital === "Married" && !person.spouseId) {
        return false;
      }
      if (filters.marital === "Unmarried" && person.spouseId) {
        return false;
      }
      if (filters.education !== "All" && person.education !== filters.education) {
        return false;
      }
      if (filters.profession !== "All" && person.profession !== filters.profession) {
        return false;
      }
      if (viewMode === "paternal" && person.gender === "Female" && person.id !== selectedId) {
        return false;
      }
      if (viewMode === "maternal" && person.gender === "Male" && person.id !== selectedId) {
        return false;
      }
      if (viewMode === "bloodline" && selectedId && !bloodlineIds.has(person.id)) {
        return false;
      }

      return true;
    };

    expandedPersonIds.forEach((id) => {
      const person = memberById.get(id);
      if (person && passesFilters(person)) {
        ids.add(id);
      }
    });

    [...ids].forEach((id) => {
      getAncestorIds(id).forEach((ancestorId) => {
        const ancestor = memberById.get(ancestorId);
        if (ancestor && expandedPersonIds.has(ancestorId) && passesFilters(ancestor)) {
          ids.add(ancestorId);
        }
      });
    });

    return ids;
  }, [
    bloodlineIds,
    expandedPersonIds,
    filters,
    getAncestorIds,
    memberById,
    roots,
    selectedId,
    viewMode,
  ]);

  const layout = useMemo(() => {
    const rows = new Map<number, Person[]>();
    const positions = new Map<string, NodePosition>();
    const generationLabels: { generation: number; y: number }[] = [];

    lineageMembers.forEach((person) => {
      if (!visiblePersonIds.has(person.id)) {
        return;
      }

      const generationRows = rows.get(person.generation) ?? [];
      generationRows.push(person);
      rows.set(person.generation, generationRows);
    });

    const branchOrder = new Map(branchOptions.map((branch, index) => [branch, index]));
    const sortedGenerations = [...rows.keys()].sort((first, second) => first - second);
    let width = 0;

    sortedGenerations.forEach((generation, generationIndex) => {
      const row = rows.get(generation) ?? [];
      row.sort((first, second) => {
        const branchDiff =
          (branchOrder.get(first.branch) ?? 999) - (branchOrder.get(second.branch) ?? 999);
        if (branchDiff !== 0) {
          return branchDiff;
        }

        const firstParent = first.fatherId ?? first.motherId ?? "";
        const secondParent = second.fatherId ?? second.motherId ?? "";
        if (firstParent !== secondParent) {
          return firstParent.localeCompare(secondParent);
        }

        return comparePeople(first, second, filters.sortBy);
      });

      const branchBreaks = row.reduce((count, person, index) => {
        if (index === 0) {
          return count;
        }
        return row[index - 1].branch === person.branch ? count : count + 1;
      }, 0);
      const rowWidth =
        row.length * NODE_WIDTH +
        Math.max(row.length - 1, 0) * HORIZONTAL_GAP +
        branchBreaks * BRANCH_GAP;
      width = Math.max(width, rowWidth + CANVAS_PADDING * 2);
      const y = CANVAS_PADDING + generationIndex * VERTICAL_GAP;
      generationLabels.push({ generation, y });

      let xCursor = CANVAS_PADDING;
      row.forEach((person, index) => {
        if (index > 0 && row[index - 1].branch !== person.branch) {
          xCursor += BRANCH_GAP;
        }

        positions.set(person.id, {
          person,
          x: xCursor,
          y,
        });
        xCursor += NODE_WIDTH + HORIZONTAL_GAP;
      });
    });

    const edges: TreeEdge[] = [];
    positions.forEach(({ person }) => {
      const sourceId = person.fatherId && positions.has(person.fatherId)
        ? person.fatherId
        : person.motherId && positions.has(person.motherId)
          ? person.motherId
          : null;

      if (sourceId) {
        const parent = memberById.get(sourceId);
        edges.push({
          id: `${sourceId}-${person.id}`,
          sourceId,
          targetId: person.id,
          color: parent ? branchColor(parent.branch) : branchColor(person.branch),
        });
      }

    });

    const height =
      CANVAS_PADDING * 2 + Math.max(sortedGenerations.length - 1, 0) * VERTICAL_GAP + NODE_HEIGHT;

    return {
      edges,
      generationLabels,
      height,
      positions,
      visibleMembers: [...positions.values()].map((position) => position.person),
      width: Math.max(width, viewportSize.width / Math.max(scale, 0.1)),
    };
  }, [
    branchOptions,
    filters.sortBy,
    lineageMembers,
    memberById,
    scale,
    viewportSize.width,
    visiblePersonIds,
  ]);

  useEffect(() => {
    if (!focusTarget || viewportSize.width === 0 || viewportSize.height === 0) {
      return;
    }

    const node = layout.positions.get(focusTarget.id);
    if (!node) {
      return;
    }

    const frame = window.requestAnimationFrame(() => {
      const nextScale = clampScale(focusTarget.scale);
      setScale(nextScale);
      setOffset({
        x: viewportSize.width / 2 - (node.x + NODE_WIDTH / 2) * nextScale,
        y: viewportSize.height / 2 - (node.y + NODE_HEIGHT / 2) * nextScale,
      });
      setFocusTarget(null);
    });

    return () => window.cancelAnimationFrame(frame);
  }, [focusTarget, layout.positions, viewportSize.height, viewportSize.width]);

  useEffect(() => {
    treeStateSnapshot = {
      expandedIds: [...expandedIds],
      filters: { ...filters },
      offset: { ...offset },
      scale,
      selectedId,
      showControlsPanel,
      showDetailsPanel,
      viewMode,
    };
  }, [
    expandedIds,
    filters,
    offset,
    scale,
    selectedId,
    showControlsPanel,
    showDetailsPanel,
    viewMode,
  ]);

  useEffect(() => {
    if (visiblePersonIds.size === 0) {
      return;
    }

    if (selectedId && visiblePersonIds.has(selectedId)) {
      return;
    }

    const nextSelected = layout.visibleMembers[0];
    if (nextSelected) {
      setSelectedId(nextSelected.id);
    }
  }, [layout.visibleMembers, selectedId, visiblePersonIds]);

  const updateFilter = <Key extends keyof Filters>(key: Key, value: Filters[Key]) => {
    setFilters((current) => ({
      ...current,
      [key]: value,
      ...(key === "province" ? { district: "All" } : {}),
      ...(key === "startGeneration" &&
      value !== "All" &&
      current.endGeneration !== "All" &&
      Number(value) > Number(current.endGeneration)
        ? { endGeneration: value }
        : {}),
      ...(key === "endGeneration" &&
      value !== "All" &&
      current.startGeneration !== "All" &&
      Number(value) < Number(current.startGeneration)
        ? { startGeneration: value }
        : {}),
    }));
  };

  const resetView = () => {
    setScale(DEFAULT_SCALE);
    setOffset({ ...DEFAULT_OFFSET });
  };

  const centerTree = () => {
    const rootId = filters.rootId === "All" ? roots[0]?.id : filters.rootId;
    if (rootId) {
      setFocusTarget({ id: rootId, scale });
    }
  };

  const toggleExpansion = (personId: string) => {
    setExpandedIds((current) => {
      const next = new Set(current);
      if (next.has(personId)) {
        next.delete(personId);
      } else {
        next.add(personId);
      }
      return next;
    });
  };

  const expandAll = () => {
    setExpandedIds(
      new Set(
        lineageMembers
          .filter((person) => person.childrenCount > 0)
          .map((person) => person.id),
      ),
    );
  };

  const collapseAll = () => {
    setExpandedIds(new Set());
  };

  const handleWheel = (event: WheelEvent<HTMLDivElement>) => {
    event.preventDefault();
    event.stopPropagation();

    const viewport = viewportRef.current;
    if (!viewport) {
      return;
    }

    const rect = viewport.getBoundingClientRect();
    const wheelX = event.clientX - rect.left;
    const wheelY = event.clientY - rect.top;
    const zoomStep = Math.min(Math.abs(event.deltaY), 120) / 120;
    const direction = event.deltaY > 0 ? -1 : 1;

    setScale((currentScale) => {
      const nextScale = clampScale(currentScale + direction * 0.12 * zoomStep);
      const treeX = (wheelX - offset.x) / currentScale;
      const treeY = (wheelY - offset.y) / currentScale;

      setOffset({
        x: wheelX - treeX * nextScale,
        y: wheelY - treeY * nextScale,
      });

      return nextScale;
    });
  };

  const handlePointerDown = (event: PointerEvent<HTMLDivElement>) => {
    if ((event.target as HTMLElement).closest("[data-tree-node], [data-mini-map]")) {
      return;
    }

    if (event.button !== 0 && event.button !== 1) {
      return;
    }

    if (event.button === 1) {
      event.preventDefault();
    }

    event.stopPropagation();
    dragRef.current = {
      active: true,
      x: event.clientX,
      y: event.clientY,
    };
    event.currentTarget.setPointerCapture(event.pointerId);
  };

  const handlePointerMove = (event: PointerEvent<HTMLDivElement>) => {
    if (!dragRef.current.active) {
      return;
    }

    event.preventDefault();
    event.stopPropagation();
    const deltaX = event.clientX - dragRef.current.x;
    const deltaY = event.clientY - dragRef.current.y;
    dragRef.current = { active: true, x: event.clientX, y: event.clientY };
    setOffset((current) => ({
      x: current.x + deltaX,
      y: current.y + deltaY,
    }));
  };

  const handlePointerUp = () => {
    dragRef.current.active = false;
  };

  const handleKeyboardNavigation = (event: KeyboardEvent<HTMLDivElement>) => {
    const selected = selectedId ? memberById.get(selectedId) : null;
    const visibleChildrenFor = (personId: string) =>
      (childrenByParent.get(personId) ?? []).filter((child) =>
        visiblePersonIds.has(child.id),
      );
    const selectAndFocus = (personId?: string, options?: { throttle?: boolean }) => {
      if (!personId || !visiblePersonIds.has(personId)) {
        return;
      }

      if (options?.throttle) {
        const now = Date.now();
        if (event.repeat && now - lastKeyboardMoveRef.current < 90) {
          event.preventDefault();
          return;
        }
        lastKeyboardMoveRef.current = now;
      }

      event.preventDefault();
      focusPerson(personId, scale);
    };

    if (event.key === "+" || event.key === "=") {
      event.preventDefault();
      setScale((current) => clampScale(current + 0.12));
      return;
    }

    if (event.key === "-") {
      event.preventDefault();
      setScale((current) => clampScale(current - 0.12));
      return;
    }

    if (event.key === "0") {
      event.preventDefault();
      resetView();
      return;
    }

    if (event.key.toLowerCase() === "m") {
      event.preventDefault();
      setShowMiniMap((current) => !current);
      return;
    }

    if (event.key.toLowerCase() === "f") {
      event.preventDefault();
      if (selectedId) {
        setFocusTarget({ id: selectedId, scale });
      }
      return;
    }

    if (event.key === "Escape") {
      event.preventDefault();
      setPulseId(null);
      setShowDetailsPanel(false);
      return;
    }

    if (!selected) {
      if (event.key === "Home") {
        selectAndFocus(roots[0]?.id);
      }
      return;
    }

    if (event.key === "Enter") {
      event.preventDefault();
      navigate(`/member/${selected.id}`);
      return;
    }

    if (event.key === " ") {
      event.preventDefault();
      toggleExpansion(selected.id);
      return;
    }

    if (event.key === "ArrowUp") {
      const parentId = selected.fatherId ?? selected.motherId;
      selectAndFocus(parentId, { throttle: true });
      return;
    }

    if (event.key === "ArrowDown") {
      selectAndFocus(visibleChildrenFor(selected.id)[0]?.id, { throttle: true });
      return;
    }

    if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
      const siblingParentId = selected.fatherId ?? selected.motherId;
      const siblings = siblingParentId ? visibleChildrenFor(siblingParentId) : [];
      const selectedIndex = siblings.findIndex((person) => person.id === selected.id);
      const nextIndex = event.key === "ArrowLeft" ? selectedIndex - 1 : selectedIndex + 1;
      selectAndFocus(siblings[nextIndex]?.id, { throttle: true });
      return;
    }

    if (event.key === "Home") {
      selectAndFocus(roots[0]?.id);
      return;
    }

    if (event.key === "End") {
      const deepest = layout.visibleMembers
        .filter((person) => person.childrenCount === 0)
        .sort((first, second) => second.generation - first.generation)[0];
      selectAndFocus(deepest?.id);
    }
  };

  const selectedFather = selectedPerson?.fatherId
    ? memberById.get(selectedPerson.fatherId)
    : null;
  const selectedMother = selectedPerson?.motherId
    ? memberById.get(selectedPerson.motherId)
    : null;
  const selectedSpouse = selectedPerson?.spouseId
    ? memberById.get(selectedPerson.spouseId)
    : null;
  const selectedChildren = selectedPerson
    ? childrenByParent.get(selectedPerson.id) ?? []
    : [];

  const activeLineageIds = useMemo(() => {
    const activeId = hoveredId ?? selectedId;
    if (!activeId) {
      return new Set<string>();
    }

    const activePerson = memberById.get(activeId);
    if (!activePerson || activePerson.treeRole !== "lineage") {
      return new Set<string>();
    }

    const ids = new Set<string>([activeId, ...getAncestorIds(activeId)]);
    const collectChildren = (personId: string) => {
      (childrenByParent.get(personId) ?? []).forEach((child) => {
        ids.add(child.id);
        collectChildren(child.id);
      });
    };

    collectChildren(activeId);
    return ids;
  }, [childrenByParent, getAncestorIds, hoveredId, memberById, selectedId]);

  const miniMap = useMemo(() => {
    const width = 236;
    const height = 154;
    const ratio = Math.min(width / layout.width, height / layout.height);
    return { height, ratio, width };
  }, [layout.height, layout.width]);

  const panMiniMapToPoint = useCallback(
    (clientX: number, clientY: number) => {
      const miniMapElement = miniMapRef.current;
      if (!miniMapElement || miniMap.ratio <= 0) {
        return;
      }

      const rect = miniMapElement.getBoundingClientRect();
      const targetX = Math.min(
        layout.width,
        Math.max(0, (clientX - rect.left) / miniMap.ratio),
      );
      const targetY = Math.min(
        layout.height,
        Math.max(0, (clientY - rect.top) / miniMap.ratio),
      );

      setOffset({
        x: viewportSize.width / 2 - targetX * scale,
        y: viewportSize.height / 2 - targetY * scale,
      });
    },
    [
      layout.height,
      layout.width,
      miniMap.ratio,
      scale,
      viewportSize.height,
      viewportSize.width,
    ],
  );

  const handleMiniMapPointerDown = (event: PointerEvent<HTMLButtonElement>) => {
    event.preventDefault();
    event.stopPropagation();
    miniMapDragRef.current = true;
    panMiniMapToPoint(event.clientX, event.clientY);
    event.currentTarget.setPointerCapture(event.pointerId);
  };

  const handleMiniMapPointerMove = (event: PointerEvent<HTMLButtonElement>) => {
    if (!miniMapDragRef.current) {
      return;
    }

    event.preventDefault();
    event.stopPropagation();
    panMiniMapToPoint(event.clientX, event.clientY);
  };

  const handleMiniMapPointerUp = (event: PointerEvent<HTMLButtonElement>) => {
    event.preventDefault();
    event.stopPropagation();
    miniMapDragRef.current = false;
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
  };

  const resetFilters = () => {
    setFilters(defaultFilters);
    setViewMode("full");
  };

  const workspaceColumns = `${showControlsPanel ? "300px" : "52px"} minmax(0,1fr) ${
    showDetailsPanel ? "330px" : "52px"
  }`;

  return (
    <div className="flex h-screen flex-col overflow-hidden bg-slate-100 text-slate-950">
      <Navbar />

      <main className="min-h-0 flex-1 overflow-hidden p-3">
        <section
          className="grid h-full min-h-0 gap-3 transition-[grid-template-columns] duration-300 ease-out"
          style={{ gridTemplateColumns: workspaceColumns }}
        >
          <aside
            className="min-h-0 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition-all duration-300"
          >
            {showControlsPanel ? (
            <div className="flex h-full min-h-0 flex-col">
              <div className="flex items-center justify-between border-b border-slate-200 px-4 py-3">
                <div>
                  <p className="text-sm font-black text-slate-900">Tree Controls</p>
                  <p className="text-xs font-semibold text-slate-500">
                    {layout.visibleMembers.length} visible
                  </p>
                </div>
                <button
                  type="button"
                  aria-label="Collapse filters"
                  onClick={() => setShowControlsPanel(false)}
                  className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-black text-slate-700 transition hover:bg-slate-50"
                >
                  Menu
                </button>
              </div>
              <div className="min-h-0 flex-1 space-y-5 overflow-y-auto p-4">
              <div>
                <label
                  htmlFor="tree-search"
                  className="text-sm font-black text-slate-900"
                >
                  Search
                </label>
                <input
                  id="tree-search"
                  type="search"
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  placeholder="Name, member ID, family ID"
                  className="mt-2 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-3 text-sm font-semibold outline-none transition focus:border-emerald-500 focus:bg-white focus:ring-4 focus:ring-emerald-100"
                />

                {searchResults.length > 0 && (
                  <div className="mt-2 max-h-64 overflow-auto rounded-xl border border-slate-200 bg-white">
                    {searchResults.map((person) => (
                      <button
                        type="button"
                        key={person.id}
                        onClick={() => focusPerson(person.id, scale)}
                        className="flex w-full items-center justify-between gap-3 border-b border-slate-100 px-3 py-2 text-left text-sm transition last:border-b-0 hover:bg-emerald-50"
                      >
                        <span>
                          <span className="block font-black text-slate-900">
                            {person.fullName}
                          </span>
                          <span className="text-xs font-semibold text-slate-500">
                            {person.id} - Generation {person.generation}
                          </span>
                        </span>
                        <span
                          className="h-3 w-3 rounded-full"
                          style={{ backgroundColor: branchColor(person.branch) }}
                        />
                      </button>
                    ))}
                  </div>
                )}
              </div>

              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setScale((current) => clampScale(current + 0.12))}
                  className="rounded-xl bg-slate-900 px-3 py-2 text-sm font-black text-white transition hover:bg-slate-700"
                >
                  + Zoom
                </button>
                <button
                  type="button"
                  onClick={() => setScale((current) => clampScale(current - 0.12))}
                  className="rounded-xl bg-slate-900 px-3 py-2 text-sm font-black text-white transition hover:bg-slate-700"
                >
                  - Zoom
                </button>
                <button
                  type="button"
                  onClick={resetView}
                  className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-black text-slate-700 transition hover:bg-slate-50"
                >
                  Reset
                </button>
                <button
                  type="button"
                  onClick={centerTree}
                  className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-black text-slate-700 transition hover:bg-slate-50"
                >
                  Center
                </button>
                <button
                  type="button"
                  onClick={expandAll}
                  className="rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm font-black text-emerald-800 transition hover:bg-emerald-100"
                >
                  Expand All
                </button>
                <button
                  type="button"
                  onClick={collapseAll}
                  className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-black text-slate-700 transition hover:bg-slate-50"
                >
                  Collapse All
                </button>
              </div>

              <div className="space-y-3">
                <SelectControl
                  label="Sort By"
                  value={filters.sortBy}
                  onChange={(value) => updateFilter("sortBy", value as SortMode)}
                  options={[
                    ["birthOrder", "Birth Order"],
                    ["nameAsc", "Name (A-Z)"],
                    ["nameDesc", "Name (Z-A)"],
                    ["ageOldest", "Age (Oldest First)"],
                    ["ageYoungest", "Age (Youngest First)"],
                    ["generationAsc", "Generation (Ascending)"],
                    ["generationDesc", "Generation (Descending)"],
                    ["childrenCount", "Number of Children"],
                    ["recentlyAdded", "Recently Added"],
                  ]}
                />
                <SelectControl
                  label="View Mode"
                  value={viewMode}
                  onChange={(value) => setViewMode(value as ViewMode)}
                  options={[
                    ["full", "Full Family Tree"],
                    ["paternal", "Paternal Lineage"],
                    ["maternal", "Maternal Lineage"],
                    ["bloodline", "Direct Bloodline"],
                  ]}
                />
                <SelectControl
                  label="Root Person"
                  value={filters.rootId}
                  onChange={(value) => updateFilter("rootId", value)}
                  options={[
                    ["All", "Founding Root"],
                    ...rootOptions.map((person) => [person.id, person.fullName] as [string, string]),
                  ]}
                />
                <SelectControl
                  label="Generation Depth"
                  value={filters.depth}
                  onChange={(value) => updateFilter("depth", value)}
                  options={[
                    ["All", "All Generations"],
                    ...Array.from({ length: 12 }, (_, index) => [
                      String(index + 1),
                      `${index + 1} Generation${index === 0 ? "" : "s"}`,
                    ] as [string, string]),
                  ]}
                />
                <div className="grid grid-cols-2 gap-2">
                  <SelectControl
                    label="Start Generation"
                    value={filters.startGeneration}
                    onChange={(value) => updateFilter("startGeneration", value)}
                    options={[
                      ["All", "Any"],
                      ...generationOptions.map((generation) => [
                        generation,
                        `Gen ${generation}`,
                      ] as [string, string]),
                    ]}
                  />
                  <SelectControl
                    label="End Generation"
                    value={filters.endGeneration}
                    onChange={(value) => updateFilter("endGeneration", value)}
                    options={[
                      ["All", "Any"],
                      ...generationOptions.map((generation) => [
                        generation,
                        `Gen ${generation}`,
                      ] as [string, string]),
                    ]}
                  />
                </div>
                <SelectControl
                  label="Family Branch"
                  value={filters.branch}
                  onChange={(value) => updateFilter("branch", value)}
                  options={[
                    ["All", "All Branches"],
                    ...branchOptions.map((branch) => [branch, branch] as [string, string]),
                  ]}
                />
                <SelectControl
                  label="Province"
                  value={filters.province}
                  onChange={(value) => updateFilter("province", value)}
                  options={[
                    ["All", "All Provinces"],
                    ...provinceOptions.map((province) => [province, province] as [string, string]),
                  ]}
                />
                <SelectControl
                  label="District"
                  value={filters.district}
                  onChange={(value) => updateFilter("district", value)}
                  options={[
                    ["All", "All Districts"],
                    ...districtOptions
                      .filter((district) => {
                        if (filters.province === "All") {
                          return true;
                        }
                        return lineageMembers.some(
                          (person) =>
                            person.province === filters.province && person.district === district,
                        );
                      })
                      .map((district) => [district, district] as [string, string]),
                  ]}
                />
                <SelectControl
                  label="Gender"
                  value={filters.gender}
                  onChange={(value) => updateFilter("gender", value)}
                  options={[
                    ["All", "All Genders"],
                    ["Male", "Male"],
                    ["Female", "Female"],
                    ["Other", "Other"],
                  ]}
                />
                <SelectControl
                  label="Living Status"
                  value={filters.living}
                  onChange={(value) => updateFilter("living", value)}
                  options={[
                    ["All", "All Statuses"],
                    ["Alive", "Alive"],
                    ["Deceased", "Deceased"],
                  ]}
                />
                <SelectControl
                  label="Marital Status"
                  value={filters.marital}
                  onChange={(value) => updateFilter("marital", value)}
                  options={[
                    ["All", "All Marital Statuses"],
                    ["Married", "Married"],
                    ["Unmarried", "Unmarried"],
                  ]}
                />
                <SelectControl
                  label="Education"
                  value={filters.education}
                  onChange={(value) => updateFilter("education", value)}
                  options={[
                    ["All", "All Education Levels"],
                    ...educationOptions.map((level) => [level, level] as [string, string]),
                  ]}
                />
                <SelectControl
                  label="Profession"
                  value={filters.profession}
                  onChange={(value) => updateFilter("profession", value)}
                  options={[
                    ["All", "All Professions"],
                    ...professionOptions.map((profession) => [
                      profession,
                      profession,
                    ] as [string, string]),
                  ]}
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={resetFilters}
                  className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-black text-slate-700 transition hover:bg-slate-50"
                >
                  Clear Filters
                </button>
                <button
                  type="button"
                  onClick={() => setShowMiniMap((current) => !current)}
                  className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-black text-slate-700 transition hover:bg-slate-50"
                >
                  Mini Map
                </button>
              </div>
            </div>
            </div>
            ) : (
              <button
                type="button"
                aria-label="Open filters"
                onClick={() => setShowControlsPanel(true)}
                className="flex h-full w-full items-start justify-center rounded-2xl px-2 py-4 text-2xl font-black text-slate-700 transition hover:bg-slate-50"
              >
                ☰
              </button>
            )}
          </aside>

          <section className="flex min-h-0 min-w-0 flex-col rounded-2xl border border-slate-200 bg-white shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-4 py-3">
              <div>
                <p className="text-sm font-black text-slate-900">
                  Interactive Visualization
                </p>
                <p className="text-xs font-semibold text-slate-500">
                  Drag to pan, wheel to zoom, keyboard arrows to navigate.
                </p>
              </div>
              <div className="rounded-full bg-slate-100 px-3 py-1 text-xs font-black text-slate-600">
                {layout.visibleMembers.length} visible
              </div>
            </div>

            <div
              ref={viewportRef}
              role="application"
              aria-label="Family tree visualization"
              tabIndex={0}
              onKeyDown={handleKeyboardNavigation}
              onWheel={handleWheel}
              onPointerDown={handlePointerDown}
              onPointerMove={handlePointerMove}
              onPointerUp={handlePointerUp}
              onPointerLeave={handlePointerUp}
              className="relative min-h-0 flex-1 touch-none overscroll-contain overflow-hidden rounded-b-2xl bg-slate-50 bg-[linear-gradient(#e2e8f0_1px,transparent_1px),linear-gradient(90deg,#e2e8f0_1px,transparent_1px)] bg-[size:36px_36px] outline-none focus:ring-4 focus:ring-emerald-100"
            >
              {layout.generationLabels.map((label) => (
                <div
                  key={label.generation}
                  className="pointer-events-none absolute left-4 right-4 z-20 flex items-center gap-3"
                  style={{
                    top: offset.y + label.y * scale,
                  }}
                >
                  <span className="rounded-full border border-emerald-100 bg-white/95 px-4 py-1.5 text-sm font-black text-emerald-800 shadow-sm">
                    Generation {label.generation}
                  </span>
                  <span className="h-px flex-1 bg-gradient-to-r from-emerald-200 via-slate-200 to-transparent" />
                </div>
              ))}

              <div
                className="absolute left-0 top-0"
                style={{
                  height: layout.height,
                  transform: `translate(${offset.x}px, ${offset.y}px) scale(${scale})`,
                  transformOrigin: "0 0",
                  width: layout.width,
                }}
              >
                <svg
                  aria-hidden="true"
                  className="absolute left-0 top-0 overflow-visible"
                  height={layout.height}
                  width={layout.width}
                >
                  {layout.edges.map((edge) => {
                    const source = layout.positions.get(edge.sourceId);
                    const target = layout.positions.get(edge.targetId);

                    if (!source || !target) {
                      return null;
                    }

                    const sourceX = source.x + NODE_WIDTH / 2;
                    const sourceY = source.y + NODE_HEIGHT;
                    const targetX = target.x + NODE_WIDTH / 2;
                    const targetY = target.y;
                    const midY = sourceY + (targetY - sourceY) / 2;
                    const path = `M ${sourceX} ${sourceY} C ${sourceX} ${midY}, ${targetX} ${midY}, ${targetX} ${targetY}`;
                    const isLineageEmphasized = activeLineageIds.size > 0;
                    const isRelatedEdge =
                      activeLineageIds.has(edge.sourceId) &&
                      activeLineageIds.has(edge.targetId);

                    return (
                      <path
                        key={edge.id}
                        d={path}
                        fill="none"
                        stroke={edge.color}
                        strokeLinecap="round"
                        strokeWidth={isRelatedEdge ? 4.6 : 3.6}
                        opacity={
                          isLineageEmphasized && !isRelatedEdge ? 0.16 : 0.84
                        }
                      />
                    );
                  })}
                </svg>

                {[...layout.positions.values()].map(({ person, x, y }) => {
                  const color = branchColor(person.branch);
                  const isSelected = selectedId === person.id;
                  const isPulsing = pulseId === person.id;
                  const isExpanded = expandedIds.has(person.id);
                  const isLineageEmphasized = activeLineageIds.size > 0;
                  const isRelatedNode = activeLineageIds.has(person.id);
                  const children = childrenByParent.get(person.id) ?? [];
                  const father = person.fatherId ? memberById.get(person.fatherId) : null;
                  const spouse = person.spouseId ? memberById.get(person.spouseId) : null;

                  return (
                    <div
                      key={person.id}
                      data-tree-node
                      className="absolute"
                      style={{
                        height: NODE_HEIGHT,
                        left: x,
                        top: y,
                        width: NODE_WIDTH,
                      }}
                    >
                      <button
                        type="button"
                        aria-label={`${person.fullName}, ${person.childrenCount} children`}
                        onClick={() => focusPerson(person.id, scale)}
                        onDoubleClick={() => setFocusTarget({ id: person.id, scale })}
                        onMouseEnter={() => setHoveredId(person.id)}
                        onMouseLeave={() => setHoveredId(null)}
                        className={`tree-node h-full w-full rounded-2xl border px-4 py-3 text-left text-white shadow-lg transition duration-200 hover:scale-[1.035] hover:shadow-2xl focus:outline-none focus:ring-4 focus:ring-amber-200 ${
                          person.gender === "Female" ? "tree-node--female" : ""
                        } ${isSelected ? "tree-node--selected" : ""} ${
                          isPulsing ? "tree-node--pulse" : ""
                        } ${
                          isLineageEmphasized && !isRelatedNode ? "opacity-25" : ""
                        }`}
                        style={{
                          backgroundColor: color,
                          borderColor: isSelected ? "#f59e0b" : color,
                        }}
                      >
                        <span className="block overflow-hidden text-ellipsis whitespace-nowrap text-[15px] font-black leading-tight">
                          {person.fullName}
                        </span>
                        <span className="mt-1 flex items-center justify-between text-xs font-bold text-white/85">
                          <span>{person.childrenCount} children</span>
                          {children.length > 0 && (
                            <span
                              aria-hidden="true"
                              className="rounded-full bg-white/20 px-2 py-0.5"
                            >
                              {isExpanded ? "-" : "+"}
                            </span>
                          )}
                        </span>
                      </button>

                      {hoveredPerson?.id === person.id && (
                        <div className="pointer-events-none absolute bottom-[calc(100%+10px)] left-1/2 z-50 w-64 -translate-x-1/2 rounded-xl border border-slate-200 bg-white p-3 text-left text-xs text-slate-600 shadow-2xl">
                          <p className="text-sm font-black text-slate-950">
                            {person.fullName}
                          </p>
                          <p className="mt-2">
                            <span className="font-black">Father:</span>{" "}
                            {father?.fullName ?? "Unknown"}
                          </p>
                          <p>
                            <span className="font-black">Marital Status:</span>{" "}
                            {spouse ? "Yes" : "No"}
                          </p>
                          {spouse && (
                            <p>
                              <span className="font-black">Spouse:</span>{" "}
                              {spouse.fullName}
                            </p>
                          )}
                          <p>
                            <span className="font-black">Children:</span>{" "}
                            {person.childrenCount}
                          </p>
                          <p>
                            <span className="font-black">Generation:</span>{" "}
                            {person.generation}
                          </p>
                          <p>
                            <span className="font-black">District:</span>{" "}
                            {person.district}
                          </p>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>

              {showMiniMap && (
                <button
                  type="button"
                  data-mini-map
                  aria-label="Navigate tree mini map"
                  onPointerDown={handleMiniMapPointerDown}
                  onPointerMove={handleMiniMapPointerMove}
                  onPointerUp={handleMiniMapPointerUp}
                  onPointerCancel={handleMiniMapPointerUp}
                  className="absolute bottom-4 right-4 z-30 touch-none cursor-crosshair rounded-2xl border border-slate-300 bg-white/95 p-3 shadow-2xl backdrop-blur transition hover:bg-white"
                  style={{ height: miniMap.height + 24, width: miniMap.width + 24 }}
                >
                  <span
                    ref={miniMapRef}
                    className="relative block rounded-xl border border-slate-200 bg-slate-100"
                    style={{ height: miniMap.height, width: miniMap.width }}
                  >
                    {[...layout.positions.values()].map(({ person, x, y }) => (
                      <span
                        key={person.id}
                        className="absolute rounded-sm"
                        style={{
                          backgroundColor: branchColor(person.branch),
                          height: Math.max(3, NODE_HEIGHT * miniMap.ratio),
                          left: x * miniMap.ratio,
                          opacity: selectedId === person.id ? 1 : 0.55,
                          top: y * miniMap.ratio,
                          width: Math.max(4, NODE_WIDTH * miniMap.ratio),
                        }}
                      />
                    ))}
                    <span
                      className="absolute rounded-md border-2 border-amber-500 bg-amber-300/10 shadow-[0_0_0_2px_rgba(245,158,11,0.16)]"
                      style={{
                        height: (viewportSize.height / scale) * miniMap.ratio,
                        left: (-offset.x / scale) * miniMap.ratio,
                        top: (-offset.y / scale) * miniMap.ratio,
                        width: (viewportSize.width / scale) * miniMap.ratio,
                      }}
                    />
                  </span>
                </button>
              )}
            </div>
          </section>

          <aside
            className="min-h-0 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition-all duration-300"
          >
            {showDetailsPanel ? (
              <div className="flex h-full min-h-0 flex-col">
                <div className="flex items-center justify-between border-b border-slate-200 px-4 py-3">
                  <div>
                    <p className="text-sm font-black text-slate-900">Member Details</p>
                    <p className="text-xs font-semibold text-slate-500">
                      {selectedPerson?.id ?? "No selection"}
                    </p>
                  </div>
                  <button
                    type="button"
                    aria-label="Close member details"
                    onClick={() => setShowDetailsPanel(false)}
                    className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-black text-slate-700 transition hover:bg-slate-50"
                  >
                    Close
                  </button>
                </div>
                <div className="min-h-0 flex-1 overflow-y-auto p-4">
            {selectedPerson ? (
              <div className="space-y-4">
                <div className="flex items-center gap-3">
                  <img
                    src={selectedPerson.photo}
                    alt={selectedPerson.fullName}
                    className="h-16 w-16 rounded-2xl border border-slate-200 bg-slate-50 object-cover"
                  />
                  <div>
                    <p className="text-lg font-black text-slate-950">
                      {selectedPerson.fullName}
                    </p>
                    <p className="text-sm font-bold text-slate-500">
                      {selectedPerson.id} - Generation {selectedPerson.generation}
                    </p>
                  </div>
                </div>

                <DetailSection title="Personal Information">
                  <InfoTile label="Name" value={selectedPerson.fullName} />
                  <InfoTile label="Date of Birth" value={formatDate(selectedPerson.dob)} />
                  <InfoTile label="Gender" value={selectedPerson.gender} />
                  <InfoTile
                    label="Status"
                    value={selectedPerson.isAlive ? "Alive" : "Deceased"}
                  />
                </DetailSection>

                <DetailSection title="Family Information">
                  <InfoTile label="Father" value={selectedFather?.fullName ?? "Unknown"} />
                  <InfoTile label="Mother" value={selectedMother?.fullName ?? "Unknown"} />
                  <InfoTile label="Spouse" value={selectedSpouse?.fullName ?? "None"} />
                  <InfoTile label="Children" value={String(selectedPerson.childrenCount)} />
                </DetailSection>

                <DetailSection title="Location">
                  <InfoTile label="Province" value={selectedPerson.province} />
                  <InfoTile label="District" value={selectedPerson.district} />
                </DetailSection>

                <DetailSection title="Education & Profession">
                  <InfoTile label="Education" value={selectedPerson.education} />
                  <InfoTile label="Profession" value={selectedPerson.profession} />
                  <InfoTile label="Branch" value={selectedPerson.branch} />
                </DetailSection>

                <div className="space-y-2">
                  <Link
                    to={`/member/${selectedPerson.id}`}
                    className="block rounded-xl bg-emerald-700 px-4 py-3 text-center text-sm font-black text-white transition hover:bg-emerald-800"
                  >
                    View Profile
                  </Link>
                  {selectedSpouse ? (
                    <Link
                      to={`/member/${selectedSpouse.id}`}
                      className="block rounded-xl border border-slate-200 bg-white px-4 py-3 text-center text-sm font-black text-slate-700 transition hover:bg-slate-50"
                    >
                      View Spouse Profile
                    </Link>
                  ) : (
                    <button
                      type="button"
                      disabled
                      className="w-full cursor-not-allowed rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-black text-slate-700 opacity-45"
                    >
                      No Spouse Recorded
                    </button>
                  )}
                  <button
                    type="button"
                    disabled={!selectedFather && !selectedMother}
                    onClick={() => focusPerson(selectedFather?.id ?? selectedMother?.id ?? "", scale)}
                    className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-black text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-45"
                  >
                    View Parent Tree
                  </button>
                  <button
                    type="button"
                    disabled={selectedChildren.length === 0}
                    onClick={() => {
                      toggleExpansion(selectedPerson.id);
                      if (selectedChildren[0]) {
                        focusPerson(selectedChildren[0].id, scale);
                      }
                    }}
                    className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-black text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-45"
                  >
                    View Children
                  </button>
                </div>

                <div>
                  <p className="mb-2 text-sm font-black text-slate-900">
                    Children
                  </p>
                  <div className="max-h-56 space-y-2 overflow-auto">
                    {selectedChildren.length > 0 ? (
                      selectedChildren.map((child) => (
                        <button
                          type="button"
                          key={child.id}
                          onClick={() => focusPerson(child.id, scale)}
                          className="flex w-full items-center justify-between rounded-xl bg-slate-50 px-3 py-2 text-left text-sm font-bold text-slate-700 transition hover:bg-emerald-50"
                        >
                          {child.fullName}
                          <span className="text-xs text-slate-400">
                            Gen {child.generation}
                          </span>
                        </button>
                      ))
                    ) : (
                      <p className="rounded-xl bg-slate-50 px-3 py-4 text-sm font-semibold text-slate-500">
                        No children recorded.
                      </p>
                    )}
                  </div>
                </div>
              </div>
            ) : (
              <div className="rounded-xl bg-slate-50 p-5 text-sm font-semibold text-slate-500">
                Select a person from search or keyboard navigation to view details.
              </div>
            )}
                </div>
              </div>
            ) : (
              <button
                type="button"
                aria-label="Open member details"
                onClick={() => setShowDetailsPanel(true)}
                className="flex h-full w-full items-start justify-center rounded-2xl px-2 py-4 text-2xl font-black text-slate-700 transition hover:bg-slate-50"
              >
                i
              </button>
            )}
          </aside>
        </section>
      </main>
    </div>
  );
}

function SelectControl({
  label,
  onChange,
  options,
  value,
}: {
  label: string;
  onChange: (value: string) => void;
  options: [string, string][];
  value: string;
}) {
  return (
    <label className="block">
      <span className="text-xs font-black uppercase tracking-[0.12em] text-slate-500">
        {label}
      </span>
      <select
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm font-bold text-slate-700 outline-none transition focus:border-emerald-500 focus:bg-white focus:ring-4 focus:ring-emerald-100"
      >
        {options.map(([optionValue, optionLabel]) => (
          <option key={optionValue} value={optionValue}>
            {optionLabel}
          </option>
        ))}
      </select>
    </label>
  );
}

function DetailSection({
  children,
  title,
}: {
  children: ReactNode;
  title: string;
}) {
  return (
    <section className="rounded-2xl border border-slate-200 bg-slate-50/70 p-3">
      <h2 className="mb-3 text-sm font-black text-slate-900">{title}</h2>
      <div className="grid grid-cols-2 gap-2">{children}</div>
    </section>
  );
}

function InfoTile({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl bg-slate-50 px-3 py-2">
      <p className="text-[11px] font-black uppercase tracking-[0.12em] text-slate-400">
        {label}
      </p>
      <p className="mt-1 text-sm font-bold text-slate-800">{value}</p>
    </div>
  );
}

export default Tree;
