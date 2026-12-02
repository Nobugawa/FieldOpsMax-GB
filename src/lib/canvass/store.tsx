"use client";

import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { clearImported, readImported, writeImported } from "@/lib/canvass/idb";
import { MOCK_CANVASS } from "@/lib/canvass/mock";
import { stageForOutcome, type CanvassBusiness, type CanvassDataset, type CanvassVisit } from "@/lib/canvass/types";

type CanvassValue = {
  ready: boolean;
  source: "mock" | "device";
  data: CanvassDataset;
  importDataset: (data: CanvassDataset) => Promise<void>;
  clearDeviceData: () => Promise<void>;
  logVisit: (businessId: string, visit: CanvassVisit, asLead?: boolean) => void;
  markStage: (businessId: string, stage: CanvassBusiness["stage"]) => void;
  acceptLead: (businessId: string) => void;
  acceptCustomer: (businessId: string) => void;
};

const CanvassContext = createContext<CanvassValue | null>(null);

export function CanvassProvider({ children }: { children: ReactNode }) {
  const [source, setSource] = useState<"mock" | "device">("mock");
  const [data, setData] = useState<CanvassDataset>(MOCK_CANVASS);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    readImported()
      .then((saved) => {
        if (saved?.businesses?.length) {
          setData(saved);
          setSource("device");
        }
      })
      .catch(() => undefined)
      .finally(() => setReady(true));
  }, []);

  function persist(next: CanvassDataset, nextSource: "mock" | "device") {
    setData(next);
    setSource(nextSource);
    if (nextSource === "device") writeImported(next).catch(() => undefined);
  }

  const value = useMemo<CanvassValue>(
    () => ({
      ready,
      source,
      data,
      importDataset: async (imported) => {
        await writeImported(imported);
        setData(imported);
        setSource("device");
      },
      clearDeviceData: async () => {
        await clearImported();
        setData(MOCK_CANVASS);
        setSource("mock");
      },
      logVisit: (businessId, visit, asLead) => {
        const next = structuredClone(data);
        const business = next.businesses.find((item) => item.id === businessId);
        if (!business) return;
        business.visits.unshift(visit);
        const stage = stageForOutcome(visit.outcome);
        if (stage) business.stage = stage;
        if (visit.followUp) business.followUp = visit.followUp;
        if (asLead) business.leadAt = visit.at;
        persist(next, source);
      },
      markStage: (businessId, stage) => {
        const next = structuredClone(data);
        const business = next.businesses.find((item) => item.id === businessId);
        if (!business) return;
        business.stage = stage;
        persist(next, source);
      },
      acceptLead: (businessId) => {
        const next = structuredClone(data);
        const business = next.businesses.find((item) => item.id === businessId);
        if (!business) return;
        business.leadAt = new Date().toISOString();
        business.stage = "estimate";
        persist(next, source);
      },
      acceptCustomer: (businessId) => {
        const next = structuredClone(data);
        const business = next.businesses.find((item) => item.id === businessId);
        if (!business) return;
        business.customerName = business.name;
        business.stage = "won";
        persist(next, source);
      },
    }),
    [data, ready, source],
  );

  return <CanvassContext.Provider value={value}>{children}</CanvassContext.Provider>;
}

export function useCanvass(): CanvassValue {
  const value = useContext(CanvassContext);
  if (!value) throw new Error("useCanvass must be used inside CanvassProvider");
  return value;
}
