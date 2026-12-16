"use client";

import { useEffect, useState } from "react";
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
import { PayLink } from "@/components/invoices/pay-link";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { confirmPaymentText } from "@/lib/payment-ledger";
import { saveManualPayment, type MirrorInvoice } from "@/lib/payments";
import { getSupabase } from "@/lib/supabase/client";
import { useSession } from "@/lib/supabase/auth";
import { formatEt, formatOfficeDate } from "@/lib/format";
import { Fold, INVOICE_SECTIONS, SectionControls, useSectionGroup } from "@/components/records/record-sections";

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
  const [checkNumber, setCheckNumber] = useState("");
  const [paidOn, setPaidOn] = useState(todayEt());
  const [note, setNote] = useState("");
  const [confirm, setConfirm] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [voidId, setVoidId] = useState<string | null>(null);
  const [voidText, setVoidText] = useState("");
  const sections = useSectionGroup(INVOICE_SECTIONS);
  const { session, demo } = useSession();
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

  const mirror: MirrorInvoice = {
    externalId: invoice.id,
    number: docNumber(invoice.number, brand.code, "invoice"),
    brandCode: brand.code,
    totalCents: math.balanceCents,
    dueOn: invoice.dueOn,
    customerName: customer?.displayName ?? "",
    lines: math.lines.map((line) => ({ name: line.name, qty: line.qty, unitPriceCents: line.unitPriceCents })),
  };
  const cents = Math.round(Number(amount) * 100);
  const amountLabel = formatMoney(Number.isFinite(cents) ? cents : 0);
  const invoiceNumber = docNumber(invoice.number, brand.code, "invoice");

  async function syncRemote(localId: string, remoteId: string | null | undefined, voidedAt?: string | null) {
    if (!session || demo) return;
    const payment = payments.find((item) => item.id === localId);
    const saved = await saveManualPayment(getSupabase(), mirror, {
      remoteId,
      amountCents: payment?.amountCents ?? cents,
      method: payment?.method ?? method,
      checkNumber: payment?.checkNumber ?? checkNumber,
      note: payment?.note ?? note,
      paidOn: payment?.paidOn ?? paidOn,
      voidedAt,
    });
    if (saved && !remoteId) await actions.setPaymentRemote(localId, saved);
  }

  const record = async () => {
    const localId = `pmt_${crypto.randomUUID()}`;
    try {
      await actions.recordPayment({
        id: localId,
        invoiceId: invoice.id,
        amountCents: cents,
        method,
        note,
        checkNumber: method === "check" ? checkNumber.trim() : undefined,
        paidOn,
      });
      toast.success("Payment recorded");
      setConfirm("");
      setAmount("");
      setCheckNumber("");
      setNote("");
      void syncRemote(localId, null);
    } catch {
      setConfirm("");
    }
  };

  return (
    <div>
      <PageHeader
        eyebrow={`${brand.shortName} · ${docNumber(invoice.number, brand.code, "invoice")}`}
        title={job?.title ?? t("invoice")}
        description={`Issued ${formatOfficeDate(invoice.issuedOn)} · due ${formatOfficeDate(invoice.dueOn)}.`}
      />
      <SectionControls onExpandAll={() => sections.setAll(true)} onCollapseAll={() => sections.setAll(false)} />
      <section className="mb-4 rounded-2xl border border-border bg-card px-4 py-3">
        <h2 className="text-sm font-medium">Notes</h2>
        <p className="mt-1 whitespace-pre-wrap text-sm">{invoice.customerNote.trim() ? invoice.customerNote : "—"}</p>
      </section>
      <Fold title="More about this invoice" open={Boolean(sections.open["invoice-more"])} onToggle={(value) => sections.setOne("invoice-more", value)}>
        <dl className="grid gap-2 text-sm sm:grid-cols-2">
          <div className="rounded-xl bg-background px-3 py-2"><dt className="text-xs text-muted-foreground">Status</dt><dd>{invoice.status || "—"}</dd></div>
          <div className="rounded-xl bg-background px-3 py-2"><dt className="text-xs text-muted-foreground">Tax rate</dt><dd>{invoice.taxRate ? `${(invoice.taxRate * 100).toFixed(3)}%` : "—"}</dd></div>
        </dl>
      </Fold>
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
                <EmptyState title="No payments yet" body="Record a deposit, cash, or check, or send a Stripe pay link." />
              </div>
            ) : (
              <ul className="mt-2 space-y-2">
                {payments.map((payment) => {
                  const locked = Boolean(payment.stripeCheckoutSessionId);
                  return (
                    <li key={payment.id} className={`rounded-xl bg-muted px-3 py-2 text-sm ${payment.voidedAt ? "line-through opacity-70" : ""}`}>
                      <p>
                        {formatOfficeDate(payment.paidOn)} · {payment.method}
                        {payment.checkNumber ? ` #${payment.checkNumber}` : ""} · {formatMoney(payment.amountCents)}
                        {payment.voidedAt ? " · voided" : ` · ${payment.status}`}
                        {payment.note ? ` · ${payment.note}` : ""}
                      </p>
                      {payment.editedAt ? (
                        <p className="no-underline">
                          <Link className="underline" href={`/jobs/${invoice.jobId}`}>edited {formatEt(payment.editedAt)}</Link>
                        </p>
                      ) : null}
                      {locked ? <p className="text-xs text-muted-foreground no-underline">Card payment from Stripe. Refunds come later.</p> : null}
                      {!locked && !payment.voidedAt ? (
                        <span className="mt-1 flex gap-3 no-underline">
                          <button type="button" className="underline" onClick={() => setEditingId(payment.id)}>Edit</button>
                          <button type="button" className="underline" onClick={() => { setVoidId(payment.id); setVoidText(""); }}>Void</button>
                        </span>
                      ) : null}
                    </li>
                  );
                })}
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
                      className={`h-11 flex-1 rounded-lg border text-sm ${method === value ? "bg-primary text-primary-foreground" : ""}`}
                    >
                      {value}
                    </button>
                  ))}
                </div>
                {method === "check" ? (
                  <>
                    <Label htmlFor="check-no">Check #</Label>
                    <Input id="check-no" value={checkNumber} onChange={(event) => setCheckNumber(event.target.value)} className="h-11" required />
                  </>
                ) : (
                  <>
                    <Label htmlFor="cash-note">Note</Label>
                    <Input id="cash-note" value={note} onChange={(event) => setNote(event.target.value)} className="h-11" />
                  </>
                )}
                <Label htmlFor="paid-on">Received</Label>
                <Input id="paid-on" type="date" value={paidOn} onChange={(event) => setPaidOn(event.target.value)} className="h-11" />
                <Button className="h-11" onClick={() => {
                  if (!Number.isFinite(cents) || cents <= 0) return;
                  if (method === "check" && !checkNumber.trim()) return;
                  setConfirm(confirmPaymentText({ method, checkNumber, amountLabel, invoiceNumber }));
                }}>
                  Record {method}
                </Button>
              </div>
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
      <Dialog open={Boolean(confirm)} onOpenChange={(open) => { if (!open) setConfirm(""); }}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Record this payment?</DialogTitle>
            <DialogDescription>{confirm}</DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" className="h-11" onClick={() => setConfirm("")}>Cancel</Button>
            <Button className="h-11" onClick={() => void record()}>Confirm</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      <PaymentEditor
        payment={payments.find((item) => item.id === editingId) ?? null}
        invoiceNumber={invoiceNumber}
        onClose={() => setEditingId(null)}
        onSave={async (patch) => {
          await actions.updatePayment({ paymentId: patch.id, ...patch });
          const current = payments.find((item) => item.id === patch.id);
          if (session && !demo) {
            const saved = await saveManualPayment(getSupabase(), mirror, {
              remoteId: current?.remoteId,
              amountCents: patch.amountCents,
              method: patch.method,
              checkNumber: patch.checkNumber,
              note: patch.note,
              paidOn: patch.paidOn,
              voidedAt: null,
            });
            if (saved && !current?.remoteId) await actions.setPaymentRemote(patch.id, saved);
          }
          setEditingId(null);
        }}
      />
      <Dialog open={Boolean(voidId)} onOpenChange={(open) => { if (!open) setVoidId(null); }}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Void this payment?</DialogTitle>
            <DialogDescription>Type void to confirm. The row stays on the list and drops out of the balance.</DialogDescription>
          </DialogHeader>
          <Input value={voidText} onChange={(event) => setVoidText(event.target.value)} aria-label="Type void" className="h-11" />
          <DialogFooter>
            <Button variant="outline" className="h-11" onClick={() => setVoidId(null)}>Cancel</Button>
            <Button className="h-11" disabled={voidText.trim().toLowerCase() !== "void"} onClick={() => {
              if (!voidId) return;
              const current = payments.find((item) => item.id === voidId);
              void actions.voidPayment(voidId).then(() => {
                void syncRemote(voidId, current?.remoteId, new Date().toISOString());
                setVoidId(null);
              });
            }}>Void</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function PaymentEditor({
  payment,
  invoiceNumber,
  onClose,
  onSave,
}: {
  payment: { id: string; amountCents: number; method: "check" | "cash" | "card" | "ach"; checkNumber?: string; note: string; paidOn: string } | null;
  invoiceNumber: string;
  onClose: () => void;
  onSave: (patch: { id: string; amountCents: number; method: "check" | "cash"; checkNumber: string; note: string; paidOn: string }) => Promise<void>;
}) {
  const [amount, setAmount] = useState("");
  const [method, setMethod] = useState<"check" | "cash">("check");
  const [checkNumber, setCheckNumber] = useState("");
  const [note, setNote] = useState("");
  const [paidOn, setPaidOn] = useState("");
  const [confirm, setConfirm] = useState(false);
  useEffect(() => {
    if (!payment) return;
    setAmount((payment.amountCents / 100).toFixed(2));
    setMethod(payment.method === "cash" ? "cash" : "check");
    setCheckNumber(payment.checkNumber ?? "");
    setNote(payment.note);
    setPaidOn(payment.paidOn);
    setConfirm(false);
  }, [payment]);
  const cents = Math.round(Number(amount) * 100);
  return (
    <Dialog open={Boolean(payment)} onOpenChange={(open) => { if (!open) onClose(); }}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{confirm ? "Save this change?" : "Edit payment"}</DialogTitle>
          <DialogDescription>
            {confirm ? confirmPaymentText({ method, checkNumber, amountLabel: formatMoney(cents), invoiceNumber }) : "Amount, method, check number, date, and note."}
          </DialogDescription>
        </DialogHeader>
        {confirm ? null : (
          <div className="grid gap-2">
            <Label htmlFor="edit-amount">Amount</Label>
            <Input id="edit-amount" value={amount} onChange={(event) => setAmount(event.target.value)} className="h-11" />
            <div className="flex gap-2">
              {(["check", "cash"] as const).map((value) => (
                <button key={value} type="button" aria-pressed={method === value} onClick={() => setMethod(value)} className={`h-11 flex-1 rounded-lg border text-sm ${method === value ? "bg-primary text-primary-foreground" : ""}`}>{value}</button>
              ))}
            </div>
            {method === "check" ? <Input value={checkNumber} onChange={(event) => setCheckNumber(event.target.value)} aria-label="Check number" className="h-11" /> : null}
            <Input type="date" value={paidOn} onChange={(event) => setPaidOn(event.target.value)} aria-label="Received date" className="h-11" />
            <Input value={note} onChange={(event) => setNote(event.target.value)} aria-label="Note" className="h-11" />
          </div>
        )}
        <DialogFooter>
          <Button variant="outline" className="h-11" onClick={() => confirm ? setConfirm(false) : onClose()}>Cancel</Button>
          <Button className="h-11" onClick={() => {
            if (!payment) return;
            if (!confirm) {
              if (method === "check" && !checkNumber.trim()) return;
              if (!Number.isFinite(cents) || cents <= 0) return;
              setConfirm(true);
              return;
            }
            void onSave({ id: payment.id, amountCents: cents, method, checkNumber, note, paidOn });
          }}>Confirm</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function todayEt(): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "America/New_York", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());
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
