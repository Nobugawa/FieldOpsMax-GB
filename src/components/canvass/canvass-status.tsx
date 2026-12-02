"use client";

import Link from "next/link";
import { useCanvass } from "@/lib/canvass/store";

export function CanvassStatus() {
  const { source, notice, pending, syncing, online, flush } = useCanvass();
  const chip = source !== "live" ? "" : syncing ? "Syncing…" : !online ? `Offline · ${pending} waiting` : pending ? `${pending} waiting to sync` : "Synced";
  return (
    <div className="mb-3 grid max-w-[720px] gap-2">
      {source !== "live" ? (
        <p role="status" className="rounded-xl bg-[#f3e6c8] px-3 py-2 text-sm">
          Demo data — sign in to see your list. <Link href="/login" className="underline">Sign in</Link>
        </p>
      ) : null}
      {notice ? <p role="status" className="rounded-xl bg-muted px-3 py-2 text-sm">{notice}</p> : null}
      {chip ? (
        <p className="text-xs text-muted-foreground">
          {chip}
          {pending && online ? (
            <button type="button" className="ml-2 underline" onClick={flush}>Sync now</button>
          ) : null}
        </p>
      ) : null}
    </div>
  );
}
