import { createContext, useCallback, useContext, useEffect, useState } from "react";
import type { ReactNode } from "react";
import type { Family } from "../types/family";
import { fetchFamily, saveFamily } from "../lib/api";
import { readStoredFamily } from "../lib/family";
import { mergeVisibility, type VisibilityKey, type VisibilitySettings } from "../lib/visibility";
import { useAuth } from "./AuthContext";

type FamilyContextType = {
  family: Family;
  visibility: VisibilitySettings;
  updateFamily: (next: Family) => Promise<void>;
};

const STORAGE_KEY = "hamro_family_data";
const FamilyContext = createContext<FamilyContextType | null>(null);

export function FamilyProvider({ children }: { children: ReactNode }) {
  const [family, setFamily] = useState<Family>(() => readStoredFamily());

  // Pull the authoritative family settings (incl. visibility) from the backend
  // so public visitors honour the admin's choices, not just local defaults.
  useEffect(() => {
    let cancelled = false;
    fetchFamily()
      .then((remote) => {
        if (cancelled || !remote) return;
        const merged = { ...readStoredFamily(), ...remote };
        setFamily(merged);
        localStorage.setItem(STORAGE_KEY, JSON.stringify(merged));
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, []);

  // Keep the browser favicon in sync with the family's faviconUrl setting.
  useEffect(() => {
    const url = family.faviconUrl;
    if (!url) return;
    let link = document.querySelector<HTMLLinkElement>("link[rel~='icon']");
    if (!link) {
      link = document.createElement("link");
      link.rel = "icon";
      document.head.appendChild(link);
    }
    link.href = url;
  }, [family.faviconUrl]);

  const updateFamily = useCallback(async (next: Family) => {
    setFamily(next);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    await saveFamily(next);
  }, []);

  return (
    <FamilyContext.Provider value={{ family, visibility: mergeVisibility(family.visibility), updateFamily }}>
      {children}
    </FamilyContext.Provider>
  );
}

export function useFamily() {
  const ctx = useContext(FamilyContext);
  if (!ctx) throw new Error("useFamily must be used within FamilyProvider");
  return ctx;
}

/**
 * Visibility helper for public pages. `canShow(key)` is true when the field is
 * publicly enabled OR the viewer is a logged-in admin/editor (who see all).
 */
export function useVisibility() {
  const { visibility } = useFamily();
  const { isAuthenticated } = useAuth();
  const canShow = (key: VisibilityKey) => isAuthenticated || visibility[key];
  return { visibility, isAuthenticated, canShow };
}
