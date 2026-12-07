import { createClient } from "https://esm.sh/@supabase/supabase-js@2.86.0";

const jsonHeaders = { "Content-Type": "application/json" };

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), { status, headers: jsonHeaders });
}

function keyMode(secret: string): { configured: boolean; testMode: boolean; message: string } {
  if (!secret) return { configured: false, testMode: false, message: "Payments not set up" };
  if (secret.startsWith("sk_live_")) return { configured: false, testMode: false, message: "Live keys are not accepted. Use a Stripe test key." };
  if (!secret.startsWith("sk_test_")) return { configured: false, testMode: false, message: "Payments not set up" };
  return { configured: true, testMode: true, message: "" };
}

Deno.serve(async (req) => {
  if (req.method !== "POST") return json({ configured: false, message: "Payments not set up" }, 405);
  const mode = keyMode(Deno.env.get("STRIPE_SECRET_KEY") ?? "");
  let body: { action?: string; invoiceId?: string; returnPath?: string } = {};
  try {
    body = await req.json();
  } catch {
    return json({ configured: false, message: "Payments not set up" }, 400);
  }
  if (body.action === "status") return json(mode);
  if (!mode.configured) return json(mode);
  if (body.action !== "session" || !body.invoiceId) return json({ ...mode, message: "Choose an invoice first." });

  const supabaseUrl = Deno.env.get("SUPABASE_URL") ?? "";
  const anonKey = Deno.env.get("SUPABASE_ANON_KEY") ?? "";
  const auth = req.headers.get("Authorization") ?? "";
  const userClient = createClient(supabaseUrl, anonKey, { global: { headers: { Authorization: auth } } });
  const invoice = await userClient
    .from("invoices")
    .select("id, number, total_cents, currency, status, brand_code, tenant_id")
    .eq("id", body.invoiceId)
    .is("deleted_at", null)
    .maybeSingle();
  if (invoice.error || !invoice.data) return json({ ...mode, message: "That invoice is not available for checkout." });
  if (invoice.data.status === "paid" || invoice.data.status === "void") return json({ ...mode, message: "This invoice is already paid." });
  const amount = Number(invoice.data.total_cents);
  if (!Number.isFinite(amount) || amount < 50) return json({ ...mode, message: "Stripe test checkout needs at least $0.50." });

  const origin = req.headers.get("origin") || "https://fieldopsmax.netlify.app";
  const returnPath = typeof body.returnPath === "string" && body.returnPath.startsWith("/") && !body.returnPath.startsWith("//") ? body.returnPath : "/";
  const params = new URLSearchParams();
  params.set("mode", "payment");
  params.set("success_url", `${origin}${returnPath}?checkout=return`);
  params.set("cancel_url", `${origin}${returnPath}?checkout=cancel`);
  params.set("client_reference_id", String(invoice.data.id));
  params.set("line_items[0][quantity]", "1");
  params.set("line_items[0][price_data][currency]", String(invoice.data.currency || "usd"));
  params.set("line_items[0][price_data][unit_amount]", String(amount));
  params.set("line_items[0][price_data][product_data][name]", `Invoice ${invoice.data.number}`);
  params.set("metadata[invoice_id]", String(invoice.data.id));
  params.set("metadata[tenant_id]", String(invoice.data.tenant_id));
  params.set("metadata[brand_code]", String(invoice.data.brand_code || ""));

  const stripe = await fetch("https://api.stripe.com/v1/checkout/sessions", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${Deno.env.get("STRIPE_SECRET_KEY")}`,
      "Content-Type": "application/x-www-form-urlencoded",
      "Idempotency-Key": `checkout-${invoice.data.id}-${amount}`,
    },
    body: params,
  });
  const payload = await stripe.json();
  if (!stripe.ok || typeof payload.url !== "string") {
    return json({ ...mode, message: "Stripe did not open a test checkout." });
  }
  return json({ configured: true, testMode: true, url: payload.url });
});
