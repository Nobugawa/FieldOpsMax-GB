"use client";

import { useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { EmbeddedCard } from "@/components/invoices/embedded-card";
import { mirrorInvoice, paymentProcessor } from "@/lib/payments";
import { publishableTestKey } from "@/lib/payments-status";
import { getSupabase } from "@/lib/supabase/client";
import { useSession } from "@/lib/supabase/auth";

export function PayLink({
  localId,
  number,
  brandCode,
  balanceCents,
  dueOn,
  customerName,
  lines,
}: {
  localId: string;
  number: string;
  brandCode: string;
  balanceCents: number;
  dueOn: string;
  customerName: string;
  lines: { name: string; qty: number; unitPriceCents: number }[];
}) {
  const { session, demo } = useSession();
  const params = useSearchParams();
  const [message, setMessage] = useState(session && !demo ? "" : "Payments not set up");
  const [cardMessage, setCardMessage] = useState("");
  const [testMode, setTestMode] = useState(false);
  const [ready, setReady] = useState(false);
  const [publishableKey, setPublishableKey] = useState<string | null>(publishableTestKey(process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY));
  const [url, setUrl] = useState("");
  const [busy, setBusy] = useState<"link" | "card" | null>(null);
  const [clientSecret, setClientSecret] = useState("");

  useEffect(() => {
    if (params.get("paid") === "1") toast.success("Card checkout returned. Stripe records the payment when the webhook arrives.");
    if (params.get("checkout") === "return") toast.success("Stripe checkout finished. The webhook records the payment.");
  }, [params]);

  useEffect(() => {
    if (!session || demo) {
      setMessage("Payments not set up");
      setReady(true);
      return;
    }
    let cancel = false;
    paymentProcessor("stripe").status(getSupabase()).then((status) => {
      if (cancel) return;
      setTestMode(status.testMode);
      setMessage(status.configured ? "" : status.message);
      const key = publishableTestKey(process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY) ?? status.publishableKey;
      setPublishableKey(key);
      if (status.configured && !key) setCardMessage("In-app card form not set up");
      setReady(true);
    }).catch(() => {
      if (!cancel) {
        setMessage("Payments not set up");
        setReady(true);
      }
    });
    return () => { cancel = true; };
  }, [demo, session]);

  async function mirroredId(): Promise<string | null> {
    const mirrored = await mirrorInvoice(getSupabase(), {
      externalId: localId,
      number,
      brandCode,
      totalCents: balanceCents,
      dueOn,
      customerName,
      lines,
    });
    if ("unavailable" in mirrored) {
      setMessage(mirrored.unavailable);
      return null;
    }
    if (mirrored.status === "paid") {
      setMessage("This invoice is already paid in Stripe.");
      return null;
    }
    return mirrored.id;
  }

  async function createLink() {
    setBusy("link");
    setUrl("");
    try {
      const id = await mirroredId();
      if (!id) return;
      const link = await paymentProcessor("stripe").createPayLink(getSupabase(), id);
      setUrl(link.url);
      setTestMode(link.testMode);
      setMessage("");
    } catch (reason) {
      setMessage(reason instanceof Error ? reason.message : "Payments not set up");
    } finally {
      setBusy(null);
    }
  }

  async function openCard() {
    if (!publishableKey) {
      setCardMessage("In-app card form not set up");
      return;
    }
    setBusy("card");
    try {
      const id = await mirroredId();
      if (!id) return;
      const session = await paymentProcessor("stripe").createEmbeddedSession(getSupabase(), id);
      setClientSecret(session.clientSecret);
      setTestMode(session.testMode);
    } catch (reason) {
      setCardMessage(reason instanceof Error ? reason.message : "In-app card form not set up");
    } finally {
      setBusy(null);
    }
  }

  return (
    <div className="mt-3">
      {testMode ? <p className="mb-2 inline-flex rounded-full bg-[#f3e6c8] px-2 py-1 text-xs font-medium">Test mode</p> : null}
      {message ? <p className="text-sm">{message}</p> : null}
      {ready && !message ? (
        <div className="grid gap-2">
          <Button type="button" className="h-11 w-full" disabled={busy !== null || balanceCents <= 0} onClick={() => void createLink()}>
            {busy === "link" ? "Creating…" : "Get pay link"}
          </Button>
          <Button type="button" variant="outline" className="h-11 w-full" disabled={busy !== null || balanceCents <= 0 || !publishableKey} onClick={() => void openCard()}>
            {busy === "card" ? "Opening…" : "Take card here"}
          </Button>
          {cardMessage ? <p className="text-sm">{cardMessage}</p> : null}
        </div>
      ) : null}
      {url ? (
        <div className="mt-2">
          <a className="block truncate text-sm underline" href={url}>{url}</a>
          <Button type="button" variant="outline" className="mt-2 h-11 w-full" onClick={() => { void navigator.clipboard.writeText(url); toast.success("Pay link copied"); }}>
            Copy pay link
          </Button>
        </div>
      ) : null}
      <Dialog open={Boolean(clientSecret)} onOpenChange={(open) => { if (!open) setClientSecret(""); }}>
        <DialogContent className="max-h-[85vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Take card here</DialogTitle>
          </DialogHeader>
          {testMode ? <p className="inline-flex w-fit rounded-full bg-[#f3e6c8] px-2 py-1 text-xs font-medium">Test mode</p> : null}
          {clientSecret && publishableKey ? <EmbeddedCard publishableKey={publishableKey} clientSecret={clientSecret} /> : null}
        </DialogContent>
      </Dialog>
    </div>
  );
}
