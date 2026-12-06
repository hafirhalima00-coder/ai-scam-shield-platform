"use client";

import { useSyncExternalStore } from "react";
import type { AnalysisReport } from "@/lib/analysis/types";
import { readHistory } from "@/lib/storage";

/**
 * Device-local history as an external store.
 *
 * localStorage is an external system, so `useSyncExternalStore` is the
 * hydration-safe way to read it: the server snapshot is empty, the client
 * snapshot is the real report list, and every write dispatches an event that
 * re-renders subscribers without a manual effect + setState pair.
 */

const EMPTY: AnalysisReport[] = [];

let snapshot: AnalysisReport[] | null = null;

function subscribe(onChange: () => void) {
  const handler = () => {
    snapshot = null;
    onChange();
  };
  window.addEventListener("ai-scam-shield:history", handler);
  window.addEventListener("storage", handler);
  return () => {
    window.removeEventListener("ai-scam-shield:history", handler);
    window.removeEventListener("storage", handler);
  };
}

function getSnapshot(): AnalysisReport[] {
  if (snapshot === null) snapshot = readHistory();
  return snapshot;
}

function getServerSnapshot(): AnalysisReport[] {
  return EMPTY;
}

export function useHistoryReports(): AnalysisReport[] {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}

/** A single saved report, reactive to history changes. */
export function useScanReport(id: string | undefined): {
  hydrated: boolean;
  report: AnalysisReport | null;
} {
  const hydrated = useHydrated();
  const reports = useHistoryReports();
  return {
    hydrated,
    report: id ? (reports.find((item) => item.id === id) ?? null) : null,
  };
}

function noopSubscribe() {
  return () => {};
}

/** False during SSR and the hydration render, true once mounted on the client. */
export function useHydrated(): boolean {
  return useSyncExternalStore(
    noopSubscribe,
    () => true,
    () => false,
  );
}
