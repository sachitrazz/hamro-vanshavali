import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import type { Dispatch, ReactNode, SetStateAction } from "react";
import { people } from "../data/People";
import { fetchMembers, saveMembers } from "../lib/api";
import type { Person } from "../types/Person";

type MembersContextType = {
  members: Person[];
  setMembers: Dispatch<SetStateAction<Person[]>>;
  deleteMember: (memberId: number) => void;
  deleteMembers: (memberIds: number[]) => Promise<void>;
  saveMember: (member: Person) => Promise<void>;
  isSyncing: boolean;
  syncError: string | null;
};

const MembersContext = createContext<MembersContextType | null>(null);

function normalizeMember(member: Person): Person {
  return {
    ...member,
    fatherId: member.fatherId == null ? undefined : member.fatherId,
    gender: member.gender === "Female" ? "Female" : "Male",
    generationLevel: Number(member.generationLevel || 1),
    address: {
      country: member.address?.country || "Nepal",
      district: member.address?.district || "",
      municipality: member.address?.municipality || "",
      ward: member.address?.ward,
      tole: member.address?.tole,
    },
    dob: member.dob || "",
    isDeceased: Boolean(member.isDeceased),
  };
}

function safeParseMembers(raw: string): Person[] | null {
  try {
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return null;
    return parsed.map(normalizeMember);
  } catch {
    return null;
  }
}

export function MembersProvider({ children }: { children: ReactNode }) {
  const [membersState, setMembersState] = useState<Person[]>(() => {
    const cached = localStorage.getItem("hamro_members_cache");
    if (cached) {
      try {
        return JSON.parse(cached).map(normalizeMember);
      } catch (e) {
        // Fallback
      }
    }
    return people.map(normalizeMember);
  });
  const [isSyncing, setIsSyncing] = useState(false);
  const [syncError, setSyncError] = useState<string | null>(null);

  // Always-current snapshot of members so async mutations never read a stale
  // closure or rely on a setState updater having run synchronously.
  const membersRef = useRef(membersState);
  useEffect(() => {
    membersRef.current = membersState;
  }, [membersState]);

  useEffect(() => {
    let cancelled = false;
    setIsSyncing(true);

    const hasUnsynced = localStorage.getItem("hamro_has_unsynced_changes") === "true";
    const cached = localStorage.getItem("hamro_members_cache");

    const localMembers = hasUnsynced && cached ? safeParseMembers(cached) : null;

    // Never let an empty local cache overwrite the backend on startup. An empty
    // unsynced cache almost always means corruption, not an intentional wipe, so
    // we discard it and fetch the server copy instead of pushing [] over it.
    if (localMembers && localMembers.length > 0) {
      try {
        setSyncError("Syncing local changes to backend...");

        saveMembers(localMembers)
          .then((savedMembers) => {
            if (cancelled) return;
            const normalized = savedMembers.map(normalizeMember);
            setMembersState(normalized);
            localStorage.setItem("hamro_members_cache", JSON.stringify(normalized));
            localStorage.setItem("hamro_has_unsynced_changes", "false");
            setSyncError(null);
          })
          .catch((error) => {
            if (cancelled) return;
            setSyncError(
              error instanceof Error
                ? `Offline: Running with unsynced local changes (${error.message})`
                : "Offline: Running with unsynced local changes"
            );
          })
          .finally(() => {
            if (!cancelled) setIsSyncing(false);
          });
      } catch (err) {
        fetchNormal();
      }
    } else {
      fetchNormal();
    }

    function fetchNormal() {
      fetchMembers()
        .then((apiMembers) => {
          if (cancelled) return;
          const normalized = apiMembers.map(normalizeMember);
          setMembersState(normalized);
          localStorage.setItem("hamro_members_cache", JSON.stringify(normalized));
          localStorage.setItem("hamro_has_unsynced_changes", "false");
          setSyncError(null);
        })
        .catch(() => {
          if (cancelled) return;
          setSyncError("Backend is offline. Using local browser cache.");
        })
        .finally(() => {
          if (!cancelled) setIsSyncing(false);
        });
    }

    return () => {
      cancelled = true;
    };
  }, []);

  const persist = useCallback((nextMembers: Person[]) => {
    localStorage.setItem("hamro_members_cache", JSON.stringify(nextMembers));
    localStorage.setItem("hamro_has_unsynced_changes", "true");
    
    setIsSyncing(true);
    saveMembers(nextMembers)
      .then((savedMembers) => {
        setMembersState(savedMembers.map(normalizeMember));
        localStorage.setItem("hamro_members_cache", JSON.stringify(savedMembers));
        localStorage.setItem("hamro_has_unsynced_changes", "false");
        setSyncError(null);
      })
      .catch((error) => {
        setSyncError(
          error instanceof Error
            ? `Sync error: ${error.message}. Saved locally.`
            : "Failed to sync with backend. Saved locally."
        );
      })
      .finally(() => setIsSyncing(false));
  }, []);

  const setMembers: Dispatch<SetStateAction<Person[]>> = useCallback(
    (action) => {
      setMembersState((current) => {
        const next = (typeof action === "function" ? action(current) : action).map(normalizeMember);
        persist(next);
        return next;
      });
    },
    [persist]
  );

  const saveMember = useCallback(
    async (memberData: Person) => {
      setIsSyncing(true);

      const current = membersRef.current;
      const exists = current.some((m) => m.id === memberData.id);
      const next = (exists
        ? current.map((m) => (m.id === memberData.id ? memberData : m))
        : [...current, memberData]
      ).map(normalizeMember);

      // Apply optimistically so the UI reflects the change immediately.
      setMembersState(next);
      const normalizedNext = next;
      localStorage.setItem("hamro_members_cache", JSON.stringify(normalizedNext));
      localStorage.setItem("hamro_has_unsynced_changes", "true");

      try {
        const savedMembers = await saveMembers(normalizedNext);
        const normalizedSaved = savedMembers.map(normalizeMember);
        setMembersState(normalizedSaved);
        localStorage.setItem("hamro_members_cache", JSON.stringify(normalizedSaved));
        localStorage.setItem("hamro_has_unsynced_changes", "false");
        setSyncError(null);
      } catch (error) {
        setSyncError(
          error instanceof Error
            ? `Sync error: ${error.message}. Saved locally.`
            : "Failed to sync with backend. Saved locally."
        );
        throw error;
      } finally {
        setIsSyncing(false);
      }
    },
    []
  );

  const deleteMembers = useCallback(
    async (memberIds: number[]) => {
      setIsSyncing(true);

      const idsToRemove = new Set(memberIds);
      const next = membersRef.current.filter((m) => !idsToRemove.has(m.id)).map(normalizeMember);

      // Apply optimistically so the UI reflects the change immediately.
      setMembersState(next);
      const normalizedNext = next;
      localStorage.setItem("hamro_members_cache", JSON.stringify(normalizedNext));
      localStorage.setItem("hamro_has_unsynced_changes", "true");

      try {
        const savedMembers = await saveMembers(normalizedNext);
        const normalizedSaved = savedMembers.map(normalizeMember);
        setMembersState(normalizedSaved);
        localStorage.setItem("hamro_members_cache", JSON.stringify(normalizedSaved));
        localStorage.setItem("hamro_has_unsynced_changes", "false");
        setSyncError(null);
      } catch (error) {
        setSyncError(
          error instanceof Error
            ? `Sync error: ${error.message}. Saved locally.`
            : "Failed to sync with backend. Saved locally."
        );
        throw error;
      } finally {
        setIsSyncing(false);
      }
    },
    []
  );

  const deleteMember = useCallback(
    (memberId: number) => {
      deleteMembers([memberId]).catch(() => undefined);
    },
    [deleteMembers]
  );

  return (
    <MembersContext.Provider value={{ members: membersState, setMembers, deleteMember, deleteMembers, saveMember, isSyncing, syncError }}>
      {children}
    </MembersContext.Provider>
  );
}

export function useMembers() {
  const context = useContext(MembersContext);
  if (!context) throw new Error("useMembers must be used inside MembersProvider");
  return context;
}
