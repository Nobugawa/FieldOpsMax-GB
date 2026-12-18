"use client";

import { createContext, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { clearImported, readImported, writeImported } from "@/lib/canvass/idb";
import { MOCK_CANVASS } from "@/lib/canvass/mock";
import { enqueueOutbox, readOutbox, removeOutbox, type OutboxItem } from "@/lib/canvass/outbox";
import { stageForOutcome, type CanvassBusiness, type CanvassDataset, type CanvassVisit } from "@/lib/canvass/types";
import { isOfflineError, loadLiveCanvass, saveLiveProspect, saveLiveStage, saveLiveVisit, updateLiveVisit, type Membership, type NewProspectInput } from "@/lib/canvass-repo";
import { logDiagnostic } from "@/lib/diagnostics";
import { useSession } from "@/lib/supabase/auth";

type Source = "mock" | "device" | "live";

type CanvassValue = {
  ready: boolean;
  source: Source;
  data: CanvassDataset;
  notice: string;
  pending: number;
  syncing: boolean;
  online: boolean;
  membership: Membership | null;
  importDataset: (data: CanvassDataset) => Promise<void>;
  clearDeviceData: () => Promise<void>;
  logVisit: (businessId: string, visit: CanvassVisit, asLead?: boolean) => void;
  markStage: (businessId: string, stage: string) => void;
  acceptLead: (businessId: string) => void;
  acceptCustomer: (businessId: string) => void;
  markConverted: (businessId: string, customerId: string, name: string) => void;
  editVisit: (businessId: string, visitId: string, patch: Partial<CanvassVisit>) => void;
  addProspect: (business: CanvassBusiness, input: NewProspectInput) => Promise<void>;
  flush: () => void;
};

const CanvassContext = createContext<CanvassValue | null>(null);
const EMPTY: CanvassDataset = { businesses: [], plazas: [], loops: [], referrals: [], bids: [] };

export function CanvassProvider({ children }: { children: ReactNode }) {
  const { client, ready: authReady, session } = useSession();
  const [source, setSource] = useState<Source>("mock");
  const [data, setData] = useState<CanvassDataset>(MOCK_CANVASS);
  const [ready, setReady] = useState(false);
  const [notice, setNotice] = useState("");
  const [pending, setPending] = useState(0);
  const [syncing, setSyncing] = useState(false);
  const [online, setOnline] = useState(true);
  const [membership, setMembership] = useState<Membership | null>(null);
  const membershipRef = useRef<Membership | null>(null);
  const sourceRef = useRef<Source>("mock");
  const flushing = useRef(false);
  membershipRef.current = membership;
  sourceRef.current = source;

  useEffect(() => {
    setOnline(typeof navigator === "undefined" ? true : navigator.onLine);
    const on = () => setOnline(true);
    const off = () => setOnline(false);
    window.addEventListener("online", on);
    window.addEventListener("offline", off);
    return () => {
      window.removeEventListener("online", on);
      window.removeEventListener("offline", off);
    };
  }, []);

  useEffect(() => {
    if (!authReady) return;
    let cancel = false;
    (async () => {
      try {
        if (session) {
          const loaded = await loadLiveCanvass(client);
          if (cancel) return;
          setMembership(loaded.membership);
          setData(loaded.membership ? loaded.data : EMPTY);
          setSource("live");
          setNotice(loaded.notice);
        } else {
          setMembership(null);
          const saved = await readImported();
          if (cancel) return;
          if (saved?.businesses?.length) {
            setData(saved);
            setSource("device");
          } else {
            setData(MOCK_CANVASS);
            setSource("mock");
          }
          setNotice("");
        }
      } catch (error) {
        const message = error instanceof Error ? error.message : String(error);
        logDiagnostic("Canvass load failed", message);
        if (!cancel) {
          setSource("live");
          setData(EMPTY);
          setNotice(message);
        }
      } finally {
        if (!cancel) setReady(true);
      }
      const queued = await readOutbox().catch(() => []);
      if (!cancel) setPending(queued.length);
    })();
    return () => {
      cancel = true;
    };
  }, [authReady, client, session]);

  async function flushQueue() {
    if (flushing.current || sourceRef.current !== "live" || !membershipRef.current) return;
    if (typeof navigator !== "undefined" && navigator.onLine === false) return;
    flushing.current = true;
    setSyncing(true);
    try {
      const items = await readOutbox();
      setPending(items.length);
      for (const item of items) {
        try {
          await sendItem(item);
          await removeOutbox(item.id);
        } catch (error) {
          if (isOfflineError(error)) break;
          logDiagnostic("Outbox item failed", error instanceof Error ? error.message : String(error));
          await removeOutbox(item.id);
        }
      }
      const left = await readOutbox();
      setPending(left.length);
    } finally {
      flushing.current = false;
      setSyncing(false);
    }
  }

  async function sendItem(item: OutboxItem) {
    const member = membershipRef.current;
    if (!member) throw new Error("No staff membership");
    if (item.kind === "visit" && item.visit) {
      await saveLiveVisit(client, member, item.businessId, item.visit, {
        asLead: Boolean(item.asLead),
        makeCustomer: Boolean(item.makeCustomer),
        customerName: item.customerName,
      });
      return;
    }
    if (item.patch) {
      const patch = { ...item.patch };
      if (patch.stage === "lead") {
        patch.lead_confirmed_by = member.staffId;
        patch.lead_confirmed_at = new Date().toISOString();
      }
      await saveLiveStage(client, item.businessId, patch);
    }
  }

  useEffect(() => {
    if (source === "live" && online) void flushQueue();
    // flushQueue closes over the latest client via render.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [source, online, membership, session]);

  function applyLocal(next: CanvassDataset) {
    setData(next);
    if (sourceRef.current === "device") writeImported(next).catch(() => undefined);
  }

  function withBusiness(businessId: string, change: (business: CanvassBusiness, next: CanvassDataset) => void) {
    const next = structuredClone(data);
    const business = next.businesses.find((item) => item.id === businessId);
    if (!business) return null;
    change(business, next);
    applyLocal(next);
    return business;
  }

  async function queue(item: OutboxItem) {
    await enqueueOutbox(item);
    const items = await readOutbox();
    setPending(items.length);
  }

  const value = useMemo<CanvassValue>(
    () => ({
      ready,
      source,
      data,
      notice,
      pending,
      syncing,
      online,
      membership,
      importDataset: async (imported) => {
        await writeImported(imported);
        if (sourceRef.current !== "live") {
          setData(imported);
          setSource("device");
        }
      },
      clearDeviceData: async () => {
        await clearImported();
        if (sourceRef.current !== "live") {
          setData(MOCK_CANVASS);
          setSource("mock");
        }
      },
      logVisit: (businessId, visit, asLead) => {
        const business = withBusiness(businessId, (row) => {
          row.visits.unshift(visit);
          if (asLead) {
            row.stage = "lead";
            row.leadAt = visit.at;
          } else {
            const stage = stageForOutcome(visit.outcome);
            if (stage) row.stage = stage;
          }
          if (visit.followUp) row.followUp = visit.followUp;
        });
        if (sourceRef.current !== "live" || !business) return;
        const item: OutboxItem = {
          id: visit.id,
          kind: "visit",
          businessId,
          visit,
          asLead: Boolean(asLead),
          customerName: business.name,
          enqueuedAt: new Date().toISOString(),
        };
        const member = membershipRef.current;
        if (!member || (typeof navigator !== "undefined" && navigator.onLine === false)) {
          void queue(item);
          return;
        }
        void saveLiveVisit(client, member, businessId, visit, { asLead: Boolean(asLead), makeCustomer: false, customerName: business.name })
          .catch((error) => {
            if (isOfflineError(error)) void queue(item);
            else logDiagnostic("Visit was not saved on the server", error instanceof Error ? error.message : String(error));
          });
      },
      markStage: (businessId, stage) => {
        withBusiness(businessId, (row) => {
          row.stage = stage;
        });
      },
      acceptLead: (businessId) => {
        const at = new Date().toISOString();
        withBusiness(businessId, (row) => {
          row.leadAt = at;
          row.stage = "lead";
        });
        if (sourceRef.current !== "live") return;
        const patch = { stage: "lead", stage_source: "lead_conversion", lead_at: at };
        const member = membershipRef.current;
        if (!member || (typeof navigator !== "undefined" && navigator.onLine === false)) {
          void queue({ id: crypto.randomUUID(), kind: "stage", businessId, patch, enqueuedAt: at });
          return;
        }
        void saveLiveStage(client, businessId, { ...patch, lead_confirmed_by: member.staffId, lead_confirmed_at: at }).catch((error) => {
          logDiagnostic("Lead was not saved", error instanceof Error ? error.message : String(error));
        });
      },
      editVisit: (businessId, visitId, patch) => {
        withBusiness(businessId, (row) => {
          const visit = row.visits.find((item) => item.id === visitId);
          if (!visit) return;
          Object.assign(visit, patch, { updatedAt: new Date().toISOString() });
        });
        if (sourceRef.current !== "live") return;
        const body: Record<string, unknown> = {};
        if (patch.outcome) body.outcome = patch.outcome;
        if (patch.outcomes) body.outcomes = patch.outcomes;
        if (patch.spokeWith !== undefined) body.spoke_with = patch.spokeWith;
        if (patch.role !== undefined) body.spoke_with_role = patch.role;
        if (patch.notes !== undefined) body.notes = patch.notes;
        if (patch.followUp !== undefined) body.follow_up_date = patch.followUp || null;
        if (patch.at) body.visited_at = patch.at;
        void updateLiveVisit(client, visitId, body).catch((error) => {
          logDiagnostic("Visit edit was not saved", error instanceof Error ? error.message : String(error));
        });
      },
      markConverted: (businessId, customerId, name) => {
        withBusiness(businessId, (row) => {
          row.customerId = customerId;
          row.customerName = name;
          row.customFields = { ...row.customFields, customer_id: customerId };
        });
      },
      acceptCustomer: (businessId) => {
        const at = new Date().toISOString();
        const name = data.businesses.find((item) => item.id === businessId)?.name ?? "";
        withBusiness(businessId, (row) => {
          row.customerName = row.name;
          row.stage = "won";
        });
        if (sourceRef.current !== "live") return;
        const patch = { stage: "won", stage_source: "manual", customer_name: name };
        if (typeof navigator !== "undefined" && navigator.onLine === false) {
          void queue({ id: crypto.randomUUID(), kind: "stage", businessId, patch, enqueuedAt: at });
          return;
        }
        void saveLiveStage(client, businessId, patch).catch((error) => {
          logDiagnostic("Customer conversion was not saved", error instanceof Error ? error.message : String(error));
        });
      },
      addProspect: async (business, input) => {
        if (sourceRef.current === "live") {
          const member = membershipRef.current;
          if (!member) throw new Error("This email is not on the staff list.");
          try {
            await saveLiveProspect(client, member, input);
          } catch (error) {
            if (!isOfflineError(error)) throw error;
            logDiagnostic("Prospect kept on this device", error instanceof Error ? error.message : String(error));
          }
        }
        setData((current) => {
          const next = { ...current, businesses: [...current.businesses, business] };
          if (sourceRef.current === "device") void writeImported(next);
          return next;
        });
      },
      flush: () => {
        void flushQueue();
      },
    }),
    [client, data, membership, notice, online, pending, ready, source, syncing],
  );

  return <CanvassContext.Provider value={value}>{children}</CanvassContext.Provider>;
}

export function useCanvass(): CanvassValue {
  const value = useContext(CanvassContext);
  if (!value) throw new Error("useCanvass must be used inside CanvassProvider");
  return value;
}
