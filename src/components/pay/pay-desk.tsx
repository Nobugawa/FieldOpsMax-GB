"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { BrandMark } from "@/components/brand-mark";
import { ErrorState, LoadingOffice } from "@/components/states";
import { Button } from "@/components/ui/button";
import { useFieldOps } from "@/lib/data/store";
import { useTerms } from "@/lib/terminology-context";
import { brandOf, byId, invoiceMath } from "@/lib/data/selectors";
import { formatMoney } from "@/lib/money";

export function PayDesk({ token }: { token: string }) {
  const { db, ready, actions, lockBrand } = useFieldOps();
  const { t, docNumber } = useTerms();
  const invoice = db?.invoices.find((item) => item.payToken === token);
  const [phase, setPhase] = useState<"ready" | "working" | "declined">("ready");
  useEffect(() => {
    if (!invoice) return;
    lockBrand(invoice.brandId);
    return () => lockBrand(null);
  }, [invoice, lockBrand]);

  if (!ready || !db) return <LoadingOffice />;
  if (!invoice) return <ErrorState title="Payment link not recognized" body="This sample link does not match an invoice." />;
  const brand = brandOf(db, invoice.brandId);
  const math = invoiceMath(db, invoice);
  const job = byId(db.jobs, invoice.jobId);

  const pay = async (status: "succeeded" | "failed") => {
    setPhase("working");
    try {
      await actions.recordPayment({
        invoiceId: invoice.id,
        amountCents: math.balanceCents,
        method: "card",
        status,
        note: status === "succeeded" ? "Mock hosted card payment" : "Mock decline",
      });
      setPhase(status === "succeeded" ? "ready" : "declined");
    } catch {
      setPhase("declined");
    }
  };

  return (
    <main className="mx-auto flex min-h-screen max-w-md flex-col justify-center px-4 py-10">
      <p className="text-xs font-semibold tracking-[0.16em] text-muted-foreground uppercase">Hosted payment page · mock</p>
      <div className="mt-3">
        <BrandMark brand={brand} />
      </div>
      <h1 className="mt-6 font-serif text-3xl font-semibold">{docNumber(invoice.number, brand.code, "invoice")}</h1>
      <p className="mt-1 text-sm text-muted-foreground">{job?.title}</p>
      <p className="mt-4 font-serif text-4xl">{formatMoney(math.balanceCents)}</p>
      <p className="mt-4 text-sm leading-relaxed">
        In production this screen is Stripe Checkout or Stripe Elements. Card numbers stay with Stripe, so Field Ops Max stays out of PCI scope. This prototype never collects a card.
      </p>
      {math.balanceCents <= 0 ? (
        <p className="mt-6 rounded-2xl bg-card p-4 text-sm ring-1 ring-border">This {t("invoice", "singular", "lower")} is paid. Nothing is due.</p>
      ) : (
        <div className="mt-6 grid gap-2">
          <Button className="h-12" disabled={phase === "working"} onClick={() => pay("succeeded")}>
            {phase === "working" ? "Contacting the mock host…" : `Simulate successful payment`}
          </Button>
          <Button variant="outline" className="h-12" disabled={phase === "working"} onClick={() => pay("failed")}>
            Simulate a declined card
          </Button>
        </div>
      )}
      {phase === "declined" ? (
        <p role="alert" className="mt-3 text-sm text-destructive">
          The mock card was declined. The balance is unchanged.
        </p>
      ) : null}
      <Link href={`/invoices/${invoice.id}`} className="mt-6 text-sm underline">
        Return to the office {t("invoice", "singular", "lower")}
      </Link>
      <Link href={`/share/invoice/${invoice.shareToken}`} className="mt-2 text-sm underline">
        {t("customer")} {t("invoice", "singular", "lower")}
      </Link>
    </main>
  );
}
