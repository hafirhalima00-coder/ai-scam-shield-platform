"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import {
  BookOpen,
  Gauge,
  History,
  Menu,
  ScanSearch,
  ShieldCheck,
  X,
} from "lucide-react";
import type { Lang } from "@/lib/analysis/types";
import { useI18n } from "@/lib/i18n/provider";
import { cn } from "@/lib/utils";

const LANGS: { id: Lang; label: string; short: string }[] = [
  { id: "en", label: "English", short: "EN" },
  { id: "fr", label: "Français", short: "FR" },
  { id: "ar", label: "العربية", short: "AR" },
];

export function LanguageSwitcher({ compact = false }: { compact?: boolean }) {
  const { lang, setLang } = useI18n();
  return (
    <div
      className={cn(
        "inline-flex items-center rounded-lg border border-line bg-void/40 p-0.5",
        compact && "text-[11px]",
      )}
      role="group"
      aria-label="Language"
    >
      {LANGS.map((item) => (
        <button
          key={item.id}
          type="button"
          onClick={() => setLang(item.id)}
          aria-pressed={lang === item.id}
          className={cn(
            "rounded-md px-2 py-1 font-medium transition-colors",
            lang === item.id
              ? "bg-cyan/15 text-cyan-soft"
              : "text-faint hover:text-ink",
          )}
          title={item.label}
        >
          {item.short}
        </button>
      ))}
    </div>
  );
}

export function SiteHeader() {
  const { t } = useI18n();
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const closeMenu = () => setOpen(false);

  const links = [
    { href: "/", label: t("navHome"), icon: ShieldCheck },
    { href: "/scan", label: t("navScan"), icon: ScanSearch },
    { href: "/dashboard", label: t("navDashboard"), icon: Gauge },
    { href: "/history", label: t("navHistory"), icon: History },
    { href: "/awareness", label: t("navAwareness"), icon: BookOpen },
  ];

  const isActive = (href: string) =>
    href === "/" ? pathname === "/" : pathname.startsWith(href);

  return (
    <header className="sticky top-0 z-50 border-b border-line bg-void/80 backdrop-blur-xl">
      <div className="container-shell flex h-16 items-center justify-between gap-4">
        <Link
          href="/"
          className="group flex items-center gap-3"
          aria-label={t("brand")}
        >
          <span className="relative grid size-9 place-items-center rounded-lg border border-cyan/25 bg-gradient-to-br from-cyan/20 to-emerald/10 shadow-[0_0_24px_-8px_rgba(34,211,238,0.5)]">
            <ShieldCheck className="size-5 text-cyan-soft" aria-hidden />
          </span>
          <span className="flex flex-col leading-none">
            <span className="text-sm font-semibold tracking-tight text-ink">
              {t("brand")}
            </span>
            <span className="mt-1 hidden font-mono text-[9px] tracking-[0.18em] text-faint sm:block">
              {t("thinkBefore")}
            </span>
          </span>
        </Link>

        <nav className="hidden items-center gap-1 lg:flex" aria-label="Main">
          {links.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              aria-current={isActive(link.href) ? "page" : undefined}
              className={cn(
                "rounded-lg px-3 py-2 text-sm transition-colors",
                isActive(link.href)
                  ? "bg-cyan/10 text-cyan-soft"
                  : "text-muted hover:bg-white/5 hover:text-ink",
              )}
            >
              {link.label}
            </Link>
          ))}
        </nav>

        <div className="flex items-center gap-2">
          <LanguageSwitcher />
          <Link href="/scan" className="btn btn-primary hidden sm:inline-flex">
            <ScanSearch className="size-4" aria-hidden />
            {t("analyze")}
          </Link>
          <button
            type="button"
            onClick={() => setOpen((value) => !value)}
            className="btn btn-ghost lg:hidden"
            aria-expanded={open}
            aria-controls="mobile-nav"
            aria-label={open ? t("close") : "Menu"}
          >
            {open ? <X className="size-5" /> : <Menu className="size-5" />}
          </button>
        </div>
      </div>

      {open && (
        <div
          id="mobile-nav"
          className="border-t border-line bg-abyss/95 lg:hidden"
        >
          <nav className="container-shell flex flex-col py-2" aria-label="Mobile">
            {links.map((link) => {
              const Icon = link.icon;
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  onClick={closeMenu}
                  aria-current={isActive(link.href) ? "page" : undefined}
                  className={cn(
                    "flex items-center gap-3 rounded-lg px-3 py-3 text-sm",
                    isActive(link.href)
                      ? "bg-cyan/10 text-cyan-soft"
                      : "text-muted hover:bg-white/5 hover:text-ink",
                  )}
                >
                  <Icon className="size-4" aria-hidden />
                  {link.label}
                </Link>
              );
            })}
            <Link href="/scan" onClick={closeMenu} className="btn btn-primary mt-2 mb-3">
              <ScanSearch className="size-4" aria-hidden />
              {t("analyze")}
            </Link>
          </nav>
        </div>
      )}
    </header>
  );
}
