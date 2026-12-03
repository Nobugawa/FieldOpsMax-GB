"use client";

import { useEffect, useState } from "react";
import { PageHeader } from "@/components/shell/page-header";
import { useCanvass } from "@/lib/canvass/store";
import { readDiagnostics, subscribeDiagnostics, type Diagnostic } from "@/lib/diagnostics";
import { useSession } from "@/lib/supabase/auth";
import { COLUMN_MAP } from "@/lib/canvass-repo";
import { formatEt } from "@/lib/format";

export function DiagnosticsScreen() {
  const { email, ready } = useSession();
  const { source, notice, pending, membership, online } = useCanvass();
  const [items, setItems] = useState<Diagnostic[]>([]);

  useEffect(() => {
    setItems(readDiagnostics());
    return subscribeDiagnostics(() => setItems(readDiagnostics()));
  }, []);

  return (
    <div>
      <PageHeader
        eyebrow="Settings"
        title="Diagnostics"
        description="Canvass sync problems land here, including a column the app did not expect. Nothing on this page is uploaded by itself."
      />
      <dl className="grid max-w-[720px] gap-2 text-sm">
        <div className="flex justify-between gap-3 rounded-xl bg-card px-3 py-2"><dt>Auth</dt><dd>{ready ? (email || "Signed out") : "Checking session…"}</dd></div>
        <div className="flex justify-between gap-3 rounded-xl bg-muted/60 px-3 py-2"><dt>Canvass</dt><dd>{source}</dd></div>
        <div className="flex justify-between gap-3 rounded-xl bg-card px-3 py-2"><dt>Tenant</dt><dd className="truncate">{membership?.tenantId || "—"}</dd></div>
        <div className="flex justify-between gap-3 rounded-xl bg-muted/60 px-3 py-2"><dt>Staff</dt><dd>{membership ? `${membership.displayName} · ${membership.role}` : "—"}</dd></div>
        <div className="flex justify-between gap-3 rounded-xl bg-card px-3 py-2"><dt>Network</dt><dd>{online ? "Online" : "Offline"} · {pending} waiting</dd></div>
      </dl>
      {notice ? <p className="mt-3 max-w-[720px] text-sm">{notice}</p> : null}
      <h2 className="mt-6 text-lg font-semibold">Recent notes</h2>
      {items.length === 0 ? <p className="mt-2 text-sm text-muted-foreground">No column or sync errors in this session.</p> : (
        <ul className="mt-2 max-w-[720px] space-y-2">
          {items.map((item) => (
            <li key={`${item.at}-${item.message}`} className="rounded-xl border border-border bg-card px-3 py-2 text-sm">
              <p className="font-medium">{item.message}</p>
              <p className="text-xs text-muted-foreground">{formatEt(item.at)}</p>
              {item.detail ? <p className="mt-1 break-words">{item.detail}</p> : null}
            </li>
          ))}
        </ul>
      )}
      <h2 className="mt-6 text-lg font-semibold">Column map</h2>
      <p className="mt-1 max-w-[720px] text-sm text-muted-foreground">App field to database column. Edit src/lib/canvass-repo.ts if a name changes.</p>
      <pre className="mt-2 max-w-[720px] overflow-x-auto rounded-xl bg-muted p-3 text-xs">{JSON.stringify(COLUMN_MAP, null, 2)}</pre>
    </div>
  );
}
