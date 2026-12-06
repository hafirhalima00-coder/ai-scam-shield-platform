"use client";

import Link from "next/link";
import { Github, Lock, ShieldCheck } from "lucide-react";
import { useI18n } from "@/lib/i18n/provider";

const REPO_URL =
  "https://github.com/hafirhalima00-coder/ai-scam-shield-platform";

export function SiteFooter() {
  const { t } = useI18n();
  const year = new Date().getFullYear();

  return (
    <footer className="mt-auto border-t border-line bg-abyss/60">
      <div className="container-shell grid gap-10 py-12 md:grid-cols-[1.4fr_1fr_1fr]">
        <div>
          <div className="flex items-center gap-2.5">
            <span className="grid size-8 place-items-center rounded-lg border border-cyan/25 bg-cyan/10">
              <ShieldCheck className="size-4 text-cyan-soft" aria-hidden />
            </span>
            <span className="text-sm font-semibold text-ink">
              {t("brand")}
            </span>
          </div>
          <p className="mt-3 max-w-sm text-sm text-muted">
            {t("tagline")} {t("taglineLong")}
          </p>
          <p className="mt-4 flex items-center gap-2 text-xs text-faint">
            <Lock className="size-3.5" aria-hidden />
            {t("historyLocal")}
          </p>
          <p className="mt-4 max-w-md text-xs leading-relaxed text-faint">
            {t("footerDisclaimer")}
          </p>
        </div>

        <div>
          <p className="eyebrow">{t("navScan")}</p>
          <ul className="mt-3 space-y-2 text-sm">
            <li>
              <Link href="/scan" className="text-muted hover:text-ink">
                {t("navScan")}
              </Link>
            </li>
            <li>
              <Link href="/dashboard" className="text-muted hover:text-ink">
                {t("navDashboard")}
              </Link>
            </li>
            <li>
              <Link href="/history" className="text-muted hover:text-ink">
                {t("navHistory")}
              </Link>
            </li>
            <li>
              <Link href="/awareness" className="text-muted hover:text-ink">
                {t("navAwareness")}
              </Link>
            </li>
          </ul>
        </div>

        <div>
          <p className="eyebrow">{t("footerMethod")}</p>
          <ul className="mt-3 space-y-2 text-sm">
            <li>
              <Link
                href="/awareness#method"
                className="text-muted hover:text-ink"
              >
                {t("methodTitle")}
              </Link>
            </li>
            <li>
              <Link
                href="/awareness#limits"
                className="text-muted hover:text-ink"
              >
                {t("limitsTitle")}
              </Link>
            </li>
            <li>
              <Link
                href="/awareness#privacy"
                className="text-muted hover:text-ink"
              >
                {t("footerPrivacy")}
              </Link>
            </li>
            <li>
              <a
                href={REPO_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 text-muted hover:text-ink"
              >
                <Github className="size-3.5" aria-hidden />
                Source
              </a>
            </li>
          </ul>
        </div>
      </div>

      <div className="border-t border-line">
        <div className="container-shell flex flex-col gap-2 py-5 text-xs text-faint sm:flex-row sm:items-center sm:justify-between">
          <p>
            © {year} {t("brand")}. {t("footerRights")}
          </p>
          <p className="font-mono tracking-wider">
            PROMPTWARS 2026 · {t("thinkBefore")}
          </p>
        </div>
      </div>
    </footer>
  );
}
