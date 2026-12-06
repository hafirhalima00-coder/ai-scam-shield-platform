"use client";

import Link from "next/link";
import {
  AlertTriangle,
  ArrowRight,
  BookOpen,
  Briefcase,
  CheckCircle2,
  CreditCard,
  Fingerprint,
  Gavel,
  Globe,
  HeartHandshake,
  Lock,
  ScanSearch,
  Scale,
  ShieldCheck,
  Siren,
  TrendingUp,
  UserRoundX,
} from "lucide-react";
import type { Lang } from "@/lib/analysis/types";
import { useI18n } from "@/lib/i18n/provider";

const FAMILIES: {
  icon: typeof ShieldCheck;
  name: Record<Lang, string>;
  text: Record<Lang, string>;
}[] = [
  {
    icon: Fingerprint,
    name: {
      en: "Phishing and smishing",
      fr: "Hameçonnage et smishing",
      ar: "التصيد والتصيد النصي",
    },
    text: {
      en: "A fake bank, carrier or platform asks you to confirm credentials or pay a small fee through a link.",
      fr: "Une fausse banque, un transporteur ou une plateforme vous demande de confirmer vos identifiants ou de payer de petits frais via un lien.",
      ar: "بنك أو ناقل أو منصة مزيفة تطلب تأكيد بيانات الدخول أو دفع رسوم صغيرة عبر رابط.",
    },
  },
  {
    icon: Globe,
    name: {
      en: "Fake websites",
      fr: "Faux sites web",
      ar: "المواقع المزيفة",
    },
    text: {
      en: "A domain imitates a brand login page: extra words, hyphens, or a different extension.",
      fr: "Un domaine imite la page de connexion d'une marque : mots supplémentaires, tirets ou extension différente.",
      ar: "نطاق يحاكي صفحة دخول علامة تجارية: كلمات إضافية أو شرطات أو امتداد مختلف.",
    },
  },
  {
    icon: Briefcase,
    name: {
      en: "Job scams",
      fr: "Arnaques à l'emploi",
      ar: "احتيال الوظائف",
    },
    text: {
      en: "Unrealistic pay with no experience, an upfront fee, or interviews held only on messaging apps.",
      fr: "Salaire irréaliste sans expérience, frais initiaux, ou entretiens uniquement sur messagerie.",
      ar: "أجر غير واقعي دون خبرة، أو رسوم مسبقة، أو مقابلات عبر تطبيقات المراسلة فقط.",
    },
  },
  {
    icon: TrendingUp,
    name: {
      en: "Investment fraud",
      fr: "Fraude à l'investissement",
      ar: "الاحتيال الاستثماري",
    },
    text: {
      en: "Guaranteed high returns, artificial scarcity, and crypto transfers that are hard to reverse.",
      fr: "Rendements élevés garantis, rareté artificielle et transferts crypto difficiles à annuler.",
      ar: "عوائد مرتفعة مضمونة وندرة مصطنعة وتحويلات مشفرة يصعب عكسها.",
    },
  },
  {
    icon: UserRoundX,
    name: {
      en: "Impersonation",
      fr: "Usurpation d'identité",
      ar: "انتحال الهوية",
    },
    text: {
      en: "A fake official, police officer or IT desk uses fear and isolation to demand payment or codes.",
      fr: "Un faux fonctionnaire, policier ou support informatique utilise la peur et l'isolement pour exiger un paiement ou des codes.",
      ar: "مسؤول أو شرطي أو دعم تقني مزيف يستخدم الخوف والعزل لطلب دفع أو رموز.",
    },
  },
  {
    icon: CreditCard,
    name: {
      en: "Payment fraud",
      fr: "Fraude au paiement",
      ar: "احتيال الدفع",
    },
    text: {
      en: "Last-minute bank-detail changes, overpayment refunds, or gift-card requests from a “director”.",
      fr: "Changement de coordonnées bancaires de dernière minute, remboursement de trop-perçu, ou cartes cadeaux demandées par un « directeur ».",
      ar: "تغيير بيانات الحساب في اللحظة الأخيرة، أو استرداد دفعة زائدة، أو طلب بطاقات هدايا من «مدير».",
    },
  },
  {
    icon: HeartHandshake,
    name: {
      en: "Romance and trust fraud",
      fr: "Arnaque sentimentale",
      ar: "احتيال عاطفي",
    },
    text: {
      en: "A long online relationship ends in an emergency loan, a crypto “investment” or a customs fee.",
      fr: "Une longue relation en ligne se termine par un prêt d'urgence, un « investissement » crypto ou des frais de douane.",
      ar: "علاقة طويلة عبر الإنترنت تنتهي بقرض طارئ أو «استثمار» مشفر أو رسوم جمركية.",
    },
  },
  {
    icon: Siren,
    name: {
      en: "Extortion and sextortion",
      fr: "Extorsion et sextorsion",
      ar: "الابتزاز والابتزاز الجنسي",
    },
    text: {
      en: "A threat to publish alleged photos or videos unless you pay quickly in crypto.",
      fr: "Une menace de publier de prétendues photos ou vidéos sauf paiement rapide en crypto.",
      ar: "تهديد بنشر صور أو مقاطع مزعومة ما لم تدفع بسرعة بالعملات المشفرة.",
    },
  },
  {
    icon: Scale,
    name: {
      en: "Fake fines and legal threats",
      fr: "Fausses amendes et menaces juridiques",
      ar: "غرامات وتهديدات قانونية مزيفة",
    },
    text: {
      en: "An unpaid toll, tax or court notice with a payment link and a deadline measured in hours.",
      fr: "Un péage, un impôt ou une convocation impayée avec un lien de paiement et une échéance en heures.",
      ar: "رسوم طريق أو ضريبة أو إشعار محكمة غير مدفوع مع رابط دفع ومهلة بالساعات.",
    },
  },
  {
    icon: Gavel,
    name: {
      en: "Account takeover bait",
      fr: "Appât de prise de contrôle",
      ar: "طُعم الاستيلاء على الحساب",
    },
    text: {
      en: "A “support” agent asks for the one-time code that would hand over your account.",
      fr: "Un agent « support » demande le code à usage unique qui donnerait accès à votre compte.",
      ar: "وكيل «دعم» يطلب الرمز لمرة واحدة الذي يسلّم حسابك.",
    },
  },
];

const HABITS = [
  "protect1",
  "protect2",
  "protect3",
  "protect4",
  "protect5",
  "protect6",
] as const;

const SIGNS = [
  "sign1",
  "sign2",
  "sign3",
  "sign4",
  "sign5",
  "sign6",
  "sign7",
  "sign8",
] as const;

const PRINCIPLES = ["principle1", "principle2", "principle3", "principle4"] as const;

export default function AwarenessPage() {
  const { t, lang, isRtl } = useI18n();

  return (
    <div className="container-shell py-12 md:py-16">
      <header className="max-w-3xl">
        <p className="eyebrow flex items-center gap-2">
          <span className="inline-block h-px w-6 bg-cyan/50" aria-hidden />
          {t("navAwareness")}
        </p>
        <h1 className="display-tight mt-4 text-3xl font-semibold sm:text-4xl">
          {t("awareTitle")}
        </h1>
        <p className="mt-3 text-lg text-muted">{t("awareSub")}</p>
        <p className="mt-4 text-sm leading-relaxed text-muted">{t("awareIntro")}</p>
      </header>

      <div className="mt-10 grid gap-6 lg:grid-cols-[0.72fr_1.28fr] lg:items-start">
        <aside className="panel sticky top-24 rounded-2xl p-5">
          <p className="eyebrow flex items-center gap-2">
            <BookOpen className="size-4 text-cyan-soft" aria-hidden />
            {t("navAwareness")}
          </p>
          <nav className="mt-3 space-y-1 text-sm" aria-label={t("navAwareness")}>
            {[
              { href: "#families", label: t("typesTitle") },
              { href: "#signs", label: t("signsTitle") },
              { href: "#habits", label: t("protectTitle") },
              { href: "#respond", label: t("reportTitle") },
              { href: "#method", label: t("methodTitle") },
              { href: "#limits", label: t("limitsTitle") },
              { href: "#privacy", label: t("footerPrivacy") },
            ].map((item) => (
              <a
                key={item.href}
                href={item.href}
                className="block rounded-md px-2 py-1.5 text-muted transition-colors hover:bg-white/5 hover:text-ink"
              >
                {item.label}
              </a>
            ))}
          </nav>
          <Link href="/scan" className="btn btn-primary mt-5 w-full justify-center">
            <ScanSearch className="size-4" aria-hidden />
            {t("ctaScan")}
          </Link>
        </aside>

        <div className="space-y-8">
          {/* Families */}
          <section id="families" className="scroll-mt-24">
            <h2 className="display-tight text-2xl font-semibold">
              {t("typesTitle")}
            </h2>
            <div className="mt-5 grid gap-3 sm:grid-cols-2">
              {FAMILIES.map((family) => {
                const Icon = family.icon;
                return (
                  <article key={family.name.en} className="panel rounded-xl p-4">
                    <span className="grid size-9 place-items-center rounded-lg border border-line bg-void/60 text-cyan-soft">
                      <Icon className="size-4" aria-hidden />
                    </span>
                    <h3 className="mt-3 text-sm font-semibold text-ink">
                      {family.name[lang]}
                    </h3>
                    <p className="mt-1.5 text-xs leading-relaxed text-muted">
                      {family.text[lang]}
                    </p>
                  </article>
                );
              })}
            </div>
          </section>

          {/* Warning signs */}
          <section id="signs" className="scroll-mt-24">
            <h2 className="display-tight text-2xl font-semibold">
              {t("signsTitle")}
            </h2>
            <ul className="mt-5 grid gap-2 sm:grid-cols-2">
              {SIGNS.map((key) => (
                <li
                  key={key}
                  className="flex gap-2.5 rounded-lg border border-line bg-void/40 p-3 text-sm text-muted"
                >
                  <AlertTriangle
                    className="mt-0.5 size-4 shrink-0 text-amber"
                    aria-hidden
                  />
                  {t(key)}
                </li>
              ))}
            </ul>
          </section>

          {/* Habits */}
          <section id="habits" className="scroll-mt-24">
            <h2 className="display-tight text-2xl font-semibold">
              {t("protectTitle")}
            </h2>
            <ul className="mt-5 grid gap-2 sm:grid-cols-2">
              {HABITS.map((key) => (
                <li
                  key={key}
                  className="flex gap-2.5 rounded-lg border border-emerald/20 bg-emerald/5 p-3 text-sm text-muted"
                >
                  <CheckCircle2
                    className="mt-0.5 size-4 shrink-0 text-emerald"
                    aria-hidden
                  />
                  {t(key)}
                </li>
              ))}
            </ul>
          </section>

          {/* If compromised */}
          <section
            id="respond"
            className="scroll-mt-24 rounded-2xl border border-rose/25 bg-rose/5 p-6"
          >
            <h2 className="display-tight flex items-center gap-2 text-2xl font-semibold">
              <Siren className="size-5 text-rose" aria-hidden />
              {t("reportTitle")}
            </h2>
            <p className="mt-2 text-sm text-muted">{t("reportText")}</p>
            <ol className="mt-4 space-y-2.5">
              {(["report1", "report2", "report3"] as const).map((key, index) => (
                <li key={key} className="flex gap-3 text-sm text-muted">
                  <span className="grid size-6 shrink-0 place-items-center rounded-md border border-rose/25 bg-rose/10 font-mono text-[11px] text-rose">
                    {index + 1}
                  </span>
                  {t(key)}
                </li>
              ))}
            </ol>
          </section>

          {/* Method */}
          <section id="method" className="scroll-mt-24">
            <div className="panel rounded-2xl p-6">
              <h2 className="display-tight flex items-center gap-2 text-2xl font-semibold">
                <ShieldCheck className="size-5 text-cyan-soft" aria-hidden />
                {t("methodTitle")}
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-muted">
                {t("methodText")}
              </p>

              <div className="mt-5 grid gap-3 sm:grid-cols-3">
                {[
                  { key: "how1Title" as const, text: "how1Text" as const },
                  { key: "how2Title" as const, text: "how2Text" as const },
                  { key: "how3Title" as const, text: "how3Text" as const },
                ].map((step) => (
                  <div
                    key={step.key}
                    className="rounded-lg border border-line bg-void/40 p-3"
                  >
                    <p className="text-xs font-semibold text-ink">
                      {t(step.key)}
                    </p>
                    <p className="mt-1.5 text-xs leading-relaxed text-muted">
                      {t(step.text)}
                    </p>
                  </div>
                ))}
              </div>

              <h3 className="mt-6 text-sm font-semibold text-ink">
                {t("principlesTitle")}
              </h3>
              <ul className="mt-3 space-y-2">
                {PRINCIPLES.map((key) => (
                  <li
                    key={key}
                    className="flex gap-2.5 text-sm leading-relaxed text-muted"
                  >
                    <CheckCircle2
                      className="mt-0.5 size-4 shrink-0 text-emerald"
                      aria-hidden
                    />
                    {t(key)}
                  </li>
                ))}
              </ul>

              <h3 className="mt-6 text-sm font-semibold text-ink">
                {t("scopeTitle")}
              </h3>
              <p className="mt-1.5 text-sm leading-relaxed text-muted">
                {t("scopeText")}
              </p>
            </div>
          </section>

          {/* Limits */}
          <section id="limits" className="scroll-mt-24">
            <div className="rounded-2xl border border-amber/25 bg-amber/5 p-6">
              <h2 className="display-tight flex items-center gap-2 text-2xl font-semibold">
                <AlertTriangle className="size-5 text-amber" aria-hidden />
                {t("limitsTitle")}
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-muted">
                {t("limitsText")}
              </p>
              <p className="mt-3 text-xs leading-relaxed text-faint">
                {t("footerDisclaimer")}
              </p>
            </div>
          </section>

          {/* Privacy */}
          <section id="privacy" className="scroll-mt-24">
            <div className="panel rounded-2xl p-6">
              <h2 className="display-tight flex items-center gap-2 text-2xl font-semibold">
                <Lock className="size-5 text-emerald" aria-hidden />
                {t("privacyTitle")}
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-muted">
                {t("privacyText")}
              </p>
              <ul className="mt-4 space-y-2">
                {(["privacy1", "privacy2", "privacy3"] as const).map((key) => (
                  <li
                    key={key}
                    className="flex gap-2.5 rounded-lg border border-line bg-void/40 p-3 text-sm text-muted"
                  >
                    <ShieldCheck
                      className="mt-0.5 size-4 shrink-0 text-emerald"
                      aria-hidden
                    />
                    {t(key)}
                  </li>
                ))}
              </ul>
              <p className="mt-4 text-xs leading-relaxed text-faint">
                {t("creditsText")}
              </p>
            </div>
          </section>

          {/* About */}
          <section id="about" className="scroll-mt-24">
            <div className="glass rounded-2xl p-6">
              <h2 className="display-tight text-2xl font-semibold">
                {t("aboutTitle")}
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-muted">
                {t("aboutText")}
              </p>
              <div className="mt-5 flex flex-col gap-3 sm:flex-row">
                <Link href="/scan" className="btn btn-primary">
                  <ScanSearch className="size-4" aria-hidden />
                  {t("ctaScan")}
                </Link>
                <Link href="/dashboard" className="btn btn-secondary">
                  {t("navDashboard")}
                  <ArrowRight
                    className={isRtl ? "size-4 rotate-180" : "size-4"}
                    aria-hidden
                  />
                </Link>
              </div>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
