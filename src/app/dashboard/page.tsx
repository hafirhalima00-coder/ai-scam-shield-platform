"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  Activity,
  ArrowRight,
  BarChart3,
  BrainCircuit,
  Database,
  Gauge,
  GraduationCap,
  Languages,
  Loader2,
  RefreshCw,
  ScanSearch,
  ShieldAlert,
  Timer,
  Wifi,
  WifiOff,
} from "lucide-react";
import { RiskBadge } from "@/components/risk";
import { useI18n } from "@/lib/i18n/provider";
import { historyStats } from "@/lib/storage";
import { useHistoryReports } from "@/lib/use-history";
import { cn, formatDate, formatNumber, truncate } from "@/lib/utils";

interface DashboardStatus {
  configured: boolean;
  enabled: boolean;
  host: string;
  model: string;
  connectivity: {
    state: "ok" | "degraded" | "unreachable" | "not_configured";
    latencyMs?: number;
    code?: string;
    checkedAt: string;
  };
  models: { id: string; displayName: string }[];
  dataset: {
    id: string;
    name?: string;
    status?: string;
    rowCount?: number;
    createdAt?: string;
  } | null;
  datasetQuality: {
    status: string;
    gradeBefore?: string;
    gradeAfter?: string;
    scoreBefore?: number;
    scoreAfter?: number;
    improvementPercent?: number;
    percentileAfter?: number;
  } | null;
  training: {
    id: string;
    status?: string;
    model?: string;
    bestWinRate?: number;
    iterations?: number;
    maxIterations?: number;
    downloadAvailable?: boolean;
    createdAt?: string;
    completedAt?: string;
  } | null;
  classifier: {
    calls: number;
    successes: number;
    failures: number;
    lastLatencyMs?: number;
    lastErrorCode?: string;
    lastSuccessAt?: string;
    circuit: "open" | "closed";
  };
  lastSyncedAt: string | null;
  cached: boolean;
}

const CONNECTIVITY_KEY = {
  ok: "aiConnected",
  degraded: "aiDegraded",
  unreachable: "aiUnreachable",
  not_configured: "aiNotConfigured",
} as const;

const CONNECTIVITY_TONE = {
  ok: "text-emerald-soft border-emerald/25 bg-emerald/10",
  degraded: "text-amber border-amber/25 bg-amber/10",
  unreachable: "text-rose border-rose/25 bg-rose/10",
  not_configured: "text-faint border-line bg-void/40",
} as const;

function StatCard({
  icon: Icon,
  label,
  value,
  sub,
}: {
  icon: typeof Gauge;
  label: string;
  value: string;
  sub?: string;
}) {
  return (
    <div className="panel rounded-xl p-4">
      <div className="flex items-center justify-between">
        <p className="eyebrow">{label}</p>
        <Icon className="size-4 text-faint" aria-hidden />
      </div>
      <p className="mt-2 text-2xl font-semibold text-ink">{value}</p>
      {sub && <p className="mt-1 text-[11px] text-faint">{sub}</p>}
    </div>
  );
}

async function fetchStatus(force: boolean): Promise<DashboardStatus> {
  const response = await fetch(
    `/api/adaption/status${force ? "?refresh=1" : ""}`,
    { cache: "no-store" },
  );
  if (!response.ok) throw new Error("status_failed");
  return (await response.json()) as DashboardStatus;
}

export default function DashboardPage() {
  const { t, lang } = useI18n();
  const reports = useHistoryReports();
  const [status, setStatus] = useState<DashboardStatus | null>(null);
  const [statusError, setStatusError] = useState(false);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    let active = true;
    fetchStatus(false)
      .then((data) => {
        if (!active) return;
        setStatus(data);
        setStatusError(false);
      })
      .catch(() => {
        if (active) setStatusError(true);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const refreshStatus = () => {
    setRefreshing(true);
    fetchStatus(true)
      .then((data) => {
        setStatus(data);
        setStatusError(false);
      })
      .catch(() => setStatusError(true))
      .finally(() => setRefreshing(false));
  };

  const stats = historyStats(reports);
  const recent = reports.slice(0, 5);
  const connectivity = status?.connectivity.state ?? "not_configured";
  const activeModel =
    status?.models.find((model) => model.id === status.model)?.displayName ??
    status?.model;

  return (
    <div className="container-shell py-12 md:py-16">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="eyebrow flex items-center gap-2">
            <span className="inline-block h-px w-6 bg-cyan/50" aria-hidden />
            {t("navDashboard")}
          </p>
          <h1 className="display-tight mt-4 text-3xl font-semibold sm:text-4xl">
            {t("dashTitle")}
          </h1>
          <p className="mt-3 max-w-2xl text-muted">{t("dashSub")}</p>
        </div>
        <Link href="/scan" className="btn btn-primary">
          <ScanSearch className="size-4" aria-hidden />
          {t("ctaScan")}
        </Link>
      </div>

      {/* Local activity */}
      <section className="mt-9">
        <div className="flex items-end justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold">{t("localTitle")}</h2>
            <p className="mt-1 text-xs text-faint">{t("localSub")}</p>
          </div>
          <Link
            href="/history"
            className="inline-flex items-center gap-1.5 text-xs text-cyan-soft hover:text-cyan"
          >
            {t("navHistory")}
            <ArrowRight className="size-3.5 rtl:rotate-180" aria-hidden />
          </Link>
        </div>

        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <StatCard
            icon={Gauge}
            label={t("statScans")}
            value={formatNumber(stats.total, lang)}
          />
          <StatCard
            icon={ShieldAlert}
            label={t("statHigh")}
            value={formatNumber(stats.highRisk, lang)}
          />
          <StatCard
            icon={Languages}
            label={t("statLangs")}
            value={formatNumber(stats.languages.length, lang)}
            sub={stats.languages.map((item) => item.toUpperCase()).join(" · ")}
          />
          <StatCard
            icon={Timer}
            label={t("statLast")}
            value={
              stats.lastScan
                ? formatDate(stats.lastScan, lang)
                : t("noData")
            }
          />
        </div>

        <div className="panel mt-4 rounded-xl">
          <div className="flex items-center justify-between border-b border-line px-4 py-3">
            <h3 className="text-sm font-medium">{t("recentTitle")}</h3>
            <span className="chip">{reports.length}</span>
          </div>
          {recent.length === 0 ? (
            <p className="px-4 py-6 text-sm text-faint">{t("noScans")}</p>
          ) : (
            <ul>
              {recent.map((report) => (
                <li
                  key={report.id}
                  className="border-b border-line last:border-0"
                >
                  <Link
                    href={`/results/${report.id}`}
                    className="flex items-center gap-3 px-4 py-3 transition-colors hover:bg-white/[0.02]"
                  >
                    <RiskBadge level={report.risk.level} />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm text-muted">
                        {truncate(report.summary, 110)}
                      </span>
                      <span className="mt-0.5 block font-mono text-[10px] text-faint">
                        {formatDate(report.createdAt, lang, true)} ·{" "}
                        {report.risk.score}/100
                      </span>
                    </span>
                    <ArrowRight
                      className="size-4 shrink-0 text-faint rtl:rotate-180"
                      aria-hidden
                    />
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>

      {/* AI intelligence */}
      <section className="mt-12">
        <div className="glass rounded-2xl p-5 sm:p-6">
          <div className="flex flex-wrap items-start justify-between gap-4 border-b border-line pb-5">
            <div>
              <h2 className="flex items-center gap-2 text-lg font-semibold">
                <BrainCircuit className="size-5 text-violet-300" aria-hidden />
                {t("aiTitle")}
              </h2>
              <p className="mt-1 max-w-2xl text-xs leading-relaxed text-faint">
                {t("aiSub")}
              </p>
            </div>
            <div className="flex items-center gap-2">
              {status?.cached && (
                <span className="chip">{t("aiCached")}</span>
              )}
              <span
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-medium",
                  CONNECTIVITY_TONE[connectivity],
                )}
              >
                {connectivity === "ok" ? (
                  <Wifi className="size-3.5" aria-hidden />
                ) : (
                  <WifiOff className="size-3.5" aria-hidden />
                )}
                {t(CONNECTIVITY_KEY[connectivity])}
              </span>
              <button
                type="button"
                onClick={refreshStatus}
                className="btn btn-secondary !px-3 !py-2 text-xs"
                disabled={refreshing}
              >
                {refreshing ? (
                  <Loader2 className="size-3.5 animate-spin" aria-hidden />
                ) : (
                  <RefreshCw className="size-3.5" aria-hidden />
                )}
                {t("aiRefresh")}
              </button>
            </div>
          </div>

          {loading ? (
            <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {[0, 1, 2, 3, 4, 5].map((item) => (
                <div key={item} className="skeleton h-32 rounded-xl" />
              ))}
            </div>
          ) : statusError ? (
            <p className="mt-6 rounded-lg border border-rose/25 bg-rose/10 p-3 text-sm text-rose">
              {t("aiUnavailable")}
            </p>
          ) : status ? (
            <>
              {!status.configured && (
                <p className="mt-5 rounded-lg border border-amber/25 bg-amber/10 p-3 text-sm text-amber">
                  {t("adaptionNotConfigured")} — ADAPTION_API_KEY
                </p>
              )}

              <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {/* Connectivity */}
                <div className="panel-inset rounded-xl p-4">
                  <div className="flex items-center justify-between">
                    <p className="eyebrow">{t("aiConnectivity")}</p>
                    <Activity className="size-4 text-faint" aria-hidden />
                  </div>
                  <p className="mt-2 text-sm font-medium text-ink">
                    {t(CONNECTIVITY_KEY[connectivity])}
                  </p>
                  <dl className="mt-2 space-y-1 text-[11px] text-faint">
                    <div className="flex justify-between gap-2">
                      <dt>{t("aiHost")}</dt>
                      <dd className="truncate font-mono">{status.host}</dd>
                    </div>
                    <div className="flex justify-between gap-2">
                      <dt>{t("aiLatency")}</dt>
                      <dd className="font-mono">
                        {status.connectivity.latencyMs !== undefined
                          ? `${status.connectivity.latencyMs} ms`
                          : "—"}
                      </dd>
                    </div>
                    {status.connectivity.code && (
                      <div className="flex justify-between gap-2">
                        <dt>Code</dt>
                        <dd className="font-mono text-rose">
                          {status.connectivity.code}
                        </dd>
                      </div>
                    )}
                  </dl>
                </div>

                {/* Model */}
                <div className="panel-inset rounded-xl p-4">
                  <div className="flex items-center justify-between">
                    <p className="eyebrow">{t("aiModel")}</p>
                    <BrainCircuit className="size-4 text-faint" aria-hidden />
                  </div>
                  <p className="mt-2 truncate font-mono text-sm text-ink">
                    {activeModel || status.model}
                  </p>
                  <dl className="mt-2 space-y-1 text-[11px] text-faint">
                    <div className="flex justify-between gap-2">
                      <dt>{t("aiProvider")}</dt>
                      <dd>Adaption</dd>
                    </div>
                    <div className="flex justify-between gap-2">
                      <dt>{t("aiCircuit")}</dt>
                      <dd
                        className={cn(
                          "font-mono",
                          status.classifier.circuit === "open"
                            ? "text-rose"
                            : "text-emerald-soft",
                        )}
                      >
                        {status.classifier.circuit === "open"
                          ? t("aiOpen")
                          : t("aiClosed")}
                      </dd>
                    </div>
                    <div className="flex justify-between gap-2">
                      <dt>{t("aiCalls")}</dt>
                      <dd className="font-mono">
                        {formatNumber(status.classifier.calls, lang)}
                      </dd>
                    </div>
                    <div className="flex justify-between gap-2">
                      <dt>{t("aiSuccess")}</dt>
                      <dd className="font-mono text-emerald-soft">
                        {formatNumber(status.classifier.successes, lang)}
                      </dd>
                    </div>
                    <div className="flex justify-between gap-2">
                      <dt>{t("aiFailures")}</dt>
                      <dd className="font-mono text-rose">
                        {formatNumber(status.classifier.failures, lang)}
                      </dd>
                    </div>
                  </dl>
                </div>

                {/* Dataset */}
                <div className="panel-inset rounded-xl p-4">
                  <div className="flex items-center justify-between">
                    <p className="eyebrow">{t("aiDataset")}</p>
                    <Database className="size-4 text-faint" aria-hidden />
                  </div>
                  {status.dataset ? (
                    <>
                      <p className="mt-2 truncate text-sm font-medium text-ink">
                        {status.dataset.name ?? status.dataset.id}
                      </p>
                      <dl className="mt-2 space-y-1 text-[11px] text-faint">
                        <div className="flex justify-between gap-2">
                          <dt>{t("aiRows")}</dt>
                          <dd className="font-mono">
                            {status.dataset.rowCount !== undefined
                              ? formatNumber(status.dataset.rowCount, lang)
                              : "—"}
                          </dd>
                        </div>
                        <div className="flex justify-between gap-2">
                          <dt>{t("aiStatus")}</dt>
                          <dd className="font-mono">
                            {status.dataset.status ?? "—"}
                          </dd>
                        </div>
                        <div className="flex justify-between gap-2">
                          <dt>ID</dt>
                          <dd className="max-w-[60%] truncate font-mono">
                            {status.dataset.id}
                          </dd>
                        </div>
                      </dl>
                    </>
                  ) : (
                    <p className="mt-3 text-xs text-faint">{t("aiNoDataset")}</p>
                  )}
                </div>

                {/* Quality */}
                <div className="panel-inset rounded-xl p-4">
                  <div className="flex items-center justify-between">
                    <p className="eyebrow">{t("aiQuality")}</p>
                    <BarChart3 className="size-4 text-faint" aria-hidden />
                  </div>
                  {status.datasetQuality ? (
                    <dl className="mt-2 space-y-1 text-[11px] text-faint">
                      <div className="flex justify-between gap-2">
                        <dt>{t("aiGrade")}</dt>
                        <dd className="font-mono text-ink">
                          {status.datasetQuality.gradeBefore ?? "—"} →{" "}
                          {status.datasetQuality.gradeAfter ?? "—"}
                        </dd>
                      </div>
                      <div className="flex justify-between gap-2">
                        <dt>{t("aiScore")}</dt>
                        <dd className="font-mono">
                          {status.datasetQuality.scoreBefore ?? "—"} →{" "}
                          {status.datasetQuality.scoreAfter ?? "—"}
                        </dd>
                      </div>
                      <div className="flex justify-between gap-2">
                        <dt>{t("aiImprovement")}</dt>
                        <dd className="font-mono">
                          {status.datasetQuality.improvementPercent !== undefined
                            ? `${status.datasetQuality.improvementPercent}%`
                            : "—"}
                        </dd>
                      </div>
                      <div className="flex justify-between gap-2">
                        <dt>{t("aiPercentile")}</dt>
                        <dd className="font-mono">
                          {status.datasetQuality.percentileAfter !== undefined
                            ? status.datasetQuality.percentileAfter
                            : "—"}
                        </dd>
                      </div>
                    </dl>
                  ) : (
                    <p className="mt-3 text-xs text-faint">{t("aiNoEval")}</p>
                  )}
                </div>

                {/* Training */}
                <div className="panel-inset rounded-xl p-4">
                  <div className="flex items-center justify-between">
                    <p className="eyebrow">{t("aiTraining")}</p>
                    <GraduationCap className="size-4 text-faint" aria-hidden />
                  </div>
                  {status.training ? (
                    <dl className="mt-2 space-y-1 text-[11px] text-faint">
                      <div className="flex justify-between gap-2">
                        <dt>{t("aiTrainingStatus")}</dt>
                        <dd className="font-mono text-ink">
                          {status.training.status ?? "—"}
                        </dd>
                      </div>
                      <div className="flex justify-between gap-2">
                        <dt>{t("aiWinRate")}</dt>
                        <dd className="font-mono">
                          {status.training.bestWinRate !== undefined
                            ? `${Math.round(status.training.bestWinRate * 100)}%`
                            : "—"}
                        </dd>
                      </div>
                      <div className="flex justify-between gap-2">
                        <dt>{t("aiIterations")}</dt>
                        <dd className="font-mono">
                          {status.training.iterations ?? "—"}
                          {status.training.maxIterations
                            ? ` / ${status.training.maxIterations}`
                            : ""}
                        </dd>
                      </div>
                      <div className="flex justify-between gap-2">
                        <dt>{t("aiModel")}</dt>
                        <dd className="max-w-[60%] truncate font-mono">
                          {status.training.model ?? "—"}
                        </dd>
                      </div>
                    </dl>
                  ) : (
                    <p className="mt-3 text-xs text-faint">{t("aiNoTraining")}</p>
                  )}
                </div>

                {/* Models */}
                <div className="panel-inset rounded-xl p-4">
                  <div className="flex items-center justify-between">
                    <p className="eyebrow">{t("aiModels")}</p>
                    <Gauge className="size-4 text-faint" aria-hidden />
                  </div>
                  {status.models.length === 0 ? (
                    <p className="mt-3 text-xs text-faint">{t("noData")}</p>
                  ) : (
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {status.models.slice(0, 6).map((model) => (
                        <span
                          key={model.id}
                          className={cn(
                            "rounded-md border px-1.5 py-0.5 font-mono text-[10px]",
                            model.id === status.model
                              ? "border-cyan/30 bg-cyan/10 text-cyan-soft"
                              : "border-line text-faint",
                          )}
                        >
                          {model.id}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              <div className="mt-4 flex flex-col gap-1 border-t border-line pt-3 text-[11px] text-faint sm:flex-row sm:items-center sm:justify-between">
                <p>
                  {t("aiLastSync")}:{" "}
                  <span className="font-mono">
                    {status.lastSyncedAt
                      ? formatDate(status.lastSyncedAt, lang, true)
                      : t("aiNever")}
                  </span>
                </p>
                <p className="max-w-xl text-end text-faint">{t("aiRealNote")}</p>
              </div>
            </>
          ) : null}
        </div>
      </section>
    </div>
  );
}
