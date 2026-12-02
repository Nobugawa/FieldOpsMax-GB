import type { CanvassVisit } from "@/lib/canvass/types";
import { openCanvassDb } from "@/lib/canvass/idb";

export type OutboxItem = {
  id: string;
  kind: "visit" | "stage";
  businessId: string;
  visit?: CanvassVisit;
  asLead?: boolean;
  makeCustomer?: boolean;
  customerName?: string;
  patch?: Record<string, unknown>;
  enqueuedAt: string;
};

function request<T>(store: IDBObjectStore, mode: "getAll" | "put" | "delete", value?: unknown): Promise<T> {
  return new Promise((resolve, reject) => {
    const req = mode === "getAll" ? store.getAll() : mode === "put" ? store.put(value) : store.delete(value as IDBValidKey);
    req.onsuccess = () => resolve(req.result as T);
    req.onerror = () => reject(req.error);
  });
}

async function store(mode: IDBTransactionMode): Promise<IDBObjectStore> {
  const db = await openCanvassDb();
  return db.transaction("outbox", mode).objectStore("outbox");
}

export async function readOutbox(): Promise<OutboxItem[]> {
  return request<OutboxItem[]>(await store("readonly"), "getAll");
}

export async function enqueueOutbox(item: OutboxItem): Promise<void> {
  await request(await store("readwrite"), "put", item);
}

export async function removeOutbox(id: string): Promise<void> {
  await request(await store("readwrite"), "delete", id);
}
