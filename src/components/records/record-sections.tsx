"use client";

import { useEffect, useState, type ReactNode } from "react";

const PREFIX = "fom.section.";

export const CUSTOMER_SECTIONS = ["customer-more", "customer-locations", "customer-contacts"] as const;
export const JOB_SECTIONS = ["job-more"] as const;
export const INVOICE_SECTIONS = ["invoice-more"] as const;
export const ESTIMATE_SECTIONS = ["estimate-more"] as const;

function stored(id: string): boolean {
  try {
    return window.localStorage.getItem(PREFIX + id) === "1";
  } catch {
    return false;
  }
}

function remember(id: string, open: boolean) {
  try {
    window.localStorage.setItem(PREFIX + id, open ? "1" : "0");
  } catch {
    /* private mode */
  }
}

export function useSectionGroup(ids: readonly string[]) {
  const key = ids.join("|");
  const [open, setOpen] = useState<Record<string, boolean>>({});
  useEffect(() => {
    const next: Record<string, boolean> = {};
    for (const id of key.split("|")) next[id] = stored(id);
    setOpen(next);
  }, [key]);
  function setOne(id: string, value: boolean) {
    remember(id, value);
    setOpen((current) => ({ ...current, [id]: value }));
  }
  function setAll(value: boolean) {
    const next: Record<string, boolean> = {};
    for (const id of ids) {
      remember(id, value);
      next[id] = value;
    }
    setOpen(next);
  }
  return { open, setOne, setAll };
}

export function SectionControls({ onExpandAll, onCollapseAll }: { onExpandAll: () => void; onCollapseAll: () => void }) {
  return (
    <div className="mb-3 flex flex-wrap gap-2">
      <button type="button" className="h-11 rounded-lg border border-[#5c564c] bg-white px-3 text-sm" onClick={onExpandAll}>Expand all</button>
      <button type="button" className="h-11 rounded-lg border border-[#5c564c] bg-white px-3 text-sm" onClick={onCollapseAll}>Collapse all</button>
    </div>
  );
}

export function Fold({ title, open, onToggle, children }: { title: string; open: boolean; onToggle: (open: boolean) => void; children: ReactNode }) {
  return (
    <section className="mt-4 rounded-2xl border border-border bg-card">
      <div className="flex items-center justify-between gap-3 px-4 py-3">
        <h2 className="text-lg font-semibold">{title}</h2>
        <button type="button" className="h-11 shrink-0 rounded-lg border border-[#5c564c] bg-white px-3 text-sm" aria-expanded={open} onClick={() => onToggle(!open)}>
          {open ? "Collapse" : "Expand"}
        </button>
      </div>
      {open ? <div className="border-t border-border px-4 py-3">{children}</div> : null}
    </section>
  );
}
