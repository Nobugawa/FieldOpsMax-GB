"use client";

import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import {
  DEFAULT_TERMINOLOGY,
  TERMINOLOGY_STORAGE_KEY,
  formatDocNumber,
  jobDisplayNumber,
  mergeTerminology,
  termText,
  type TermCap,
  type TermForm,
  type TermKey,
  type TermPair,
  type Terminology,
} from "@/lib/terminology";

type TerminologyValue = {
  terminology: Terminology;
  t: (key: TermKey, form?: TermForm, cap?: TermCap) => string;
  docNumber: (stored: string, brandCode: string, kind: "estimate" | "invoice") => string;
  jobNumber: (jobId: string, brandCode: string) => string;
  setTerm: (key: TermKey, pair: TermPair) => void;
  setPrefix: (key: "job" | "estimate" | "invoice", value: string) => void;
  resetTerm: (key: TermKey) => void;
  resetAll: () => void;
  applyPreset: (terminology: Terminology) => void;
};

const TerminologyContext = createContext<TerminologyValue | null>(null);

export function TerminologyProvider({ children }: { children: ReactNode }) {
  const [terminology, setTerminology] = useState<Terminology>(DEFAULT_TERMINOLOGY);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(TERMINOLOGY_STORAGE_KEY);
      if (raw) setTerminology(mergeTerminology(JSON.parse(raw)));
    } catch {
      /* keep defaults */
    }
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    localStorage.setItem(TERMINOLOGY_STORAGE_KEY, JSON.stringify(terminology));
  }, [hydrated, terminology]);

  const value = useMemo<TerminologyValue>(
    () => ({
      terminology,
      t: (key, form, cap) => termText(terminology, key, form, cap),
      docNumber: (stored, brandCode, kind) => formatDocNumber(stored, brandCode, terminology.prefixes[kind]),
      jobNumber: (jobId, brandCode) => jobDisplayNumber(jobId, brandCode, terminology.prefixes.job),
      setTerm: (key, pair) =>
        setTerminology((current) => ({
          ...current,
          terms: { ...current.terms, [key]: { singular: pair.singular, plural: pair.plural } },
        })),
      setPrefix: (key, prefix) =>
        setTerminology((current) => ({ ...current, prefixes: { ...current.prefixes, [key]: prefix } })),
      resetTerm: (key) =>
        setTerminology((current) => ({
          ...current,
          terms: { ...current.terms, [key]: { ...DEFAULT_TERMINOLOGY.terms[key] } },
        })),
      resetAll: () => setTerminology(structuredClone(DEFAULT_TERMINOLOGY)),
      applyPreset: (next) => setTerminology(structuredClone(next)),
    }),
    [terminology],
  );

  return <TerminologyContext.Provider value={value}>{children}</TerminologyContext.Provider>;
}

export function useTerms(): TerminologyValue {
  const value = useContext(TerminologyContext);
  if (!value) throw new Error("useTerms must be used inside TerminologyProvider");
  return value;
}
