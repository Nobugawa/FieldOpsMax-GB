"use client";

import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { mirrorInvoice, paymentProcessor } from "@/lib/payments";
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
  const [message, setMessage] = useState(session && !demo ? "" : "Payments not set up");
  const [testMode, setTestMode] = useState(false);
  const [ready, setReady] = useState(false);
  const [url, setUrl] = useState("");
  const [busy, setBusy] = useState(false);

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
      setReady(true);
    }).catch(() => {
      if (!cancel) {
        setMessage("Payments not set up");
        setReady(true);
      }
    });
    return () => { cancel = true; };
  }, [demo, session]);

  async function create() {
    setBusy(true);
    setUrl("");
    try {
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
        return;
      }
      if (mirrored.status === "paid") {
        setMessage("This invoice is already paid in Stripe.");
        return;
      }
      const link = await paymentProcessor("stripe").createPayLink(getSupabase(), mirrored.id);
      setUrl(link.url);
      setTestMode(link.testMode);
      setMessage("");
    } catch (reason) {
      setMessage(reason instanceof Error ? reason.message : "Payments not set up");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="mt-3">
      {testMode ? <p className="mb-2 inline-flex rounded-full bg-[#f3e6c8] px-2 py-1 text-xs font-medium">Test mode</p> : null}
      {message ? <p className="text-sm">{message}</p> : null}
      {ready && !message ? (
        <Button type="button" className="h-11 w-full" disabled={busy || balanceCents <= 0} onClick={() => void create()}>
          {busy ? "Creating…" : "Get pay link"}
        </Button>
      ) : null}
      {url ? (
        <div className="mt-2">
          <a className="block truncate text-sm underline" href={url}>{url}</a>
          <Button type="button" variant="outline" className="mt-2 h-11 w-full" onClick={() => { void navigator.clipboard.writeText(url); toast.success("Pay link copied"); }}>
            Copy pay link
          </Button>
        </div>
      ) : null}
    </div>
  );
}
