"use client";

import { useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { PageHeader } from "@/components/shell/page-header";
import { EmptyState, ErrorState } from "@/components/states";
import { ShareActions } from "@/components/documents/share-actions";
import { useBrandForRecord, useFieldOps } from "@/lib/data/store";
import { useTerms } from "@/lib/terminology-context";
import { brandOf, byId, customerName, invoiceMath, reminderRows } from "@/lib/data/selectors";
import { formatMoney, formatPercent } from "@/lib/money";
import { absoluteAppUrl } from "@/lib/public-url";
import { PayLink } from "@/components/invoices/pay-link";
import { formatOfficeDate } from "@/lib/format";

export function InvoiceList() {
  const { db, activeBrandId } = useFieldOps();
  const { t, docNumber } = useTerms();
  const params = useSearchParams();
  const bucket = params.get("bucket");
  if (!db) return null;
  const brand = brandOf(db, activeBrandId);
  const rows = db.invoices
    .filter((invoice) => invoice.brandId === activeBrandId)
    .filter((invoice) => (bucket === "overdue" ? invoiceMath(db, invoice).overdue : true))
    .sort((a, b) => b.number.localeCompare(a.number));

  return (
    <div>
      <PageHeader
        eyebrow={brand.shortName}
        title={bucket === "overdue" ? "Overdue" : t("invoice", "plural")}
        description={`${t("invoice")} numbers use the tenant prefix. GPFM keeps its own mark in front.`}
      />
      {rows.length === 0 ? (
        <EmptyState title="No invoices in this view" body="Approve an estimate and create an invoice, or switch brands." />
      ) : (
        <ul className="space-y-2">
          {rows.map((invoice) => {
            const math = invoiceMath(db, invoice);
            const job = byId(db.jobs, invoice.jobId);
            return (
              <li key={invoice.id}>
                <Link href={`/invoices/${invoice.id}`} className="block rounded-2xl border border-border bg-card px-4 py-3">
                  <span className="flex items-center justify-between gap-3">
                    <span className="font-medium">{docNumber(invoice.number, brand.code, "invoice")}</span>
                    <span className="text-sm">{math.overdue ? "Overdue" : invoice.status}</span>
                  </span>
                  <span className="mt-1 block text-sm text-muted-foreground">
                    {job ? customerName(db, job.customerId) : t("customer")} · balance {formatMoney(math.balanceCents)}
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

export function InvoiceDesk({ id }: { id: string }) {
  const { db, actions } = useFieldOps();
  const { t, docNumber } = useTerms();
  const invoice = db ? byId(db.invoices, id) : undefined;
  useBrandForRecord(invoice?.brandId);
  const [showInternal, setShowInternal] = useState(false);
  const [amount, setAmount] = useState("");
  const [method, setMethod] = useState<"check" | "cash">("check");
  if (!db) return null;
  if (!invoice) {
    return <ErrorState title={`${t("invoice")} not found`} body={`New ${t("invoice", "plural", "lower")} created in this session open from the ${t("estimate", "singular", "lower")}. Refreshing clears them.`} />;
  }
  const brand = brandOf(db, invoice.brandId);
  const job = byId(db.jobs, invoice.jobId);
  const customer = job ? byId(db.customers, job.customerId) : undefined;
  const math = invoiceMath(db, invoice);
  const payments = db.payments.filter((payment) => payment.invoiceId === invoice.id);
  const reminders = reminderRows(db, invoice.id);

  const record = async (kind: "check" | "cash") => {
    const cents = Math.round(Number(amount) * 100);
    try {
      await actions.recordPayment({
        invoiceId: invoice.id,
        amountCents: cents,
        method: kind,
        note: kind === "check" ? "Office check" : "Cash on site",
      });
      toast.success("Payment recorded");
      setAmount("");
    } catch {
      /* surfaced */
    }
  };

  return (
    <div>
      <PageHeader
        eyebrow={`${brand.shortName} · ${docNumber(invoice.number, brand.code, "invoice")}`}
        title={job?.title ?? t("invoice")}
        description={`Issued ${formatOfficeDate(invoice.issuedOn)} · due ${formatOfficeDate(invoice.dueOn)}. ${invoice.customerNote}`}
      />
      <div className="mb-4 flex items-center justify-between rounded-2xl border border-border bg-card px-4 py-3">
        <Label htmlFor="internal-toggle">Show internal cost and margin</Label>
        <Switch id="internal-toggle" checked={showInternal} onCheckedChange={setShowInternal} />
      </div>
      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_18rem]">
        <div>
          <ul className="space-y-2">
            {math.lines.map((line) => (
              <li key={line.id} className="rounded-2xl border border-border bg-card px-4 py-3">
                <div className="flex items-baseline gap-2">
                  <span className="font-medium">{line.name}</span>
                  <span className="text-sm text-muted-foreground">{line.qty} {line.unit}</span>
                  <span className="min-w-4 flex-1 border-b border-dotted border-border" aria-hidden />
                  <span className="tabular-nums">{formatMoney(Math.round(line.qty * line.unitPriceCents))}</span>
                </div>
                {showInternal ? (
                  <p className="mt-2 rounded-xl border border-dashed bg-muted px-3 py-2 text-sm">
                    Internal cost {formatMoney(Math.round(line.qty * line.unitCostCents))}
                  </p>
                ) : null}
              </li>
            ))}
          </ul>
          <dl className="mt-4 space-y-1 text-sm">
            <Line label="Subtotal" value={formatMoney(math.totals.subtotalCents)} />
            <Line label={`${brand.taxLabel} ${(invoice.taxRate * 100).toFixed(3)}%`} value={formatMoney(math.totals.taxCents)} />
            <Line label="Total" value={formatMoney(math.totals.totalCents)} />
            <Line label="Paid" value={formatMoney(math.paidCents)} />
            <Line label="Balance" value={formatMoney(math.balanceCents)} />
          </dl>
          {showInternal ? (
            <p className="mt-2 text-sm text-muted-foreground">
              Internal margin {formatMoney(math.totals.marginCents)} · {formatPercent(math.totals.marginRate)}
            </p>
          ) : null}
          <section className="mt-6">
            <h2 className="font-serif text-xl">Payments</h2>
            {payments.length === 0 ? (
              <div className="mt-2">
                <EmptyState title="No payments yet" body="Record a deposit, cash, or check, or open the mock card page." />
              </div>
            ) : (
              <ul className="mt-2 space-y-2">
                {payments.map((payment) => (
                  <li key={payment.id} className="rounded-xl bg-muted px-3 py-2 text-sm">
                    {formatOfficeDate(payment.paidOn)} · {payment.method} · {formatMoney(payment.amountCents)} · {payment.status}
                    {payment.note ? ` · ${payment.note}` : ""}
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
        <aside className="space-y-4">
          <div className="rounded-2xl border border-border bg-card p-4">
            <h2 className="font-medium">Collect</h2>
            <p className="mt-1 font-serif text-3xl">{formatMoney(math.balanceCents)}</p>
            <PayLink
              localId={invoice.id}
              number={docNumber(invoice.number, brand.code, "invoice")}
              brandCode={brand.code}
              balanceCents={math.balanceCents}
              dueOn={invoice.dueOn}
              customerName={customer?.displayName ?? ""}
              lines={math.lines.map((line) => ({ name: line.name, qty: line.qty, unitPriceCents: line.unitPriceCents }))}
            />
            {math.balanceCents > 0 ? (
              <>
                <Link href={`/pay/${invoice.payToken}`} className="mt-3 inline-flex h-11 w-full items-center justify-center rounded-lg bg-primary text-sm font-medium text-primary-foreground">
                  Pay with card
                </Link>
                <Button
                  variant="outline"
                  className="mt-2 h-11 w-full"
                  onClick={async () => {
                    const href = absoluteAppUrl(`/pay/${invoice.payToken}`);
                    await navigator.clipboard.writeText(href);
                    toast.success("Payment link copied");
                  }}
                >
                  Copy payment link
                </Button>
                <div className="mt-4 grid gap-2">
                  <Label htmlFor="partial">Deposit or partial amount</Label>
                  <Input id="partial" inputMode="decimal" value={amount} onChange={(event) => setAmount(event.target.value)} placeholder="0.00" className="h-11" />
                  <div className="flex gap-2" role="group" aria-label="Payment method">
                    {(["check", "cash"] as const).map((value) => (
                      <button
                        key={value}
                        type="button"
                        aria-pressed={method === value}
                        onClick={() => setMethod(value)}
                        className={`h-10 flex-1 rounded-lg border text-sm ${method === value ? "bg-primary text-primary-foreground" : ""}`}
                      >
                        {value}
                      </button>
                    ))}
                  </div>
                  <Button className="h-11" onClick={() => record(method)}>
                    Record {method}
                  </Button>
                </div>
              </>
            ) : (
              <p className="mt-2 text-sm text-muted-foreground">This invoice is paid.</p>
            )}
          </div>
          <div className="rounded-2xl border border-border bg-card p-4">
            <h2 className="font-medium">Automatic reminders</h2>
            <p className="mt-1 text-sm text-muted-foreground">Saved on the invoice. Nothing is sent in this prototype.</p>
            <ul className="mt-3 space-y-3">
              {reminders.map((rule) => (
                <li key={rule.id} className="flex items-center justify-between gap-3">
                  <Label htmlFor={rule.id} className="font-normal">
                    {rule.label}
                    <span className="block text-xs text-muted-foreground">{rule.channel}</span>
                  </Label>
                  <Switch
                    id={rule.id}
                    checked={rule.enabled}
                    onCheckedChange={(checked) => actions.setReminder(rule.id, checked)}
                  />
                </li>
              ))}
            </ul>
          </div>
          <ShareActions
            title={docNumber(invoice.number, brand.code, "invoice")}
            href={`/share/invoice/${invoice.shareToken}`}
            phone={customer?.phone}
            email={customer?.email ?? null}
            customerFirst={customer?.displayName.split(" ")[0] ?? "there"}
            brandName={brand.shortName}
          />
          {job ? <Link className="block text-sm underline" href={`/jobs/${job.id}`}>Back to the job</Link> : null}
        </aside>
      </div>
    </div>
  );
}

function Line({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-baseline gap-2">
      <dt>{label}</dt>
      <span className="min-w-4 flex-1 border-b border-dotted border-border" aria-hidden />
      <dd className="tabular-nums">{value}</dd>
    </div>
  );
}
