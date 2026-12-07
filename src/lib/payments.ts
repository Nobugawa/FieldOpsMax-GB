import type { SupabaseClient } from "@supabase/supabase-js";
import { logDiagnostic } from "@/lib/diagnostics";
import { loadMembership } from "@/lib/canvass-repo";
import { SQUARE_STATUS, interpretCheckoutStatus, type ProcessorStatus } from "@/lib/payments-status";

export type { ProcessorStatus };
export type PayLink = { url: string; testMode: boolean };

export interface PaymentProcessor {
  id: "stripe" | "square";
  label: string;
  status(client: SupabaseClient): Promise<ProcessorStatus>;
  createPayLink(client: SupabaseClient, invoiceId: string): Promise<PayLink>;
}

const stripeProcessor: PaymentProcessor = {
  id: "stripe",
  label: "Stripe",
  async status(client) {
    const result = await client.functions.invoke("stripe-checkout", { body: { action: "status" } });
    const status = interpretCheckoutStatus(result);
    if (!status.configured && result.error) logDiagnostic("Stripe checkout is not available", result.error.message);
    return status;
  },
  async createPayLink(client, invoiceId) {
    const returnPath = typeof window === "undefined" ? "/" : window.location.pathname;
    const result = await client.functions.invoke("stripe-checkout", { body: { action: "session", invoiceId, returnPath } });
    const status = interpretCheckoutStatus(result);
    if (!status.configured) {
      if (result.error) logDiagnostic("Stripe checkout is not available", result.error.message);
      throw new Error(status.message);
    }
    const data = result.data && typeof result.data === "object" ? result.data as Record<string, unknown> : {};
    if (typeof data.url !== "string" || !data.url) throw new Error(typeof data.message === "string" ? data.message : "Stripe did not return a pay link.");
    return { url: data.url, testMode: data.testMode === true };
  },
};

const squareProcessor: PaymentProcessor = {
  id: "square",
  label: "Square",
  async status() {
    return SQUARE_STATUS;
  },
  async createPayLink() {
    throw new Error("Square is not connected.");
  },
};

export function paymentProcessor(id: "stripe" | "square" = "stripe"): PaymentProcessor {
  return id === "square" ? squareProcessor : stripeProcessor;
}

export type MirrorInvoice = {
  externalId: string;
  number: string;
  brandCode: string;
  totalCents: number;
  dueOn: string;
  customerName: string;
  lines: { name: string; qty: number; unitPriceCents: number }[];
};

export async function mirrorInvoice(client: SupabaseClient, input: MirrorInvoice): Promise<{ id: string; status: string } | { unavailable: string }> {
  const member = await loadMembership(client);
  if (!member) return { unavailable: "Sign in as staff before creating a pay link." };
  const existing = await client
    .from("invoices")
    .select("id, status, total_cents")
    .eq("tenant_id", member.tenantId)
    .eq("external_id", input.externalId)
    .is("deleted_at", null)
    .maybeSingle();
  if (existing.error) {
    logDiagnostic("invoices table is missing", `${existing.error.message} Apply docs/migrations/v110_payments.sql.`);
    return { unavailable: "Payments not set up" };
  }
  if (existing.data?.id) {
    if (existing.data.status !== "paid" && existing.data.status !== "void" && existing.data.total_cents !== input.totalCents) {
      await client.from("invoices").update({ total_cents: input.totalCents, status: "sent" }).eq("id", existing.data.id);
    }
    return { id: String(existing.data.id), status: String(existing.data.status) };
  }
  const brands = await client.from("brands").select("id, code").is("deleted_at", null);
  const brandId = (brands.data ?? []).find((row) => String(row.code).toLowerCase() === input.brandCode.toLowerCase())?.id ?? null;
  const inserted = await client.from("invoices").insert({
    tenant_id: member.tenantId,
    brand_id: brandId,
    brand_code: input.brandCode.toUpperCase(),
    number: input.number,
    status: "sent",
    total_cents: input.totalCents,
    currency: "usd",
    due_on: input.dueOn || null,
    line_items: input.lines,
    custom_fields: { customer_name: input.customerName },
    external_id: input.externalId,
  }).select("id, status").single();
  if (inserted.error || !inserted.data) {
    logDiagnostic("Could not save the invoice for checkout", inserted.error?.message ?? "no row");
    return { unavailable: "Payments not set up" };
  }
  return { id: String(inserted.data.id), status: String(inserted.data.status) };
}
