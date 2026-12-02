"use client";

import { useEffect } from "react";
import Link from "next/link";
import { BrandMark } from "@/components/brand-mark";
import { ErrorState, LoadingOffice } from "@/components/states";
import { useFieldOps } from "@/lib/data/store";
import { useTerms } from "@/lib/terminology-context";
import {
  brandOf,
  byId,
  customerName,
  invoiceMath,
  linesForOption,
  optionsFor,
  optionTotals,
  propertyHeading,
} from "@/lib/data/selectors";
import { cityLine, formatOfficeDate } from "@/lib/format";
import { formatMoney, formatQty } from "@/lib/money";

export function CustomerEstimate({ token }: { token: string }) {
  const { db, ready, lockBrand } = useFieldOps();
  const { t, docNumber } = useTerms();
  const estimate = db?.estimates.find((item) => item.shareToken === token);
  useEffect(() => {
    if (!estimate) return;
    lockBrand(estimate.brandId);
    return () => lockBrand(null);
  }, [estimate, lockBrand]);
  if (!ready || !db) return <LoadingOffice />;
  if (!estimate) return <ErrorState title="Link not recognized" body={`This sample link does not match an ${t("estimate", "singular", "lower")}.`} />;
  const brand = brandOf(db, estimate.brandId);
  const job = byId(db.jobs, estimate.jobId);
  const customer = job ? byId(db.customers, job.customerId) : undefined;
  const options = optionsFor(db, estimate.id);
  return (
    <article className="mx-auto max-w-2xl px-4 py-8">
      <BrandMark brand={brand} />
      <p className="mt-6 text-xs font-semibold tracking-[0.16em] text-muted-foreground uppercase">{t("estimate")} {docNumber(estimate.number, brand.code, "estimate")}</p>
      <h1 className="mt-1 font-serif text-3xl font-semibold">{job?.title}</h1>
      <p className="mt-2 text-sm text-muted-foreground">
        {customer ? customerName(db, customer.id) : ""}
        {job ? ` · ${propertyHeading(db, job.propertyId)}` : ""}
      </p>
      <p className="mt-4 text-sm">{estimate.customerNote}</p>
      <div className="mt-6 space-y-4">
        {options.map((option) => {
          const totals = optionTotals(db, option.id, estimate.taxRate);
          const lines = linesForOption(db, option.id);
          return (
            <section key={option.id} className="rounded-3xl border border-border bg-card p-4">
              <h2 className="font-serif text-xl">{option.title}</h2>
              <p className="text-sm text-muted-foreground">{option.recommended ? "Recommended. " : ""}{option.summary}</p>
              <ul className="mt-3 space-y-2 text-sm">
                {lines.map((line) => (
                  <li key={line.id} className="flex justify-between gap-3">
                    <span>
                      {line.name}
                      <span className="block text-muted-foreground">
                        {formatQty(line.qty)} {line.unit}
                      </span>
                    </span>
                    <span>{formatMoney(Math.round(line.qty * line.unitPriceCents))}</span>
                  </li>
                ))}
              </ul>
              <p className="mt-3 flex justify-between text-sm">
                <span>{brand.taxLabel} {(estimate.taxRate * 100).toFixed(3)}%</span>
                <span>{formatMoney(totals.taxCents)}</span>
              </p>
              <p className="mt-1 flex justify-between font-semibold">
                <span>Total</span>
                <span>{formatMoney(totals.totalCents)}</span>
              </p>
            </section>
          );
        })}
      </div>
      <p className="mt-6 text-xs text-muted-foreground">
        {brand.legalName} · {brand.street}, {cityLine(brand.city, brand.state, brand.postalCode)} · {brand.phone}
      </p>
    </article>
  );
}

export function CustomerInvoice({ token }: { token: string }) {
  const { db, ready, lockBrand } = useFieldOps();
  const { t, docNumber } = useTerms();
  const invoice = db?.invoices.find((item) => item.shareToken === token);
  useEffect(() => {
    if (!invoice) return;
    lockBrand(invoice.brandId);
    return () => lockBrand(null);
  }, [invoice, lockBrand]);
  if (!ready || !db) return <LoadingOffice />;
  if (!invoice) return <ErrorState title="Link not recognized" body={`This sample link does not match an ${t("invoice", "singular", "lower")}.`} />;
  const brand = brandOf(db, invoice.brandId);
  const job = byId(db.jobs, invoice.jobId);
  const customer = job ? byId(db.customers, job.customerId) : undefined;
  const math = invoiceMath(db, invoice);
  return (
    <article className="mx-auto max-w-2xl px-4 py-8">
      <BrandMark brand={brand} />
      <p className="mt-6 text-xs font-semibold tracking-[0.16em] text-muted-foreground uppercase">{t("invoice")} {docNumber(invoice.number, brand.code, "invoice")}</p>
      <h1 className="mt-1 font-serif text-3xl font-semibold">{job?.title}</h1>
      <p className="mt-2 text-sm text-muted-foreground">
        {customer ? customerName(db, customer.id) : ""} · due {formatOfficeDate(invoice.dueOn)}
      </p>
      <ul className="mt-6 space-y-2 text-sm">
        {math.lines.map((line) => (
          <li key={line.id} className="flex justify-between gap-3">
            <span>
              {line.name}
              <span className="block text-muted-foreground">{formatQty(line.qty)} {line.unit}</span>
            </span>
            <span>{formatMoney(Math.round(line.qty * line.unitPriceCents))}</span>
          </li>
        ))}
      </ul>
      <p className="mt-4 flex justify-between text-sm">
        <span>{brand.taxLabel}</span>
        <span>{formatMoney(math.totals.taxCents)}</span>
      </p>
      <p className="flex justify-between font-semibold">
        <span>Total</span>
        <span>{formatMoney(math.totals.totalCents)}</span>
      </p>
      <p className="flex justify-between text-sm">
        <span>Paid</span>
        <span>{formatMoney(math.paidCents)}</span>
      </p>
      <p className="mt-2 flex justify-between font-serif text-2xl">
        <span>Balance</span>
        <span>{formatMoney(math.balanceCents)}</span>
      </p>
      {math.balanceCents > 0 ? (
        <Link href={`/pay/${invoice.payToken}`} className="mt-6 inline-flex h-12 items-center rounded-xl bg-primary px-5 font-medium text-primary-foreground">
          Pay {formatMoney(math.balanceCents)}
        </Link>
      ) : (
        <p className="mt-6 text-sm">Paid. Thank you.</p>
      )}
    </article>
  );
}
