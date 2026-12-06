import type { AnalysisReport, Lang } from "@/lib/analysis/types";

const HISTORY_KEY = "ai-scam-shield.history.v1";
const MAX_REPORTS = 50;

export interface HistoryStats {
  total: number;
  highRisk: number;
  languages: Lang[];
  lastScan?: string;
}

function isReport(value: unknown): value is AnalysisReport {
  if (!value || typeof value !== "object") return false;
  const candidate = value as Partial<AnalysisReport>;
  return (
    typeof candidate.id === "string" &&
    typeof candidate.createdAt === "string" &&
    Boolean(candidate.risk) &&
    typeof candidate.risk?.score === "number" &&
    Array.isArray(candidate.findings)
  );
}

export function readHistory(): AnalysisReport[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(HISTORY_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter(isReport)
      .sort(
        (a, b) =>
          new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
      )
      .slice(0, MAX_REPORTS);
  } catch {
    return [];
  }
}

function writeHistory(reports: AnalysisReport[]) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(
      HISTORY_KEY,
      JSON.stringify(reports.slice(0, MAX_REPORTS)),
    );
    window.dispatchEvent(new Event("ai-scam-shield:history"));
  } catch {
    // Quota or privacy mode: the report remains visible in the current route.
  }
}

export function saveScan(report: AnalysisReport) {
  const existing = readHistory().filter((item) => item.id !== report.id);
  writeHistory([report, ...existing]);
}

export function getScan(id: string): AnalysisReport | undefined {
  return readHistory().find((report) => report.id === id);
}

export function removeScan(id: string) {
  writeHistory(readHistory().filter((report) => report.id !== id));
}

export function clearHistory() {
  writeHistory([]);
}

export function historyStats(reports: AnalysisReport[]): HistoryStats {
  const languages = Array.from(new Set(reports.map((report) => report.language)));
  return {
    total: reports.length,
    highRisk: reports.filter(
      (report) => report.risk.level === "high" || report.risk.level === "critical",
    ).length,
    languages,
    lastScan: reports[0]?.createdAt,
  };
}

export const HISTORY_STORAGE_KEY = HISTORY_KEY;
