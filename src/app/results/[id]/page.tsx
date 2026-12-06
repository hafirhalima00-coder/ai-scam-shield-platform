"use client";

import { useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import {
  AlertTriangle,
  ArrowLeft,
  BadgeCheck,
  Braces,
  CheckCircle2,
  ChevronDown,
  ClipboardCheck,
  Copy,
  Download,
  FileWarning,
  Info,
  Lock,
  Printer,
  ScanSearch,
  ShieldAlert,
  Sparkles,
  Trash2,
  XCircle,
} from "lucide-react";
import type {
  AnalysisReport,
  RiskLevel,
} from "@/lib/analysis/types";
import { EvidenceBadge, LEVEL_TONE, RiskBadge, ScoreGauge } from "@/components/risk";
import { useI18n } from "@/lib/i18n/provider";
import { removeScan } from "@/lib/storage";
import { useScanReport } from "@/lib/use-history";
import { cn, formatDate } from "@/lib/utils";

const TYPE_KEY = {
  message: "typeMessage",
  email: "typeEmail",
  url: "typeUrl",
  offer: "typeOffer",
  job: "typeJob",
  investment: "typeInvestment",
  payment: "typePayment",
  social: "typeSocial",
} as const;

const CHANNEL_KEY = {
  sms: "channelSms",
  whatsapp: "channelWhatsapp",
  email: "channelEmail",
  web: "channelWeb",
  social: "channelSocial",
  other: "channelOther",
} as const;

const CHECK_KEY = {
  match: "checkMatch",
  clean: "checkClean",
  not_configured: "checkNotConfigured",
  unavailable: "checkUnavailable",
  error: "checkError",
  skipped: "checkSkipped",
} as const;

const CHECK_TONE = {
  match: "text-rose",
  clean: "text-emerald-soft",
  not_configured: "text-faint",
  unavailable: "text-faint",
  error: "text-rose",
  skipped: "text-faint",
} as const;

const PRIORITY_KEY = {
  immediate: "priorityImmediate",
  recommended: "priorityRecommended",
  if_compromised: "priorityIfCompromised",
} as const;

const PRIORITY_TONE = {
  immediate: "border-rose/30 bg-rose/10 text-rose",
  recommended: "border-cyan/25 bg-cyan/10 text-cyan-soft",
  if_compromised: "border-amber/25 bg-amber/10 text-amber",
} as const;

const AGREEMENT_KEY = {
  agree: "agreeAgree",
  partial: "agreePartial",
  disagree: "agreeDisagree",
  insufficient: "agreeInsufficient",
} as const;

function HighlightedContent({
  text,
  phrases,
}: {
  text: string;
  phrases: AnalysisReport["phrases"];
}) {
  const sorted = [...phrases].sort((a, b) => a.start - b.start);
  const nodes: React.ReactNode[] = [];
  let cursor = 0;

  sorted.forEach((phrase, index) => {
    if (phrase.start < cursor || phrase.start >= text.length) return;
    const end = Math.min(phrase.end, text.length);
    if (phrase.start > cursor) nodes.push(text.slice(cursor, phrase.start));
    nodes.push(
      <mark
        key={`${phrase.indicatorId}-${index}`}
        className="highlight-mark"
        data-severity={phrase.severity}
        title={phrase.indicatorId}
      >
        {text.slice(phrase.start, end)}
      </mark>,
    );
    cursor = end;
  });
  if (cursor < text.length) nodes.push(text.slice(cursor));

  return (
    <p className="whitespace-pre-wrap break-words font-mono text-xs leading-relaxed text-muted">
      {nodes}
    </p>
  );
}

function adaptionStatusKey(status: string) {
  switch (status) {
    case "used":
      return "adaptionUsed" as const;
    case "rejected":
      return "adaptionRejected" as const;
    case "not_configured":
      return "adaptionNotConfigured" as const;
    case "disabled":
      return "adaptionDisabled" as const;
    default:
      return "adaptionUnavailable" as const;
  }
}

export default function ResultPage() {
  const { t, lang } = useI18n();
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const [copied, setCopied] = useState(false);

  const id = Array.isArray(params?.id) ? params.id[0] : params?.id;

  const { hydrated, report } = useScanReport(id);

  if (!hydrated) {
    return (
      <div className="container-shell py-16">
        <div className="skeleton h-10 w-56 rounded-lg" />
        <div className="skeleton mt-6 h-72 rounded-2xl" />
      </div>
    );
  }

  if (!report) {
    return (
      <div className="container-shell flex min-h-[60vh] flex-col items-start justify-center py-16">
        <span className="grid size-12 place-items-center rounded-xl border border-line bg-panel">
          <FileWarning className="size-5 text-amber" aria-hidden />
        </span>
        <h1 className="display-tight mt-5 text-3xl font-semibold">
          {t("resultMissing")}
        </h1>
        <p className="mt-3 max-w-xl text-sm leading-relaxed text-muted">
          {t("resultMissingText")}
        </p>
        <div className="mt-6 flex gap-3">
          <Link href="/scan" className="btn btn-primary">
            <ScanSearch className="size-4" aria-hidden />
            {t("ctaScan")}
          </Link>
          <Link href="/history" className="btn btn-secondary">
            {t("navHistory")}
          </Link>
        </div>
      </div>
    );
  }

  const { risk, adaption } = report;
  const tone = LEVEL_TONE[risk.level as RiskLevel];
  const actionsByPriority = {
    immediate: report.actions.filter((action) => action.priority === "immediate"),
    recommended: report.actions.filter(
      (action) => action.priority === "recommended",
    ),
    if_compromised: report.actions.filter(
      (action) => action.priority === "if_compromised",
    ),
  };
  const orderedActions = [
    ...actionsByPriority.immediate,
    ...actionsByPriority.recommended,
    ...actionsByPriority.if_compromised,
  ];

  const copySummary = async () => {
    const text = [
      `${t("scoreLabel")}: ${risk.score}/100 — ${t(
        (`level${risk.level[0].toUpperCase()}${risk.level.slice(1)}`) as
          | "levelLow"
          | "levelMedium"
          | "levelHigh"
          | "levelCritical",
      )}`,
      `${t("summaryLabel")}: ${report.summary}`,
      `${t("actionsLabel")}: ${orderedActions.map((a) => a.title).join("; ")}`,
    ].join("\n");
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard can be blocked; the button simply does nothing visible.
    }
  };

  const downloadJson = () => {
    const blob = new Blob([JSON.stringify(report, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `ai-scam-shield-${report.id.slice(0, 8)}.json`;
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    URL.revokeObjectURL(url);
  };

  const deleteReport = () => {
    if (!window.confirm(`${t("deleteThis")}?`)) return;
    removeScan(report.id);
    router.push("/history");
  };

  return (
    <div className="container-shell py-10 md:py-14">
      {/* Toolbar */}
      <div className="no-print flex flex-wrap items-center justify-between gap-3">
        <Link
          href="/scan"
          className="inline-flex items-center gap-2 text-sm text-muted hover:text-ink"
        >
          <ArrowLeft className="size-4 rtl:rotate-180" aria-hidden />
          {t("navScan")}
        </Link>
        <div className="flex flex-wrap items-center gap-2">
          <button type="button" onClick={copySummary} className="btn btn-secondary !px-3 !py-2 text-xs">
            {copied ? (
              <CheckCircle2 className="size-3.5 text-emerald" aria-hidden />
            ) : (
              <Copy className="size-3.5" aria-hidden />
            )}
            {copied ? t("copied") : t("copy")}
          </button>
          <button type="button" onClick={downloadJson} className="btn btn-secondary !px-3 !py-2 text-xs">
            <Download className="size-3.5" aria-hidden />
            {t("download")}
          </button>
          <button type="button" onClick={() => window.print()} className="btn btn-secondary !px-3 !py-2 text-xs">
            <Printer className="size-3.5" aria-hidden />
            {t("print")}
          </button>
          <button
            type="button"
            onClick={deleteReport}
            className="btn btn-danger !px-3 !py-2 text-xs"
          >
            <Trash2 className="size-3.5" aria-hidden />
            {t("delete")}
          </button>
        </div>
      </div>

      {/* Summary */}
      <section className="panel mt-5 overflow-hidden rounded-2xl">
        <div
          className="h-1 w-full"
          style={{
            background: `linear-gradient(90deg, ${tone.stroke}, transparent 65%)`,
          }}
          aria-hidden
        />
        <div className="grid gap-6 p-5 sm:p-7 lg:grid-cols-[auto_1fr] lg:items-center">
          <div className="flex justify-center lg:justify-start">
            <ScoreGauge score={risk.score} level={risk.level} size={184} />
          </div>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <RiskBadge level={risk.level} />
              <span className="chip">{risk.categoryLabel}</span>
              <span className="chip">{t(TYPE_KEY[report.contentType])}</span>
              {report.input.channel && report.input.channel !== report.contentType && (
                <span className="chip">{t(CHANNEL_KEY[report.input.channel])}</span>
              )}
              <span className="chip font-mono uppercase">{report.language}</span>
            </div>
            <h1 className="display-tight mt-4 text-2xl font-semibold sm:text-3xl">
              {t("summaryLabel")}
            </h1>
            <p className="pretty mt-2 text-sm leading-relaxed text-muted">
              {report.summary}
            </p>
            <div className="mt-5 grid gap-3 sm:grid-cols-2">
              <div className="rounded-lg border border-line bg-void/40 p-3">
                <p className="eyebrow">{t("confidenceLabel")}</p>
                <p className="mt-1 text-sm font-medium text-ink">
                  {report.risk.confidence.label}
                </p>
                <p className="mt-1 text-xs leading-relaxed text-faint">
                  {report.risk.confidence.reason}
                </p>
              </div>
              <div className="rounded-lg border border-line bg-void/40 p-3">
                <p className="eyebrow">{t("computedOn")}</p>
                <p className="mt-1 text-sm font-medium text-ink">
                  {formatDate(report.createdAt, lang, true)}
                </p>
                <p className="mt-1 flex items-center gap-1.5 text-xs text-faint">
                  <Lock className="size-3" aria-hidden />
                  {t("shareNote")}
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      <div className="mt-6 grid gap-6 lg:grid-cols-[1.55fr_0.75fr] lg:items-start">
        <div className="space-y-6">
          {/* Explanation */}
          <section className="panel rounded-2xl p-5 sm:p-7">
            <h2 className="flex items-center gap-2 text-sm font-semibold uppercase tracking-wider text-ink">
              <Info className="size-4 text-cyan-soft" aria-hidden />
              {t("explainLabel")}
            </h2>
            <p className="pretty mt-3 whitespace-pre-wrap text-sm leading-relaxed text-muted">
              {report.explanation}
            </p>
          </section>

          {/* Adaption */}
          {adaption && (
            <section className="panel rounded-2xl p-5 sm:p-7">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h2 className="flex items-center gap-2 text-sm font-semibold uppercase tracking-wider text-ink">
                    <Sparkles className="size-4 text-violet-300" aria-hidden />
                    {t("adaptionLabel")}
                  </h2>
                  <p className="mt-1 text-xs text-faint">{t("adaptionNote")}</p>
                </div>
                <span
                  className={cn(
                    "chip",
                    adaption.status === "used"
                      ? "border-violet-400/30 bg-violet-400/10 text-violet-300"
                      : "border-line text-faint",
                  )}
                >
                  {t(adaptionStatusKey(adaption.status))}
                </span>
              </div>

              {adaption.status === "used" ? (
                <div className="mt-4 space-y-4">
                  <div className="grid gap-2 sm:grid-cols-3">
                    <div className="rounded-lg border border-line bg-void/40 p-3">
                      <p className="eyebrow">{t("adaptionVerdict")}</p>
                      <p className="mt-1 text-sm font-medium text-ink">
                        {adaption.classification} · {adaption.severity}
                      </p>
                    </div>
                    <div className="rounded-lg border border-line bg-void/40 p-3">
                      <p className="eyebrow">{t("confidenceLabel")}</p>
                      <p className="mt-1 text-sm font-medium text-ink">
                        {Math.round((adaption.confidence ?? 0) * 100)}%
                      </p>
                    </div>
                    <div className="rounded-lg border border-line bg-void/40 p-3">
                      <p className="eyebrow">{t("scoreShift")}</p>
                      <p className="mt-1 text-sm font-medium text-ink">
                        {adaption.scoreBefore} → {adaption.scoreAfter}
                      </p>
                    </div>
                  </div>

                  <p className="text-xs text-muted">
                    <span className="font-medium text-ink">
                      {t(AGREEMENT_KEY[adaption.agreement])}
                    </span>
                    {" — "}
                    {adaption.note}
                  </p>

                  {adaption.rationale && (
                    <div className="rounded-lg border border-violet-400/20 bg-violet-400/5 p-3">
                      <p className="eyebrow">Rationale</p>
                      <p className="mt-1 text-sm leading-relaxed text-muted">
                        {adaption.rationale}
                      </p>
                    </div>
                  )}

                  {adaption.protectiveAction && (
                    <div className="rounded-lg border border-emerald/20 bg-emerald/5 p-3">
                      <p className="eyebrow">Protective action</p>
                      <p className="mt-1 text-sm leading-relaxed text-muted">
                        {adaption.protectiveAction}
                      </p>
                    </div>
                  )}

                  {adaption.appliedIndicators.length > 0 && (
                    <div>
                      <p className="eyebrow">
                        {t("adaptionApplied")} ({adaption.appliedIndicators.length})
                      </p>
                      <ul className="mt-2 space-y-2">
                        {adaption.appliedIndicators.map((item) => (
                          <li
                            key={item.id}
                            className="rounded-lg border border-line bg-void/40 p-3"
                          >
                            <p className="text-xs font-medium text-ink">
                              {item.label}
                            </p>
                            <p className="mt-1 font-mono text-[11px] text-muted">
                              “{item.quote}”
                            </p>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}

                  <div className="flex flex-wrap gap-x-6 gap-y-1 border-t border-line pt-3 text-[11px] text-faint">
                    <span>
                      {t("adaptionModel")}:{" "}
                      <span className="font-mono">{adaption.model ?? "—"}</span>
                    </span>
                    <span>
                      {t("adaptionLatency")}:{" "}
                      <span className="font-mono">{adaption.latencyMs ?? 0} ms</span>
                    </span>
                    <span>
                      {t("adaptionRejectedCount")}:{" "}
                      <span className="font-mono">{adaption.rejectedIndicators}</span>
                    </span>
                  </div>
                </div>
              ) : (
                <p className="mt-4 rounded-lg border border-line bg-void/40 p-3 text-sm text-muted">
                  {adaption.note}
                  {adaption.code && (
                    <span className="ms-2 font-mono text-[11px] text-faint">
                      [{adaption.code}]
                    </span>
                  )}
                </p>
              )}
            </section>
          )}

          {/* Findings */}
          <section className="panel rounded-2xl p-5 sm:p-7">
            <div className="flex items-center justify-between gap-3">
              <h2 className="flex items-center gap-2 text-sm font-semibold uppercase tracking-wider text-ink">
                <ShieldAlert className="size-4 text-orange" aria-hidden />
                {t("findingsLabel")}
              </h2>
              <span className="chip">{report.findings.length}</span>
            </div>

            {report.findings.length === 0 ? (
              <p className="mt-4 rounded-lg border border-line bg-void/40 p-4 text-sm text-muted">
                {t("findingsNone")}
              </p>
            ) : (
              <ul className="mt-4 divide-y divide-line">
                {report.findings.map((finding) => (
                  <li key={finding.id} className="py-4 first:pt-0 last:pb-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={cn(
                          "inline-flex rounded-full border px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider",
                          LEVEL_TONE[finding.severity].bg,
                          LEVEL_TONE[finding.severity].border,
                          LEVEL_TONE[finding.severity].text,
                        )}
                      >
                        {t(
                          (`level${finding.severity[0].toUpperCase()}${finding.severity.slice(1)}`) as
                            | "levelLow"
                            | "levelMedium"
                            | "levelHigh"
                            | "levelCritical",
                        )}
                      </span>
                      <EvidenceBadge value={finding.evidenceClass} />
                      {finding.scoreContribution > 0 && (
                        <span className="font-mono text-[11px] text-faint">
                          +{finding.scoreContribution} {t("contribution")}
                        </span>
                      )}
                    </div>
                    <h3 className="mt-2 text-sm font-medium text-ink">
                      {finding.title}
                    </h3>
                    <p className="mt-1 text-sm leading-relaxed text-muted">
                      {finding.description}
                    </p>
                    {finding.evidence.length > 0 && (
                      <ul className="mt-2 space-y-1">
                        {finding.evidence.map((evidence, index) => (
                          <li
                            key={index}
                            className="rounded-md border border-line/70 bg-void/40 px-2.5 py-1.5 font-mono text-[11px] text-muted"
                          >
                            {evidence}
                          </li>
                        ))}
                      </ul>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </section>

          {/* Actions */}
          <section className="panel rounded-2xl p-5 sm:p-7">
            <h2 className="flex items-center gap-2 text-sm font-semibold uppercase tracking-wider text-ink">
              <ClipboardCheck className="size-4 text-emerald" aria-hidden />
              {t("actionsLabel")}
            </h2>
            <ol className="mt-4 space-y-3">
              {orderedActions.map((action, index) => (
                <li
                  key={action.id}
                  className="flex gap-3 rounded-lg border border-line bg-void/40 p-3.5"
                >
                  <span className="grid size-7 shrink-0 place-items-center rounded-md border border-line bg-panel font-mono text-[11px] text-faint">
                    {index + 1}
                  </span>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="text-sm font-medium text-ink">{action.title}</p>
                      <span
                        className={cn(
                          "rounded-full border px-2 py-0.5 text-[10px] font-medium uppercase tracking-wider",
                          PRIORITY_TONE[action.priority],
                        )}
                      >
                        {t(PRIORITY_KEY[action.priority])}
                      </span>
                    </div>
                    <p className="mt-1 text-sm leading-relaxed text-muted">
                      {action.description}
                    </p>
                  </div>
                </li>
              ))}
            </ol>
          </section>

          {/* Input */}
          <details className="panel group rounded-2xl p-5 sm:p-7">
            <summary className="flex cursor-pointer list-none items-center justify-between gap-3 text-sm font-semibold uppercase tracking-wider text-ink">
              <span className="flex items-center gap-2">
                <Braces className="size-4 text-cyan-soft" aria-hidden />
                {t("sourceInput")}
              </span>
              <ChevronDown className="size-4 text-faint transition-transform group-open:rotate-180" aria-hidden />
            </summary>
            <div className="mt-4 space-y-3">
              {(report.input.sender || report.input.subject) && (
                <dl className="grid gap-2 text-xs sm:grid-cols-2">
                  {report.input.sender && (
                    <div className="rounded-md border border-line bg-void/40 p-2.5">
                      <dt className="text-faint">{t("fieldSender")}</dt>
                      <dd className="mt-0.5 break-all text-ink">
                        {report.input.sender}
                      </dd>
                    </div>
                  )}
                  {report.input.subject && (
                    <div className="rounded-md border border-line bg-void/40 p-2.5">
                      <dt className="text-faint">{t("fieldSubject")}</dt>
                      <dd className="mt-0.5 break-words text-ink">
                        {report.input.subject}
                      </dd>
                    </div>
                  )}
                </dl>
              )}
              <div className="rounded-lg border border-line bg-void/50 p-3">
                <HighlightedContent
                  text={report.input.content}
                  phrases={report.phrases}
                />
              </div>
            </div>
          </details>
        </div>

        {/* Sidebar */}
        <aside className="space-y-6">
          {/* Phrases */}
          {report.phrases.length > 0 && (
            <section className="panel rounded-2xl p-5">
              <h2 className="text-sm font-semibold uppercase tracking-wider text-ink">
                {t("phrasesLabel")}
              </h2>
              <div className="mt-3 flex flex-wrap gap-1.5">
                {report.phrases.slice(0, 16).map((phrase, index) => (
                  <span
                    key={`${phrase.indicatorId}-${index}`}
                    className="highlight-mark text-[11px]"
                    data-severity={phrase.severity}
                  >
                    {phrase.text.trim()}
                  </span>
                ))}
              </div>
            </section>
          )}

          {/* Techniques */}
          <section className="panel rounded-2xl p-5">
            <h2 className="text-sm font-semibold uppercase tracking-wider text-ink">
              {t("techniquesLabel")}
            </h2>
            {report.techniques.length === 0 ? (
              <p className="mt-3 text-xs text-faint">{t("none")}</p>
            ) : (
              <ul className="mt-3 space-y-3">
                {report.techniques.map((technique) => (
                  <li key={technique.id} className="border-b border-line pb-3 last:border-0 last:pb-0">
                    <div className="flex items-start justify-between gap-2">
                      <p className="text-xs font-medium text-ink">
                        {technique.name}
                      </p>
                      <EvidenceBadge value={technique.evidenceClass} />
                    </div>
                    <p className="mt-1 text-xs leading-relaxed text-muted">
                      {technique.description}
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </section>

          {/* Technical checks */}
          <section className="panel rounded-2xl p-5">
            <h2 className="text-sm font-semibold uppercase tracking-wider text-ink">
              {t("checksLabel")}
            </h2>
            <ul className="mt-3 space-y-2">
              {report.engine.checks.map((check) => (
                <li
                  key={check.id}
                  className="rounded-lg border border-line bg-void/40 p-2.5"
                >
                  <div className="flex items-start justify-between gap-2">
                    <p className="text-xs font-medium text-ink">{check.name}</p>
                    <span
                      className={cn(
                        "shrink-0 text-[10px] font-semibold uppercase tracking-wider",
                        CHECK_TONE[check.status],
                      )}
                    >
                      {t(CHECK_KEY[check.status])}
                    </span>
                  </div>
                  <p className="mt-1 text-[11px] leading-relaxed text-faint">
                    {check.detail}
                  </p>
                  <p className="mt-1 font-mono text-[10px] text-faint">
                    {check.provider}
                  </p>
                </li>
              ))}
            </ul>
          </section>

          {/* URL intel */}
          {report.urlIntel && (
            <section className="panel rounded-2xl p-5">
              <h2 className="flex items-center gap-2 text-sm font-semibold uppercase tracking-wider text-ink">
                <BadgeCheck className="size-4 text-cyan-soft" aria-hidden />
                {t("urlLabel")}
              </h2>
              {report.urlIntel.normalized && (
                <p className="mt-2 break-all rounded-md border border-line bg-void/40 p-2 font-mono text-[10px] text-muted">
                  {report.urlIntel.normalized}
                </p>
              )}
              <dl className="mt-3 space-y-1.5">
                {report.urlIntel.facts.map((fact) => (
                  <div
                    key={fact.label}
                    className="flex items-start justify-between gap-3 text-[11px]"
                  >
                    <dt className="shrink-0 text-faint">{fact.label}</dt>
                    <dd className="break-all text-end text-muted">{fact.value}</dd>
                  </div>
                ))}
              </dl>
              {report.urlIntel.registry?.ageDays !== undefined && (
                <p className="mt-3 border-t border-line pt-2 text-[11px] text-faint">
                  Domain age: {report.urlIntel.registry.ageDays} day(s)
                  {report.urlIntel.registry.registrar
                    ? ` · ${report.urlIntel.registry.registrar}`
                    : ""}
                </p>
              )}
            </section>
          )}

          {/* Limitations */}
          <section className="panel rounded-2xl p-5">
            <h2 className="flex items-center gap-2 text-sm font-semibold uppercase tracking-wider text-ink">
              <AlertTriangle className="size-4 text-amber" aria-hidden />
              {t("limitationsLabel")}
            </h2>
            <ul className="mt-3 space-y-2">
              {report.engine.limitations.map((limitation) => (
                <li
                  key={limitation}
                  className="flex gap-2 text-[11px] leading-relaxed text-faint"
                >
                  <XCircle className="mt-0.5 size-3 shrink-0" aria-hidden />
                  {limitation}
                </li>
              ))}
            </ul>
          </section>
        </aside>
      </div>
    </div>
  );
}
