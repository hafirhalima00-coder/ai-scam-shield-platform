"use client";

import { Suspense, useEffect, useMemo, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  FileText,
  Globe,
  Loader2,
  Lock,
  Mail,
  MessageSquare,
  ScanSearch,
  Sparkles,
  Wand2,
} from "lucide-react";
import {
  CHANNELS,
  CONTENT_TYPES,
  type AnalysisReport,
  type Channel,
  type ContentType,
  type Lang,
} from "@/lib/analysis/types";
import { SAMPLES, samplesFor } from "@/lib/analysis/samples";
import { useI18n } from "@/lib/i18n/provider";
import { saveScan } from "@/lib/storage";
import { cn } from "@/lib/utils";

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

const LANG_OPTIONS: { id: Lang; label: string }[] = [
  { id: "en", label: "English" },
  { id: "fr", label: "Français" },
  { id: "ar", label: "العربية" },
];

function Scanner() {
  const { t, lang } = useI18n();
  const router = useRouter();
  const searchParams = useSearchParams();
  const sampleId = searchParams.get("sample");
  const initialSample = useMemo(
    () => SAMPLES.find((item) => item.id === sampleId),
    [sampleId],
  );

  const [contentType, setContentType] = useState<ContentType>(initialSample?.contentType ?? "message");
  const [channel, setChannel] = useState<Channel | "">("");
  const [content, setContent] = useState(() => (initialSample ? initialSample.content[lang] : ""));
  const [sender, setSender] = useState(initialSample?.sender ?? "");
  const [subject, setSubject] = useState(initialSample?.subject ?? "");
  const [analysisLang, setAnalysisLang] = useState<Lang>(lang);
  const [langTouched, setLangTouched] = useState(Boolean(initialSample));
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [step, setStep] = useState(0);
  const topRef = useRef<HTMLDivElement>(null);

  const effectiveLang = langTouched ? analysisLang : lang;

  useEffect(() => {
    if (!submitting) return;
    const timer = window.setInterval(() => {
      setStep((value) => Math.min(2, value + 1));
    }, 1400);
    return () => window.clearInterval(timer);
  }, [submitting]);

  const samples = useMemo(() => samplesFor(lang), [lang]);
  const steps = [t("scanStep1"), t("scanStep2"), t("scanStep3")];
  const remaining = 8000 - content.length;

  const applySample = (id: string) => {
    const sample = SAMPLES.find((item) => item.id === id);
    if (!sample) return;
    setContentType(sample.contentType);
    setContent(sample.content[lang]);
    setSender(sample.sender ?? "");
    setSubject(sample.subject ?? "");
    setAnalysisLang(lang);
    setLangTouched(true);
    setError(null);
    topRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setError(null);

    if (content.trim().length < 6) {
      setError(t("scanTooShort"));
      return;
    }
    if (content.length > 8000) {
      setError(t("scanTooLong"));
      return;
    }

    setSubmitting(true);
    setStep(0);
    try {
      const response = await fetch("/api/analysis", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contentType,
          content,
          channel: channel || undefined,
          sender: sender.trim() || undefined,
          subject: subject.trim() || undefined,
          language: effectiveLang,
        }),
      });

      if (!response.ok) {
        let code = "";
        let message = "";
        try {
          const payload = (await response.json()) as {
            error?: { code?: string; message?: string };
          };
          code = payload.error?.code ?? "";
          message = payload.error?.message ?? "";
        } catch {
          // Non-JSON error body.
        }
        if (response.status === 429 || code === "rate_limited") {
          setError(t("scanRate"));
        } else if (code === "invalid_url") {
          setError(t("scanInvalidUrl"));
        } else if (message.toLowerCase().includes("too short")) {
          setError(t("scanTooShort"));
        } else if (message.toLowerCase().includes("8,000")) {
          setError(t("scanTooLong"));
        } else {
          setError(t("scanFailed"));
        }
        return;
      }

      const report = (await response.json()) as AnalysisReport;
      saveScan(report);
      router.push(`/results/${report.id}`);
    } catch {
      setError(t("scanNetwork"));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="container-shell py-12 md:py-16">
      <div ref={topRef} className="max-w-3xl">
        <p className="eyebrow flex items-center gap-2">
          <span className="inline-block h-px w-6 bg-cyan/50" aria-hidden />
          {t("navScan")}
        </p>
        <h1 className="display-tight mt-4 text-3xl font-semibold sm:text-4xl">
          {t("scanTitle")}
        </h1>
        <p className="mt-3 text-muted">{t("scanSub")}</p>
      </div>

      <div className="mt-8 grid gap-6 lg:grid-cols-[1.55fr_0.75fr] lg:items-start">
        <form onSubmit={submit} className="panel rounded-2xl p-5 sm:p-7">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <label
              htmlFor="content"
              className="text-sm font-medium text-ink"
            >
              {t("fieldContent")}
            </label>
            <span
              className={cn(
                "font-mono text-[11px]",
                remaining < 0 ? "text-rose" : "text-faint",
              )}
            >
              {content.length.toLocaleString()} / 8,000 {t("chars")}
            </span>
          </div>
          <textarea
            id="content"
            className="input mt-2 min-h-64 font-normal"
            value={content}
            onChange={(event) => setContent(event.target.value)}
            placeholder={t("placeholder")}
            maxLength={8200}
            required
            aria-describedby="scan-privacy"
          />

          <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
            <p className="text-[11px] text-faint">
              {contentType === "url" ? t("scanUrlHint") : t("fieldLangHint")}
            </p>
            {content && (
              <button
                type="button"
                className="btn btn-ghost !px-2 !py-1 text-xs"
                onClick={() => {
                  setContent("");
                  setError(null);
                }}
              >
                {t("clear")}
              </button>
            )}
          </div>

          <div className="mt-5 grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="contentType" className="mb-1.5 block text-xs font-medium text-muted">
                {t("fieldType")}
              </label>
              <select
                id="contentType"
                className="input select"
                value={contentType}
                onChange={(event) =>
                  setContentType(event.target.value as ContentType)
                }
              >
                {CONTENT_TYPES.map((type) => (
                  <option key={type} value={type}>
                    {t(TYPE_KEY[type])}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="channel" className="mb-1.5 block text-xs font-medium text-muted">
                {t("fieldChannel")} <span className="text-faint">({t("optional")})</span>
              </label>
              <select
                id="channel"
                className="input select"
                value={channel}
                onChange={(event) =>
                  setChannel(event.target.value as Channel | "")
                }
              >
                <option value="">—</option>
                {CHANNELS.map((item) => (
                  <option key={item} value={item}>
                    {t(CHANNEL_KEY[item])}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="sender" className="mb-1.5 block text-xs font-medium text-muted">
                {t("fieldSender")} <span className="text-faint">({t("optional")})</span>
              </label>
              <input
                id="sender"
                className="input"
                value={sender}
                onChange={(event) => setSender(event.target.value)}
                placeholder={t("senderPlaceholder")}
                maxLength={200}
              />
            </div>
            <div>
              <label htmlFor="subject" className="mb-1.5 block text-xs font-medium text-muted">
                {t("fieldSubject")} <span className="text-faint">({t("optional")})</span>
              </label>
              <input
                id="subject"
                className="input"
                value={subject}
                onChange={(event) => setSubject(event.target.value)}
                placeholder={t("subjectPlaceholder")}
                maxLength={300}
              />
            </div>
            <div className="sm:col-span-2">
              <label htmlFor="analysisLang" className="mb-1.5 block text-xs font-medium text-muted">
                {t("fieldLang")}
              </label>
              <select
                id="analysisLang"
                className="input select"
                value={effectiveLang}
                onChange={(event) => {
                  setAnalysisLang(event.target.value as Lang);
                  setLangTouched(true);
                }}
              >
                {LANG_OPTIONS.map((option) => (
                  <option key={option.id} value={option.id}>
                    {option.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {error && (
            <div
              role="alert"
              className="mt-5 flex items-start gap-2 rounded-lg border border-rose/30 bg-rose/10 p-3 text-sm text-rose"
            >
              <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden />
              {error}
            </div>
          )}

          <div className="mt-6 flex flex-col gap-3 border-t border-line pt-5 sm:flex-row sm:items-center sm:justify-between">
            <p id="scan-privacy" className="flex items-start gap-2 text-[11px] text-faint">
              <Lock className="mt-0.5 size-3.5 shrink-0" aria-hidden />
              {t("scanPrivacy")}
            </p>
            <button
              type="submit"
              className="btn btn-primary shrink-0"
              disabled={submitting}
            >
              {submitting ? (
                <Loader2 className="size-4 animate-spin" aria-hidden />
              ) : (
                <ScanSearch className="size-4" aria-hidden />
              )}
              {submitting ? t("analyzing") : t("scanSubmit")}
              {!submitting && (
                <ArrowRight className="size-4 rtl:rotate-180" aria-hidden />
              )}
            </button>
          </div>

          {submitting && (
            <div
              className="mt-5 rounded-xl border border-cyan/20 bg-cyan/5 p-4"
              aria-live="polite"
            >
              <div className="flex items-center gap-2 text-sm text-cyan-soft">
                <Loader2 className="size-4 animate-spin" aria-hidden />
                {t("analyzing")}
              </div>
              <ul className="mt-3 space-y-2">
                {steps.map((label, index) => (
                  <li
                    key={label}
                    className={cn(
                      "flex items-center gap-2 text-xs transition-colors",
                      index < step
                        ? "text-emerald-soft"
                        : index === step
                          ? "text-ink"
                          : "text-faint",
                    )}
                  >
                    {index < step ? (
                      <CheckCircle2 className="size-3.5 shrink-0" aria-hidden />
                    ) : index === step ? (
                      <Loader2 className="size-3.5 shrink-0 animate-spin" aria-hidden />
                    ) : (
                      <span className="grid size-3.5 place-items-center">
                        <span className="size-1.5 rounded-full bg-current" />
                      </span>
                    )}
                    {label}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </form>

        <aside className="space-y-4">
          <div className="panel rounded-2xl p-5">
            <div className="flex items-center gap-2">
              <Wand2 className="size-4 text-cyan-soft" aria-hidden />
              <h2 className="text-sm font-semibold">{t("samplesLabel")}</h2>
            </div>
            <div className="mt-3 space-y-2">
              {samples.map((sample) => (
                <button
                  key={sample.id}
                  type="button"
                  onClick={() => applySample(sample.id)}
                  className="group flex w-full items-center justify-between gap-2 rounded-lg border border-line bg-void/40 px-3 py-2.5 text-start text-xs text-muted transition-colors hover:border-cyan/30 hover:text-ink"
                >
                  <span className="flex items-center gap-2">
                    {sample.contentType === "url" ? (
                      <Globe className="size-3.5" aria-hidden />
                    ) : sample.contentType === "email" ? (
                      <Mail className="size-3.5" aria-hidden />
                    ) : sample.contentType === "message" ? (
                      <MessageSquare className="size-3.5" aria-hidden />
                    ) : (
                      <FileText className="size-3.5" aria-hidden />
                    )}
                    {sample.label}
                  </span>
                  <ArrowRight
                    className="size-3.5 shrink-0 text-faint transition-transform group-hover:translate-x-0.5 rtl:rotate-180"
                    aria-hidden
                  />
                </button>
              ))}
            </div>
            <p className="mt-3 text-[11px] leading-relaxed text-faint">
              {t("samplesNote")}
            </p>
          </div>

          <div className="panel rounded-2xl p-5">
            <div className="flex items-center gap-2">
              <Sparkles className="size-4 text-emerald" aria-hidden />
              <h2 className="text-sm font-semibold">{t("howTitle")}</h2>
            </div>
            <ul className="mt-3 space-y-3 text-xs text-muted">
              <li className="flex gap-2">
                <CheckCircle2 className="mt-0.5 size-3.5 shrink-0 text-emerald" aria-hidden />
                {t("how1Text")}
              </li>
              <li className="flex gap-2">
                <CheckCircle2 className="mt-0.5 size-3.5 shrink-0 text-emerald" aria-hidden />
                {t("how2Text")}
              </li>
              <li className="flex gap-2">
                <CheckCircle2 className="mt-0.5 size-3.5 shrink-0 text-emerald" aria-hidden />
                {t("adaptionNote")}
              </li>
            </ul>
          </div>
        </aside>
      </div>
    </div>
  );
}

function ScannerFallback() {
  return (
    <div className="container-shell py-16">
      <div className="skeleton h-8 w-64 rounded-lg" />
      <div className="skeleton mt-4 h-4 w-96 max-w-full rounded" />
      <div className="skeleton mt-8 h-96 rounded-2xl" />
    </div>
  );
}

export default function ScanPage() {
  return (
    <Suspense fallback={<ScannerFallback />}>
      <Scanner />
    </Suspense>
  );
}
