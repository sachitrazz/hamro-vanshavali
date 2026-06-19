import { createContext, useContext, useState, type ReactNode } from "react";
import type { Person } from "../types/person";
import { districtNe } from "../lib/ne-translations";
import { transliterateName } from "../lib/transliterate";

export type Lang = "en" | "ne";

type LangContextType = {
  lang: Lang;
  toggle: () => void;
  /** Return `ne` string when lang is Nepali, else `en`. */
  t: (en: string, ne: string) => string;
  /** Display name: curated Nepali name if set, else auto-transliterated to Devanagari when lang=ne. */
  memberName: (member: Pick<Person, "fullName" | "nameNe">) => string;
  /** Display profession: Nepali if lang=ne and professionNe is set, otherwise profession. */
  memberProfession: (member: Pick<Person, "profession" | "professionNe">) => string;
  /** Translate a district string. */
  district: (en?: string) => string;
};

const LangContext = createContext<LangContextType | null>(null);

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [lang, setLang] = useState<Lang>(() => {
    return (localStorage.getItem("hamro-lang") as Lang) ?? "en";
  });

  function toggle() {
    const next: Lang = lang === "en" ? "ne" : "en";
    localStorage.setItem("hamro-lang", next);
    setLang(next);
  }

  function t(en: string, ne: string) {
    return lang === "ne" ? ne : en;
  }

  function memberName(member: Pick<Person, "fullName" | "nameNe">) {
    if (lang !== "ne") return member.fullName;
    // Prefer a curated Nepali name; otherwise auto-transliterate the roman name.
    if (member.nameNe?.trim()) return member.nameNe.trim();
    return transliterateName(member.fullName);
  }

  function memberProfession(member: Pick<Person, "profession" | "professionNe">) {
    if (lang === "ne" && member.professionNe?.trim()) return member.professionNe.trim();
    return member.profession ?? "";
  }

  function district(en?: string) {
    if (!en) return "";
    return lang === "ne" ? districtNe(en) : en;
  }

  return (
    <LangContext.Provider value={{ lang, toggle, t, memberName, memberProfession, district }}>
      {children}
    </LangContext.Provider>
  );
}

export function useLang() {
  const ctx = useContext(LangContext);
  if (!ctx) throw new Error("useLang must be used inside LanguageProvider");
  return ctx;
}
