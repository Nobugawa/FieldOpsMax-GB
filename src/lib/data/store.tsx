"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { createMemoryRepository } from "@/lib/data/memory-repository";
import type { FieldOpsRepository } from "@/lib/data/repository";
import type {
  Database,
  NewCustomerInput,
  Photo,
  RecordPaymentInput,
  RescheduleInput,
  VisitStatus,
} from "@/lib/data/types";

type FieldOpsValue = {
  ready: boolean;
  db: Database | null;
  error: string | null;
  clearError: () => void;
  activeBrandId: string;
  setActiveBrandId: (brandId: string) => void;
  lockBrand: (brandId: string | null) => void;
  displayBrandId: string;
  actions: {
    rescheduleVisit: (input: RescheduleInput) => Promise<void>;
    setVisitStatus: (visitId: string, status: VisitStatus) => Promise<void>;
    sendOnMyWay: (visitId: string) => Promise<string>;
    toggleChecklist: (itemId: string) => Promise<void>;
    addPhoto: (visitId: string, kind: Photo["kind"]) => Promise<void>;
    saveSignature: (visitId: string, signedName: string, dataUrl: string) => Promise<void>;
    createCustomer: (input: NewCustomerInput) => Promise<string | null>;
    addPriceBookLine: (optionId: string, priceBookItemId: string) => Promise<void>;
    addAssembly: (optionId: string, assemblyId: string) => Promise<void>;
    updateLine: (lineId: string, patch: { qty?: number; unitPriceCents?: number }) => Promise<void>;
    removeLine: (lineId: string) => Promise<void>;
    selectOption: (estimateId: string, optionId: string) => Promise<void>;
    sendEstimate: (estimateId: string) => Promise<void>;
    approveEstimate: (estimateId: string) => Promise<void>;
    requestAiSuggestions: (estimateId: string) => Promise<void>;
    acceptAiProposal: (proposalId: string, optionId: string) => Promise<void>;
    dismissAiProposal: (proposalId: string) => Promise<void>;
    convertEstimateToInvoice: (estimateId: string) => Promise<string>;
    recordPayment: (input: RecordPaymentInput) => Promise<void>;
    setReminder: (reminderId: string, enabled: boolean) => Promise<void>;
  };
};

const FieldOpsContext = createContext<FieldOpsValue | null>(null);

export function FieldOpsProvider({ children }: { children: ReactNode }) {
  const repo = useMemo<FieldOpsRepository>(() => createMemoryRepository(), []);
  const [db, setDb] = useState<Database | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [activeBrandId, setActiveBrandId] = useState("brand_gpps");
  const [lockedBrandId, setLockedBrandId] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    repo.load().then((next) => {
      if (!cancelled) setDb(next);
    });
    return () => {
      cancelled = true;
    };
  }, [repo]);

  const run = useCallback(
    async <T,>(work: (current: Database) => Promise<T>, pick: (result: T) => Database): Promise<T> => {
      if (!db) throw new Error("The office book is still opening.");
      try {
        const result = await work(db);
        setDb(pick(result));
        setError(null);
        return result;
      } catch (caught) {
        const message = caught instanceof Error ? caught.message : "That action did not save.";
        setError(message);
        throw caught;
      }
    },
    [db],
  );

  const actions = useMemo<FieldOpsValue["actions"]>(
    () => ({
      rescheduleVisit: (input) => run((current) => repo.rescheduleVisit(current, input), (next) => next).then(() => undefined),
      setVisitStatus: (visitId, status) =>
        run((current) => repo.setVisitStatus(current, visitId, status), (next) => next).then(() => undefined),
      sendOnMyWay: async (visitId) => {
        const result = await run((current) => repo.sendOnMyWay(current, visitId), (next) => next.db);
        return result.message;
      },
      toggleChecklist: (itemId) => run((current) => repo.toggleChecklist(current, itemId), (next) => next).then(() => undefined),
      addPhoto: (visitId, kind) => run((current) => repo.addPhoto(current, visitId, kind), (next) => next).then(() => undefined),
      saveSignature: (visitId, signedName, dataUrl) =>
        run((current) => repo.saveSignature(current, visitId, signedName, dataUrl), (next) => next).then(() => undefined),
      createCustomer: async (input) => {
        const next = await run((current) => repo.createCustomer(current, input), (value) => value);
        const digits = input.phone.replace(/\D/g, "");
        return next.customers.find((customer) => customer.phone.replace(/\D/g, "") === digits)?.id ?? null;
      },
      addPriceBookLine: (optionId, priceBookItemId) =>
        run((current) => repo.addPriceBookLine(current, optionId, priceBookItemId), (next) => next).then(() => undefined),
      addAssembly: (optionId, assemblyId) =>
        run((current) => repo.addAssembly(current, optionId, assemblyId), (next) => next).then(() => undefined),
      updateLine: (lineId, patch) => run((current) => repo.updateLine(current, lineId, patch), (next) => next).then(() => undefined),
      removeLine: (lineId) => run((current) => repo.removeLine(current, lineId), (next) => next).then(() => undefined),
      selectOption: (estimateId, optionId) =>
        run((current) => repo.selectOption(current, estimateId, optionId), (next) => next).then(() => undefined),
      sendEstimate: (estimateId) => run((current) => repo.sendEstimate(current, estimateId), (next) => next).then(() => undefined),
      approveEstimate: (estimateId) =>
        run((current) => repo.approveEstimate(current, estimateId), (next) => next).then(() => undefined),
      requestAiSuggestions: (estimateId) =>
        run((current) => repo.requestAiSuggestions(current, estimateId), (next) => next).then(() => undefined),
      acceptAiProposal: (proposalId, optionId) =>
        run((current) => repo.acceptAiProposal(current, proposalId, optionId), (next) => next).then(() => undefined),
      dismissAiProposal: (proposalId) =>
        run((current) => repo.dismissAiProposal(current, proposalId), (next) => next).then(() => undefined),
      convertEstimateToInvoice: async (estimateId) => {
        const result = await run(
          (current) => repo.convertEstimateToInvoice(current, estimateId),
          (next) => next.db,
        );
        return result.invoiceId;
      },
      recordPayment: (input) => run((current) => repo.recordPayment(current, input), (next) => next).then(() => undefined),
      setReminder: (reminderId, enabled) =>
        run((current) => repo.setReminder(current, reminderId, enabled), (next) => next).then(() => undefined),
    }),
    [repo, run],
  );

  const value = useMemo<FieldOpsValue>(
    () => ({
      ready: db != null,
      db,
      error,
      clearError: () => setError(null),
      activeBrandId,
      setActiveBrandId,
      lockBrand: setLockedBrandId,
      displayBrandId: lockedBrandId ?? activeBrandId,
      actions,
    }),
    [actions, activeBrandId, db, error, lockedBrandId],
  );

  return <FieldOpsContext.Provider value={value}>{children}</FieldOpsContext.Provider>;
}

export function useFieldOps(): FieldOpsValue {
  const value = useContext(FieldOpsContext);
  if (!value) throw new Error("useFieldOps must be used inside FieldOpsProvider");
  return value;
}

/** Keep the brand switcher on the record being viewed, so a GPFM property does not wear GPPS chrome. */
export function useBrandForRecord(brandId: string | undefined) {
  const { setActiveBrandId } = useFieldOps();
  useEffect(() => {
    if (brandId) setActiveBrandId(brandId);
  }, [brandId, setActiveBrandId]);
}
