"use client";

import Link from "next/link";
import {
  ArrowRight,
  History,
  Lock,
  ScanSearch,
  Trash2,
} from "lucide-react";
import { RiskBadge } from "@/components/risk";
import { useI18n } from "@/lib/i18n/provider";
import { clearHistory, removeScan } from "@/lib/storage";
import { useHistoryReports, useHydrated } from "@/lib/use-history";
import { formatDate, truncate } from "@/lib/utils";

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

export default function HistoryPage() {
  const { t, lang } = useI18n();
  const reports = useHistoryReports();
  const hydrated = useHydrated();

  const handleDelete = (id: string) => {
    if (!window.confirm(`${t("delete")}?`)) return;
    removeScan(id);
  };

  const handleClear = () => {
    if (!window.confirm(t("historyClearConfirm"))) return;
    clearHistory();
  };

  return (
    <div className="container-shell py-12 md:py-16">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="eyebrow flex items-center gap-2">
            <span className="inline-block h-px w-6 bg-cyan/50" aria-hidden />
            {t("navHistory")}
          </p>
          <h1 className="display-tight mt-4 text-3xl font-semibold sm:text-4xl">
            {t("historyTitle")}
          </h1>
          <p className="mt-3 max-w-xl text-muted">{t("historySub")}</p>
        </div>
        <div className="flex items-center gap-3">
          <span className="chip">
            {reports.length} {t("historyCount")}
          </span>
          {reports.length > 0 && (
            <button type="button" onClick={handleClear} className="btn btn-danger !px-3 !py-2 text-xs">
              <Trash2 className="size-3.5" aria-hidden />
              {t("historyClear")}
            </button>
          )}
        </div>
      </div>

      <p className="mt-4 flex items-center gap-2 text-xs text-faint">
        <Lock className="size-3.5" aria-hidden />
        {t("historyStorage")}
      </p>

      {!hydrated ? (
        <div className="mt-8 space-y-3">
          {[0, 1, 2].map((item) => (
            <div key={item} className="skeleton h-20 rounded-xl" />
          ))}
        </div>
      ) : reports.length === 0 ? (
        <div className="panel mt-8 flex flex-col items-start rounded-2xl p-8">
          <span className="grid size-11 place-items-center rounded-xl border border-line bg-void/50">
            <History className="size-5 text-faint" aria-hidden />
          </span>
          <h2 className="mt-4 text-xl font-semibold">{t("historyEmpty")}</h2>
          <p className="mt-2 max-w-md text-sm text-muted">
            {t("historyEmptyText")}
          </p>
          <Link href="/scan" className="btn btn-primary mt-5">
            <ScanSearch className="size-4" aria-hidden />
            {t("ctaScan")}
          </Link>
        </div>
      ) : (
        <ul className="mt-8 space-y-2.5">
          {reports.map((report) => (
            <li
              key={report.id}
              className="panel group rounded-xl transition-colors hover:border-cyan/25"
            >
              <div className="flex items-center gap-3 p-4">
                <Link
                  href={`/results/${report.id}`}
                  className="min-w-0 flex-1"
                >
                  <div className="flex flex-wrap items-center gap-2">
                    <RiskBadge level={report.risk.level} />
                    <span className="text-xs font-medium text-ink">
                      {report.risk.categoryLabel}
                    </span>
                    <span className="text-[10px] text-faint">
                      {t(TYPE_KEY[report.contentType])}
                    </span>
                  </div>
                  <p className="mt-1.5 line-clamp-1 text-sm text-muted">
                    {truncate(report.summary, 150)}
                  </p>
                  <p className="mt-1 font-mono text-[10px] text-faint">
                    {formatDate(report.createdAt, lang, true)} ·{" "}
                    {report.risk.score}/100 · {report.language.toUpperCase()}
                  </p>
                </Link>
                <div className="flex shrink-0 items-center gap-1">
                  <button
                    type="button"
                    onClick={() => handleDelete(report.id)}
                    className="btn btn-ghost !p-2 text-faint hover:text-rose"
                    aria-label={`${t("delete")}: ${report.summary.slice(0, 40)}`}
                  >
                    <Trash2 className="size-4" aria-hidden />
                  </button>
                  <Link
                    href={`/results/${report.id}`}
                    className="btn btn-secondary !px-3 !py-2 text-xs"
                  >
                    {t("viewReport")}
                    <ArrowRight className="size-3.5 rtl:rotate-180" aria-hidden />
                  </Link>
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
