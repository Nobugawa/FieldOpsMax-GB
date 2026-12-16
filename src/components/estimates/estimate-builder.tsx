"use client";

import { useEffect, useMemo, useState } from "react";
import { TypeToConfirm } from "@/components/delete/type-to-confirm";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { PageHeader } from "@/components/shell/page-header";
import { ESTIMATE_SECTIONS, Fold, SectionControls, useSectionGroup } from "@/components/records/record-sections";
import { formatOfficeDate } from "@/lib/format";
import { ErrorState } from "@/components/states";
import { ShareActions } from "@/components/documents/share-actions";
import { useBrandForRecord, useFieldOps } from "@/lib/data/store";
import { useTerms } from "@/lib/terminology-context";
import {
  brandOf,
  byId,
  customerName,
  linesForOption,
  optionsFor,
  optionTotals,
} from "@/lib/data/selectors";
import { formatMoney, formatPercent, formatQty, lineAmountCents } from "@/lib/money";
import type { EstimateLine, LineKind } from "@/lib/data/types";

const KIND_LABEL: Record<LineKind, string> = {
  labor: "Labor",
  part: "Parts",
  material: "Materials",
};

export function EstimateBuilder({ id }: { id: string }) {
  const { db, actions } = useFieldOps();
  const { t, docNumber } = useTerms();
  const router = useRouter();
  const estimate = db?.estimates.find((item) => item.id === id);
  useBrandForRecord(estimate?.brandId);
  const options = db && estimate ? optionsFor(db, estimate.id) : [];
  const [optionId, setOptionId] = useState(estimate?.selectedOptionId ?? options[0]?.id ?? "");
  const [preview, setPreview] = useState(false);
  const sections = useSectionGroup(ESTIMATE_SECTIONS);
  const [bookOpen, setBookOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [thinking, setThinking] = useState(false);
  const [pendingLine, setPendingLine] = useState<EstimateLine | null>(null);
  useEffect(() => {
    if (estimate?.selectedOptionId) setOptionId(estimate.selectedOptionId);
  }, [estimate?.id, estimate?.selectedOptionId]);
  const activeOption = options.find((option) => option.id === optionId) ?? options[0];

  const lines = useMemo(() => {
    if (!db || !activeOption) return [];
    return linesForOption(db, activeOption.id);
  }, [activeOption, db]);

  if (!db) return null;
  if (!estimate) return <ErrorState title={`${t("estimate")} not found`} body={`That ${t("estimate", "singular", "lower")} is not in the sample book.`} />;
  const brand = brandOf(db, estimate.brandId);
  const job = byId(db.jobs, estimate.jobId);
  const customer = job ? byId(db.customers, job.customerId) : undefined;
  const totals = optionTotals(db, activeOption?.id ?? "", estimate.taxRate);
  const proposals = db.aiProposals.filter((item) => item.estimateId === estimate.id && !item.accepted);
  const invoice = db.invoices.find((item) => item.estimateId === estimate.id && item.status !== "void");
  const book = db.priceBook.filter((item) => item.brandId === estimate.brandId && item.active);
  const assemblies = db.assemblies.filter((item) => item.brandId === estimate.brandId);
  const filtered = book.filter((item) => `${item.name} ${item.sku} ${item.category}`.toLowerCase().includes(query.trim().toLowerCase()));

  const suggest = async () => {
    setThinking(true);
    await new Promise((resolve) => setTimeout(resolve, 700));
    try {
      await actions.requestAiSuggestions(estimate.id);
    } catch {
      /* surfaced in the shell */
    } finally {
      setThinking(false);
    }
  };

  const approve = async () => {
    if (!activeOption) return;
    try {
      await actions.selectOption(estimate.id, activeOption.id);
      await actions.approveEstimate(estimate.id);
      toast.success(`${t("estimate")} approved`);
    } catch {
      /* surfaced */
    }
  };

  const convert = async () => {
    try {
      const invoiceId = await actions.convertEstimateToInvoice(estimate.id);
      toast.success(`${t("invoice")} created`);
      router.push(`/invoices/${invoiceId}`);
    } catch {
      /* surfaced */
    }
  };

  return (
    <div>
      <PageHeader
        eyebrow={`${brand.shortName} · ${docNumber(estimate.number, brand.code, "estimate")}`}
        title={job?.title ?? t("estimate")}
        description={
          customer
            ? `${customerName(db, customer.id)} · ${estimate.status}. ${t("customer")} copy shows sell price and tax.`
            : undefined
        }
        actions={
          <Button variant={preview ? "default" : "outline"} className="h-10" aria-pressed={preview} onClick={() => setPreview((value) => !value)}>
            {preview ? "Back to office copy" : `${t("customer")} preview`}
          </Button>
        }
      />
      <SectionControls onExpandAll={() => sections.setAll(true)} onCollapseAll={() => sections.setAll(false)} />
      <section className="mb-4 rounded-2xl border border-border bg-card px-4 py-3">
        <h2 className="text-sm font-medium">Notes</h2>
        <p className="mt-1 whitespace-pre-wrap text-sm">{estimate.customerNote.trim() ? estimate.customerNote : "—"}</p>
      </section>
      <Fold title="More about this estimate" open={Boolean(sections.open["estimate-more"])} onToggle={(value) => sections.setOne("estimate-more", value)}>
        <dl className="grid gap-2 text-sm sm:grid-cols-2">
          <div className="rounded-xl bg-background px-3 py-2"><dt className="text-xs text-muted-foreground">Status</dt><dd>{estimate.status || "—"}</dd></div>
          <div className="rounded-xl bg-background px-3 py-2"><dt className="text-xs text-muted-foreground">Valid until</dt><dd>{estimate.validUntil ? formatOfficeDate(estimate.validUntil) : "—"}</dd></div>
          <div className="rounded-xl bg-background px-3 py-2 sm:col-span-2"><dt className="text-xs text-muted-foreground">Internal note</dt><dd className="whitespace-pre-wrap">{estimate.internalNote.trim() ? estimate.internalNote : "—"}</dd></div>
        </dl>
      </Fold>

      {options.length > 1 ? (
        <div className="mb-4 flex gap-2 overflow-x-auto" role="tablist" aria-label={`${t("estimate")} options`}>
          {options.map((option) => (
            <button
              key={option.id}
              type="button"
              role="tab"
              aria-selected={option.id === activeOption?.id}
              onClick={() => setOptionId(option.id)}
              className={`rounded-2xl border px-3 py-2 text-left text-sm ${option.id === activeOption?.id ? "border-primary bg-card" : "border-border bg-muted/50"}`}
            >
              <span className="block font-medium">{option.title}</span>
              <span className="text-muted-foreground">{option.recommended ? "Recommended" : option.summary}</span>
            </button>
          ))}
        </div>
      ) : null}

      {!preview ? (
        <section className="mb-4 rounded-2xl border border-dashed border-[var(--brass)] bg-accent/60 p-4">
          <p className="text-xs font-semibold tracking-[0.14em] text-accent-foreground uppercase">Mock · AI suggest</p>
          <p className="mt-1 text-sm">
            This does not call a model. It proposes scope from the sample notes and photos. Nothing hits the estimate until you accept it.
          </p>
          <Button className="mt-3 h-10" onClick={suggest} disabled={thinking}>
            {thinking ? "Reading notes…" : "Suggest scope from photos and notes"}
          </Button>
          {thinking ? <p className="mt-2 text-sm" role="status">Preparing a mock suggestion.</p> : null}
          <ul className="mt-3 space-y-2">
            {proposals.map((proposal) => (
              <li key={proposal.id} className="rounded-xl bg-card p-3">
                <p className="font-medium">{proposal.title}</p>
                <p className="text-sm text-muted-foreground">{proposal.rationale}</p>
                <div className="mt-2 flex gap-2">
                  <Button
                    className="h-10"
                    onClick={() => activeOption && actions.acceptAiProposal(proposal.id, activeOption.id).then(() => toast.success("Suggestion added"))}
                  >
                    Accept onto this option
                  </Button>
                  <Button variant="outline" className="h-10" onClick={() => actions.dismissAiProposal(proposal.id)}>
                    Dismiss
                  </Button>
                </div>
              </li>
            ))}
          </ul>
        </section>
      ) : (
        <p className="mb-4 rounded-2xl bg-card px-4 py-3 text-sm ring-1 ring-border">
          {t("customer")} preview. Internal cost and margin are hidden. Share the link when this looks right.
        </p>
      )}

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_18rem]">
        <div className="space-y-4">
          {(["labor", "part", "material"] as LineKind[]).map((kind) => {
            const group = lines.filter((line) => line.kind === kind);
            if (group.length === 0) return null;
            return (
              <section key={kind}>
                <h2 className="mb-2 text-xs font-semibold tracking-[0.14em] text-muted-foreground uppercase">{KIND_LABEL[kind]}</h2>
                <ul className="space-y-2">
                  {group.map((line) => (
                    <LineCard
                      key={line.id}
                      line={line}
                      preview={preview}
                      onQty={(qty) => actions.updateLine(line.id, { qty })}
                      onPrice={(unitPriceCents) => actions.updateLine(line.id, { unitPriceCents })}
                      onRemove={() => {
                        const sell = lineAmountCents(line.qty, line.unitPriceCents);
                        if (sell >= db.settings.largeDeleteThresholdCents) setPendingLine(line);
                        else actions.removeLine(line.id).then(() => toast.success("Moved to trash")).catch(() => undefined);
                      }}
                    />
                  ))}
                </ul>
              </section>
            );
          })}
          {!preview ? (
            <Button variant="outline" className="h-11" onClick={() => setBookOpen(true)}>
              Add from {t("priceBook", "singular", "lower")}
            </Button>
          ) : null}
        </div>
        <aside className="h-fit rounded-2xl border border-border bg-card p-4 lg:sticky lg:top-24">
          <h2 className="font-serif text-xl font-semibold">Totals</h2>
          <dl className="mt-3 space-y-1 text-sm">
            <Row label="Labor" value={formatMoney(totals.byKind.labor)} />
            <Row label="Parts" value={formatMoney(totals.byKind.part)} />
            <Row label="Materials" value={formatMoney(totals.byKind.material)} />
            <Row label="Subtotal" value={formatMoney(totals.subtotalCents)} />
            <Row label={`${brand.taxLabel} ${(brand.taxRate * 100).toFixed(3)}%`} value={formatMoney(totals.taxCents)} />
            <Row label="Total" value={formatMoney(totals.totalCents)} strong />
          </dl>
          {!preview ? (
            <div className="mt-3 rounded-xl border border-dashed bg-muted p-3 text-sm">
              <p className="text-xs font-semibold tracking-wide uppercase">Internal</p>
              <p className="mt-1">Cost {formatMoney(totals.costCents)}</p>
              <p>Margin {formatMoney(totals.marginCents)} · {formatPercent(totals.marginRate)}</p>
            </div>
          ) : null}
          <div className="mt-4 grid gap-2">
            {estimate.status !== "approved" ? (
              <Button className="h-11" onClick={approve}>Approve this option</Button>
            ) : (
              <p className="text-sm text-muted-foreground">Approved.</p>
            )}
            {estimate.status === "draft" ? (
              <Button variant="outline" className="h-11" onClick={() => actions.sendEstimate(estimate.id).then(() => toast.success("Marked sent"))}>
                Mark sent
              </Button>
            ) : null}
            {invoice ? (
              <Link href={`/invoices/${invoice.id}`} className="inline-flex h-11 items-center justify-center rounded-lg border border-border text-sm font-medium">
                Open {docNumber(invoice.number, brand.code, "invoice")}
              </Link>
            ) : (
              <Button variant="outline" className="h-11" onClick={convert}>
                Create invoice
              </Button>
            )}
            {job ? <Link className="text-center text-sm underline" href={`/jobs/${job.id}`}>Back to the job</Link> : null}
          </div>
          <div className="mt-4">
            <ShareActions
              title={docNumber(estimate.number, brand.code, "estimate")}
              href={`/share/estimate/${estimate.shareToken}`}
              phone={customer?.phone}
              email={customer?.email ?? null}
              customerFirst={customer?.displayName.split(" ")[0] ?? "there"}
              brandName={brand.shortName}
            />
          </div>
        </aside>
      </div>

      <TypeToConfirm
        open={pendingLine != null}
        title="Delete a large line"
        description="This line is at or above the threshold in Settings. It moves to trash and can be restored."
        expected={pendingLine?.name ?? ""}
        confirmLabel="Move to trash"
        onOpenChange={(open) => {
          if (!open) setPendingLine(null);
        }}
        onConfirm={async () => {
          if (!pendingLine) return;
          await actions.removeLine(pendingLine.id);
          toast.success("Moved to trash");
        }}
      />
      <Sheet open={bookOpen} onOpenChange={setBookOpen}>
        <SheetContent side="bottom" className="max-h-[85vh] overflow-y-auto rounded-t-3xl">
          <SheetHeader>
            <SheetTitle>{brand.shortName} {t("priceBook", "singular", "lower")}</SheetTitle>
            <SheetDescription>Items and bundles copy onto the open option at today’s sell price.</SheetDescription>
          </SheetHeader>
          <div className="px-4 pb-6">
            <Input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search labor, parts, materials" aria-label={`Search ${t("priceBook", "singular", "lower")}`} className="h-11" />
            <h3 className="mt-4 text-xs font-semibold tracking-wide uppercase">Bundles</h3>
            <ul className="mt-2 space-y-2">
              {assemblies.map((assembly) => (
                <li key={assembly.id}>
                  <button
                    type="button"
                    className="w-full rounded-xl border border-border px-3 py-2 text-left"
                    onClick={() => {
                      if (!activeOption) return;
                      actions.addAssembly(activeOption.id, assembly.id).then(() => toast.success("Bundle added"));
                    }}
                  >
                    <span className="block font-medium">{assembly.name}</span>
                    <span className="text-sm text-muted-foreground">{assembly.description}</span>
                  </button>
                </li>
              ))}
            </ul>
            <h3 className="mt-4 text-xs font-semibold tracking-wide uppercase">Items</h3>
            <ul className="mt-2 max-w-[640px] overflow-hidden rounded-xl border border-border">
              {filtered.map((item) => (
                <li key={item.id}>
                  <button
                    type="button"
                    className="flex w-full items-baseline gap-2 px-3 py-2 text-left odd:bg-muted/70"
                    onClick={() => {
                      if (!activeOption) return;
                      actions.addPriceBookLine(activeOption.id, item.id).then(() => toast.success("Line added"));
                    }}
                  >
                    <span className="font-medium">{item.name}</span>
                    <span className="text-xs text-muted-foreground">{KIND_LABEL[item.kind]}</span>
                    <span className="tabular-nums">{formatMoney(item.unitPriceCents)}</span>
                  </button>
                </li>
              ))}
            </ul>
          </div>
        </SheetContent>
      </Sheet>
    </div>
  );
}

function LineCard({
  line,
  preview,
  onQty,
  onPrice,
  onRemove,
}: {
  line: EstimateLine;
  preview: boolean;
  onQty: (qty: number) => void;
  onPrice: (cents: number) => void;
  onRemove: () => void;
}) {
  const sell = lineAmountCents(line.qty, line.unitPriceCents);
  const cost = lineAmountCents(line.qty, line.unitCostCents);
  const margin = sell > 0 ? (sell - cost) / sell : null;
  return (
    <li className="rounded-2xl border border-border bg-card p-3">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="font-medium">{line.name}</p>
          {line.description ? <p className="text-sm text-muted-foreground">{line.description}</p> : null}
        </div>
        {!preview ? (
          <button type="button" className="text-sm text-muted-foreground underline" onClick={onRemove}>
            Remove
          </button>
        ) : null}
      </div>
      <div className="mt-2 flex flex-wrap items-center gap-2">
        {!preview ? (
          <button type="button" className="size-9 rounded-lg border" aria-label={`Decrease ${line.name}`} onClick={() => onQty(Math.max(0.5, Math.round((line.qty - 0.5) * 10) / 10))}>
            −
          </button>
        ) : null}
        <span className="text-sm">
          {formatQty(line.qty)} {line.unit}
        </span>
        {!preview ? (
          <button type="button" className="size-9 rounded-lg border" aria-label={`Increase ${line.name}`} onClick={() => onQty(Math.round((line.qty + 0.5) * 10) / 10)}>
            +
          </button>
        ) : null}
        <label className="ml-auto text-sm">
          <span className="mr-2 text-muted-foreground">Sell</span>
          {preview ? (
            formatMoney(line.unitPriceCents)
          ) : (
            <input
              aria-label={`Sell price for ${line.name}`}
              defaultValue={(line.unitPriceCents / 100).toFixed(2)}
              key={line.unitPriceCents}
              onBlur={(event) => {
                const next = Math.round(Number(event.target.value) * 100);
                if (Number.isFinite(next)) onPrice(next);
              }}
              className="h-9 w-24 rounded-lg border border-input px-2 text-right"
            />
          )}
        </label>
      </div>
      {!preview ? (
        <div className="mt-2 rounded-xl border border-dashed bg-muted px-3 py-2 text-sm">
          <p className="text-xs font-semibold tracking-wide uppercase">Internal</p>
          <p>Cost {formatMoney(cost)} · line sell {formatMoney(sell)} · margin {formatPercent(margin)}</p>
        </div>
      ) : null}
    </li>
  );
}

function Row({ label, value, strong }: { label: string; value: string; strong?: boolean }) {
  return (
    <div className={`flex items-baseline gap-2 ${strong ? "pt-1 text-base font-semibold" : ""}`}>
      <dt>{label}</dt>
      <span className="min-w-4 flex-1 border-b border-dotted border-border" aria-hidden />
      <dd className="tabular-nums">{value}</dd>
    </div>
  );
}
