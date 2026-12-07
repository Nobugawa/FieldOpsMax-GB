import { createClient } from "https://esm.sh/@supabase/supabase-js@2.86.0";

type StripeEvent = {
  id?: string;
  type?: string;
  data?: { object?: Record<string, unknown> };
};

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });
}

function hex(bytes: ArrayBuffer): string {
  return [...new Uint8Array(bytes)].map((value) => value.toString(16).padStart(2, "0")).join("");
}

function same(left: string, right: string): boolean {
  if (left.length !== right.length) return false;
  let mismatch = 0;
  for (let index = 0; index < left.length; index += 1) mismatch |= left.charCodeAt(index) ^ right.charCodeAt(index);
  return mismatch === 0;
}

async function signed(payload: string, header: string, secret: string): Promise<boolean> {
  const parts = header.split(",").map((part) => part.trim());
  const timestamp = parts.find((part) => part.startsWith("t="))?.slice(2);
  const signatures = parts.filter((part) => part.startsWith("v1=")).map((part) => part.slice(3));
  if (!timestamp || signatures.length === 0) return false;
  const age = Math.abs(Date.now() / 1000 - Number(timestamp));
  if (!Number.isFinite(age) || age > 300) return false;
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const mac = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(`${timestamp}.${payload}`));
  const digest = hex(mac);
  return signatures.some((signature) => same(signature, digest));
}

Deno.serve(async (req) => {
  if (req.method !== "POST") return json({ received: false }, 405);
  const secret = Deno.env.get("STRIPE_WEBHOOK_SECRET") ?? "";
  if (!secret) return json({ received: false, message: "Payments not set up" }, 503);
  const payload = await req.text();
  const header = req.headers.get("stripe-signature") ?? "";
  if (!await signed(payload, header, secret)) return json({ received: false }, 400);

  let event: StripeEvent;
  try {
    event = JSON.parse(payload) as StripeEvent;
  } catch {
    return json({ received: false }, 400);
  }
  if (event.type !== "checkout.session.completed" || !event.id) return json({ received: true });

  const session = event.data?.object ?? {};
  const metadata = session.metadata && typeof session.metadata === "object" ? session.metadata as Record<string, unknown> : {};
  const invoiceId = String(metadata.invoice_id || session.client_reference_id || "");
  if (!invoiceId) return json({ received: true, ignored: true });

  const admin = createClient(Deno.env.get("SUPABASE_URL") ?? "", Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "");
  const invoice = await admin.from("invoices").select("id, tenant_id, brand_id, brand_code, status").eq("id", invoiceId).maybeSingle();
  if (invoice.error || !invoice.data) return json({ received: false }, 404);
  const amount = Number(session.amount_total ?? 0);
  const inserted = await admin.from("payments").insert({
    tenant_id: invoice.data.tenant_id,
    invoice_id: invoice.data.id,
    brand_id: invoice.data.brand_id,
    brand_code: invoice.data.brand_code,
    processor: "stripe",
    processor_ref: typeof session.id === "string" ? session.id : null,
    event_id: event.id,
    amount_cents: Number.isFinite(amount) ? amount : 0,
    status: "succeeded",
    raw_event: event,
  });
  if (inserted.error && !/duplicate|unique/i.test(inserted.error.message)) return json({ received: false }, 500);
  if (invoice.data.status !== "void") {
    await admin.from("invoices").update({ status: "paid", paid_at: new Date().toISOString() }).eq("id", invoice.data.id);
  }
  return json({ received: true });
});
