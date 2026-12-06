"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useSyncExternalStore,
} from "react";
import type { Lang } from "@/lib/analysis/types";
import {
  dictionaries,
  type DictKey,
  type Translate,
} from "./dictionary";

const STORAGE_KEY = "ai-scam-shield.lang";

interface LanguageContextValue {
  lang: Lang;
  setLang: (lang: Lang) => void;
  t: Translate;
  dir: "ltr" | "rtl";
  isRtl: boolean;
  mounted: boolean;
}

const LanguageContext = createContext<LanguageContextValue | null>(null);

function isLang(value: string | null): value is Lang {
  return value === "en" || value === "fr" || value === "ar";
}

/**
 * Language is an external system (localStorage + <html lang/dir>), so it is
 * read through useSyncExternalStore instead of an effect + setState pair.
 * The server snapshot is always English; the client snapshot resolves the
 * stored or browser language after hydration.
 */
let cached: Lang | null = null;
const listeners = new Set<() => void>();

function readLang(): Lang {
  if (cached) return cached;
  let stored: string | null = null;
  try {
    stored = window.localStorage.getItem(STORAGE_KEY);
  } catch {
    stored = null;
  }
  const browser = navigator.language?.slice(0, 2).toLowerCase();
  cached = isLang(stored) ? stored : browser === "fr" || browser === "ar" ? browser : "en";
  return cached;
}

function subscribeLang(onChange: () => void) {
  listeners.add(onChange);
  return () => {
    listeners.delete(onChange);
  };
}

function applyDocument(next: Lang) {
  const dir = next === "ar" ? "rtl" : "ltr";
  document.documentElement.lang = next;
  document.documentElement.dir = dir;
}

function noopSubscribe() {
  return () => {};
}

export function LanguageProvider({ children }: { children: React.ReactNode }) {
  const lang = useSyncExternalStore(subscribeLang, readLang, () => "en" as Lang);
  const mounted = useSyncExternalStore(
    noopSubscribe,
    () => true,
    () => false,
  );

  const setLang = useCallback((next: Lang) => {
    cached = next;
    try {
      window.localStorage.setItem(STORAGE_KEY, next);
    } catch {
      // Storage can be disabled; language still applies for this page view.
    }
    listeners.forEach((listener) => listener());
  }, []);

  useEffect(() => {
    applyDocument(lang);
  }, [lang]);

  const value = useMemo<LanguageContextValue>(() => {
    const t: Translate = (key: DictKey) =>
      dictionaries[lang][key] ?? dictionaries.en[key] ?? key;
    return {
      lang,
      setLang,
      t,
      dir: lang === "ar" ? "rtl" : "ltr",
      isRtl: lang === "ar",
      mounted,
    };
  }, [lang, setLang, mounted]);

  return (
    <LanguageContext.Provider value={value}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useI18n(): LanguageContextValue {
  const context = useContext(LanguageContext);
  if (!context) {
    throw new Error("useI18n must be used inside LanguageProvider");
  }
  return context;
}
