"use client";

import { summarizeAudit, type AuditRow } from "@/lib/audit-summary";
import { formatEt } from "@/lib/format";

export function AuditHistory({ rows, extra = [] }: { rows: AuditRow[]; extra?: { at: string; text: string }[] }) {
  const lines = [...summarizeAudit(rows), ...extra].sort((a, b) => new Date(b.at).getTime() - new Date(a.at).getTime());
  return (
    <details className="mt-8 max-w-[720px] rounded-2xl border border-border bg-card px-3 py-2">
      <summary className="cursor-pointer text-sm font-medium">History (audit trail)</summary>
      <ul className="mt-3 space-y-2 text-sm">
        {lines.length === 0 ? <li className="text-muted-foreground">No recorded changes yet.</li> : lines.map((line) => (
          <li key={`${line.at}-${line.text}`}>{formatEt(line.at)}: {line.text}</li>
        ))}
      </ul>
    </details>
  );
}
