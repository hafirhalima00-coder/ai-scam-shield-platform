"use client";

import Link from "next/link";
import {
  ArrowRight,
  Briefcase,
  CheckCircle2,
  CreditCard,
  EyeOff,
  FileSearch,
  Fingerprint,
  Languages,
  Link2,
  Lock,
  ScanLine,
  Scale,
  ShieldCheck,
  Sparkles,
  TrendingUp,
  UserRoundX,
  Zap,
} from "lucide-react";
import { ScoreGauge } from "@/components/risk";
import { SAMPLES } from "@/lib/analysis/samples";
import { useI18n } from "@/lib/i18n/provider";

const PILLARS = [
  { icon: Fingerprint, title: "pillar1Title", text: "pillar1Text" },
  { icon: Link2, title: "pillar2Title", text: "pillar2Text" },
  { icon: Briefcase, title: "pillar3Title", text: "pillar3Text" },
  { icon: TrendingUp, title: "pillar4Title", text: "pillar4Text" },
  { icon: UserRoundX, title: "pillar5Title", text: "pillar5Text" },
  { icon: CreditCard, title: "pillar6Title", text: "pillar6Text" },
] as const;

const SAMPLE_IDS = ["bank-sms", "job-offer", "safe-message"];

export default function HomePage() {
  const { t, lang } = useI18n();
  const samples = SAMPLE_IDS.map((id) => {
    const sample = SAMPLES.find((item) => item.id === id);
    return sample
      ? { id, label: sample.label[lang], preview: sample.content[lang] }
      : null;
  }).filter((item): item is NonNullable<typeof item> => Boolean(item));

  return (
    <>
      {/* Hero */}
      <section className="relative overflow-hidden">
        <div className="hero-glow" aria-hidden />
        <div className="grid-overlay" aria-hidden />
        <div className="container-shell grid gap-14 pb-16 pt-16 md:pt-24 lg:grid-cols-[1.08fr_0.92fr] lg:items-center lg:pb-24">
          <div className="animate-fade-up">
            <p className="eyebrow flex items-center gap-2">
              <span className="inline-block h-px w-6 bg-cyan/50" aria-hidden />
              {t("heroEyebrow")}
            </p>
            <h1 className="display-tight mt-5 text-4xl font-semibold text-ink sm:text-5xl lg:text-6xl">
              {t("heroTitleA")}
              <br />
              <span className="text-gradient">{t("heroTitleB")}</span>
            </h1>
            <p className="pretty mt-6 max-w-xl text-base leading-relaxed text-muted sm:text-lg">
              {t("heroSub")}
            </p>

            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <Link href="/scan" className="btn btn-primary">
                <ScanLine className="size-4" aria-hidden />
                {t("ctaScan")}
                <ArrowRight className="size-4 rtl:rotate-180" aria-hidden />
              </Link>
              <Link href="/awareness" className="btn btn-secondary">
                <Scale className="size-4" aria-hidden />
                {t("ctaHow")}
              </Link>
            </div>

            <ul className="mt-8 flex flex-wrap gap-x-6 gap-y-2 text-xs text-muted">
              {[t("heroTrust1"), t("heroTrust2"), t("heroTrust3")].map(
                (item) => (
                  <li key={item} className="flex items-center gap-1.5">
                    <CheckCircle2 className="size-3.5 text-emerald" aria-hidden />
                    {item}
                  </li>
                ),
              )}
            </ul>
          </div>

          {/* Illustrative report card */}
          <div className="animate-fade-up [animation-delay:120ms]">
            <div className="glass ring-glow relative rounded-2xl p-5 sm:p-6">
              <div
                className="absolute -right-3 -top-3 rounded-full border border-amber/30 bg-amber/10 px-2.5 py-1 font-mono text-[10px] uppercase tracking-wider text-amber"
                title="Static example, not live data"
              >
                Illustrative
              </div>
              <div className="flex items-center justify-between gap-3 border-b border-line pb-4">
                <div className="flex items-center gap-2">
                  <span className="grid size-8 place-items-center rounded-md border border-cyan/25 bg-cyan/10">
                    <Sparkles className="size-4 text-cyan-soft" aria-hidden />
                  </span>
                  <div>
                    <p className="text-xs font-medium text-ink">
                      {t("summaryLabel")}
                    </p>
                    <p className="font-mono text-[10px] uppercase tracking-wider text-faint">
                      SMS · EN · 0.312
                    </p>
                  </div>
                </div>
                <span className="chip border-rose/30 bg-rose/10 text-rose">
                  {t("levelCritical")}
                </span>
              </div>

              <div className="grid gap-4 py-5 sm:grid-cols-[auto_1fr] sm:items-center">
                <ScoreGauge score={91} level="critical" size={132} />
                <div className="min-w-0 space-y-3">
                  <p className="rounded-lg border border-line bg-void/50 p-3 font-mono text-[11px] leading-relaxed text-muted">
                    “URGENT: your account is suspended. Verify at
                    secure-verify-login.example and enter your password…”
                  </p>
                  <ul className="space-y-1.5 text-[11px]">
                    <li className="flex items-center justify-between gap-2">
                      <span className="text-muted">
                        {t("classTechnical")} · urgency
                      </span>
                      <span className="font-mono text-rose">+18</span>
                    </li>
                    <li className="flex items-center justify-between gap-2">
                      <span className="text-muted">
                        {t("classTechnical")} · credential request
                      </span>
                      <span className="font-mono text-rose">+16</span>
                    </li>
                    <li className="flex items-center justify-between gap-2">
                      <span className="text-muted">
                        {t("classAi")} · lookalike host
                      </span>
                      <span className="font-mono text-cyan-soft">verified</span>
                    </li>
                  </ul>
                </div>
              </div>

              <div className="flex items-center justify-between border-t border-line pt-4 text-[10px] text-faint">
                <span className="flex items-center gap-1.5">
                  <Lock className="size-3" aria-hidden />
                  {t("heroTrust2")}
                </span>
                <span className="font-mono">DETERMINISTIC + BOUNDED AI</span>
              </div>
            </div>
            <p className="mt-3 text-center text-[11px] text-faint">
              {t("samplesNote")}
            </p>
          </div>
        </div>
      </section>

      {/* Pillars */}
      <section className="border-y border-line bg-abyss/40">
        <div className="container-shell section-pad">
          <div className="max-w-2xl">
            <p className="eyebrow">{t("pillarsTitle")}</p>
            <h2 className="display-tight mt-3 text-3xl font-semibold sm:text-4xl">
              {t("pillarsTitle")}
            </h2>
            <p className="mt-3 text-muted">{t("pillarsSub")}</p>
          </div>
          <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {PILLARS.map((pillar) => {
              const Icon = pillar.icon;
              return (
                <article
                  key={pillar.title}
                  className="panel group rounded-xl p-5 transition-colors hover:border-cyan/25"
                >
                  <span className="grid size-10 place-items-center rounded-lg border border-line bg-void/60 text-cyan-soft transition-colors group-hover:border-cyan/30 group-hover:bg-cyan/10">
                    <Icon className="size-5" aria-hidden />
                  </span>
                  <h3 className="mt-4 text-sm font-semibold text-ink">
                    {t(pillar.title)}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-muted">
                    {t(pillar.text)}
                  </p>
                </article>
              );
            })}
          </div>
        </div>
      </section>

      {/* How it works */}
      <section className="container-shell section-pad">
        <div className="grid gap-10 lg:grid-cols-[0.8fr_1.2fr] lg:items-start">
          <div>
            <p className="eyebrow">{t("howTitle")}</p>
            <h2 className="display-tight mt-3 text-3xl font-semibold sm:text-4xl">
              {t("howTitle")}
            </h2>
            <p className="mt-3 max-w-md text-muted">{t("howSub")}</p>
            <div className="mt-6 inline-flex items-center gap-2 rounded-lg border border-line bg-panel px-3 py-2 text-xs text-muted">
              <EyeOff className="size-4 text-cyan-soft" aria-hidden />
              {t("privacy2")}
            </div>
          </div>
          <ol className="grid gap-4 sm:grid-cols-3">
            {([
              { n: "01", title: "how1Title", text: "how1Text", icon: FileSearch },
              { n: "02", title: "how2Title", text: "how2Text", icon: Scale },
              { n: "03", title: "how3Title", text: "how3Text", icon: ShieldCheck },
            ] as const).map((step) => {
              const Icon = step.icon;
              return (
                <li key={step.n} className="panel rounded-xl p-5">
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-[11px] text-faint">
                      {step.n}
                    </span>
                    <Icon className="size-4 text-cyan-soft" aria-hidden />
                  </div>
                  <h3 className="mt-4 text-sm font-semibold text-ink">
                    {t(step.title)}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-muted">
                    {t(step.text)}
                  </p>
                </li>
              );
            })}
          </ol>
        </div>
      </section>

      {/* Samples */}
      <section className="border-y border-line bg-abyss/40">
        <div className="container-shell section-pad">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div className="max-w-xl">
              <p className="eyebrow">{t("samplesTitle")}</p>
              <h2 className="display-tight mt-3 text-3xl font-semibold sm:text-4xl">
                {t("samplesTitle")}
              </h2>
              <p className="mt-3 text-muted">{t("samplesSub")}</p>
            </div>
            <Link href="/scan" className="btn btn-secondary">
              {t("ctaScan")}
              <ArrowRight className="size-4 rtl:rotate-180" aria-hidden />
            </Link>
          </div>

          <div className="mt-8 grid gap-4 md:grid-cols-3">
            {samples.map((sample) => (
              <Link
                key={sample.id}
                href={`/scan?sample=${sample.id}`}
                className="panel group flex flex-col rounded-xl p-5 transition-colors hover:border-cyan/30"
              >
                <div className="flex items-center justify-between">
                  <span className="chip">{sample.label}</span>
                  <ArrowRight
                    className="size-4 text-faint transition-transform group-hover:translate-x-0.5 group-hover:text-cyan-soft rtl:rotate-180 rtl:group-hover:-translate-x-0.5"
                    aria-hidden
                  />
                </div>
                <p className="mt-4 line-clamp-4 text-sm leading-relaxed text-muted">
                  {sample.preview}
                </p>
                <span className="mt-4 text-xs font-medium text-cyan-soft">
                  {t("trySample")}
                </span>
              </Link>
            ))}
          </div>
          <p className="mt-5 text-xs text-faint">{t("samplesNote")}</p>
        </div>
      </section>

      {/* Privacy */}
      <section className="container-shell section-pad" id="privacy">
        <div className="glass rounded-2xl p-6 sm:p-10">
          <div className="grid gap-10 lg:grid-cols-[0.9fr_1.1fr]">
            <div>
              <span className="inline-flex items-center gap-2 rounded-full border border-emerald/25 bg-emerald/10 px-3 py-1 text-[11px] font-medium text-emerald-soft">
                <Lock className="size-3.5" aria-hidden />
                {t("privacyTitle")}
              </span>
              <h2 className="display-tight mt-4 text-3xl font-semibold">
                {t("privacyTitle")}
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-muted">
                {t("privacyText")}
              </p>
            </div>
            <ul className="space-y-3">
              {[t("privacy1"), t("privacy2"), t("privacy3")].map((item) => (
                <li
                  key={item}
                  className="flex gap-3 rounded-lg border border-line bg-void/40 p-4 text-sm text-muted"
                >
                  <ShieldCheck
                    className="mt-0.5 size-4 shrink-0 text-emerald"
                    aria-hidden
                  />
                  {item}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="container-shell pb-20">
        <div className="relative overflow-hidden rounded-2xl border border-cyan/20 bg-gradient-to-br from-cyan/10 via-panel to-emerald/5 p-8 text-center sm:p-12">
          <div
            className="absolute inset-0 dot-grid opacity-40"
            aria-hidden
          />
          <div className="relative">
            <Zap className="mx-auto size-6 text-cyan-soft" aria-hidden />
            <h2 className="display-tight mt-4 text-3xl font-semibold sm:text-4xl">
              {t("homeCtaTitle")}
            </h2>
            <p className="mx-auto mt-3 max-w-xl text-muted">
              {t("homeCtaText")}
            </p>
            <div className="mt-7 flex flex-col justify-center gap-3 sm:flex-row">
              <Link href="/scan" className="btn btn-primary">
                <ScanLine className="size-4" aria-hidden />
                {t("ctaScan")}
              </Link>
              <Link href="/awareness" className="btn btn-secondary">
                <Languages className="size-4" aria-hidden />
                {t("navAwareness")}
              </Link>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
