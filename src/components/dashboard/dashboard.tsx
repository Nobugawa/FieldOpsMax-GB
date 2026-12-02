"use client";

import Link from "next/link";
import { PageHeader } from "@/components/shell/page-header";
import { StatusChip } from "@/components/status-chip";
import { useFieldOps } from "@/lib/data/store";
import { useTerms } from "@/lib/terminology-context";
import {
  brandOf,
  collectedInMonth,
  customerName,
  invoiceMath,
  openEstimateRecords,
  optionTotals,
  overdueInvoices,
  planDay,
  propertyHeading,
  technicians,
} from "@/lib/data/selectors";
import { chosenOption } from "@/lib/data/selectors";
import { DEMO_TODAY, formatMinute, formatOfficeDateLong } from "@/lib/format";
import { formatMoney } from "@/lib/money";
import { byId } from "@/lib/data/selectors";

export function Dashboard() {
  const { db, activeBrandId, setActiveBrandId } = useFieldOps();
  const { t } = useTerms();
  if (!db) return null;
  const month = "2026-11";
  const open = openEstimateRecords(db);
  const openTotal = open.reduce((sum, estimate) => {
    const option = chosenOption(db, estimate);
    if (!option) return sum;
    return sum + optionTotals(db, option.id, estimate.taxRate).totalCents;
  }, 0);
  const overdue = overdueInvoices(db);
  const overdueTotal = overdue.reduce((sum, invoice) => sum + invoiceMath(db, invoice).balanceCents, 0);
  const techs = technicians(db, activeBrandId);
  const stops = techs.flatMap((tech) =>
    planDay(db, tech.id, DEMO_TODAY).map((visit) => ({ ...visit, tech })),
  );

  const tiles = [
    {
      href: "/invoices",
      brandId: "brand_gpps",
      label: "GPPS collected",
      detail: "November payments",
      value: formatMoney(collectedInMonth(db, "brand_gpps", month)),
    },
    {
      href: "/invoices",
      brandId: "brand_gpfm",
      label: "GPFM collected",
      detail: "November payments",
      value: formatMoney(collectedInMonth(db, "brand_gpfm", month)),
    },
    {
      href: "/jobs?bucket=estimates",
      brandId: activeBrandId,
      label: `Open ${t("estimate", "plural", "lower")}`,
      detail: `${open.length} draft or sent`,
      value: formatMoney(openTotal),
    },
    {
      href: "/invoices?bucket=overdue",
      brandId: activeBrandId,
      label: "Overdue",
      detail: `${overdue.length} with a balance`,
      value: formatMoney(overdueTotal),
    },
  ];

  return (
    <div>
      <PageHeader
        eyebrow="Great Precision"
        title="Office book"
        description={`${formatOfficeDateLong(DEMO_TODAY)}. Revenue tiles include both brands. The day list follows the brand switcher.`}
      />
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {tiles.map((tile) => (
          <Link
            key={tile.label}
            href={tile.href}
            onClick={() => setActiveBrandId(tile.brandId)}
            className="rounded-2xl border border-border bg-card p-4 shadow-sm transition-colors hover:border-primary/40"
          >
            <p className="text-xs font-medium tracking-wide text-muted-foreground uppercase">{tile.label}</p>
            <p className="mt-2 font-serif text-2xl font-semibold">{tile.value}</p>
            <p className="mt-1 text-sm text-muted-foreground">{tile.detail}</p>
          </Link>
        ))}
      </div>
      <section className="mt-8">
        <h2 className="font-serif text-xl font-semibold">
          {brandOf(db, activeBrandId).shortName} {t("job", "plural", "lower")} today
        </h2>
        <ul className="mt-3 space-y-2">
          {stops.length === 0 ? (
            <li className="rounded-2xl border border-dashed px-4 py-6 text-sm text-muted-foreground">
              No stops on this brand today.
            </li>
          ) : (
            stops
              .sort((a, b) => a.startMinute - b.startMinute)
              .map((visit) => {
                const job = byId(db.jobs, visit.jobId);
                if (!job) return null;
                return (
                  <li key={visit.id}>
                    <Link
                      href={`/jobs/${job.id}`}
                      className="flex items-center justify-between gap-3 rounded-2xl border border-border bg-card px-4 py-3"
                    >
                      <span>
                        <span className="block text-sm font-medium">
                          {formatMinute(visit.startMinute)} · {customerName(db, job.customerId)}
                        </span>
                        <span className="block text-sm text-muted-foreground">
                          {job.title} · {propertyHeading(db, job.propertyId)} · {visit.tech.name}
                        </span>
                      </span>
                      <StatusChip status={job.status} />
                    </Link>
                  </li>
                );
              })
          )}
        </ul>
      </section>
    </div>
  );
}
