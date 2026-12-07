import { createClient } from "https://esm.sh/@supabase/supabase-js@2.86.0";

// CORS: the browser app (Netlify / GitHub Pages) calls this function cross-origin via
// supabase.functions.invoke, which sends a preflight OPTIONS request. Without these
// headers the preflight fails and the app shows "Payments not set up".
const ALLOWED_ORIGINS = new Set([
  "https://fieldopsmax.netlify.app",
  "https://nobugawa.github.io",
]);

function isAllowedOrigin(origin: string): boolean {
  if (ALLOWED_ORIGINS.has(origin)) return true;
  if (/^https:\/\/[a-z0-9-]+--fieldopsmax\.netlify\.app$/.test(origin)) return true; // Netlify deploy previews
  if (/^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin)) return true; // local dev
  return false;
}

function corsHeaders(req: Request): Record<string, string> {
  const origin = req.headers.get("origin") ?? "";
  const headers: Record<string, string> = {
    "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-retry-count, traceparent, tracestate, baggage",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Access-Control-Max-Age": "86400",
    "Vary": "Origin",
  };
  if (isAllowedOrigin(origin)) headers["Access-Control-Allow-Origin"] = origin;
  return headers;
}

function json(req: Request, body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), { status, headers: { ...corsHeaders(req), "Content-Type": "application/json" } });
}

function keyMode(secret: string): { configured: boolean; testMode: boolean; message: string } {
  if (!secret) return { configured: false, testMode: false, message: "Payments not set up" };
  if (secret.startsWith("sk_live_")) return { configured: false, testMode: false, message: "Live keys are not accepted. Use a Stripe test key." };
  if (!secret.startsWith("sk_test_")) return { configured: false, testMode: false, message: "Payments not set up" };
  return { configured: true, testMode: true, message: "" };
}

function appOrigin(req: Request): string {
  const origin = req.headers.get("origin") ?? "";
  return isAllowedOrigin(origin) ? origin : "https://fieldopsmax.netlify.app";
}

function publishableTestKey(): string | undefined {
  const key = Deno.env.get("STRIPE_PUBLISHABLE_KEY") ?? "";
  return key.startsWith("pk_test_") ? key : undefined;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: corsHeaders(req) });
  if (req.method !== "POST") return json(req, { configured: false, message: "Payments not set up" }, 405);
  const mode = keyMode(Deno.env.get("STRIPE_SECRET_KEY") ?? "");
  let body: { action?: string; invoiceId?: string; returnPath?: string } = {};
  try {
    body = await req.json();
  } catch {
    return json(req, { configured: false, message: "Payments not set up" }, 400);
  }
  if (body.action === "status") return json(req, { ...mode, publishableKey: publishableTestKey() });
  if (!mode.configured) return json(req, mode);
  if ((body.action !== "session" && body.action !== "embedded") || !body.invoiceId) {
    return json(req, { ...mode, message: "Choose an invoice first." });
  }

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
  if (invoice.error || !invoice.data) return json(req, { ...mode, message: "That invoice is not available for checkout." });
  if (invoice.data.status === "paid" || invoice.data.status === "void") return json(req, { ...mode, message: "This invoice is already paid." });
  const amount = Number(invoice.data.total_cents);
  if (!Number.isFinite(amount) || amount < 50) return json(req, { ...mode, message: "Stripe test checkout needs at least $0.50." });

  const origin = appOrigin(req);
  const returnPath = typeof body.returnPath === "string" && body.returnPath.startsWith("/") && !body.returnPath.startsWith("//") ? body.returnPath : "/";
  const embedded = body.action === "embedded";
  const params = new URLSearchParams();
  params.set("mode", "payment");
  if (embedded) {
    params.set("ui_mode", "embedded");
    params.set("return_url", `${origin}${returnPath}?paid=1`);
  } else {
    params.set("success_url", `${origin}${returnPath}?checkout=return`);
    params.set("cancel_url", `${origin}${returnPath}?checkout=cancel`);
  }
  params.set("client_reference_id", String(invoice.data.id));
  params.set("line_items[0][quantity]", "1");
  params.set("line_items[0][price_data][currency]", String(invoice.data.currency || "usd"));
  params.set("line_items[0][price_data][unit_amount]", String(amount));
  params.set("line_items[0][price_data][product_data][name]", `Invoice ${invoice.data.number}`);
  params.set("metadata[invoice_id]", String(invoice.data.id));
  params.set("metadata[tenant_id]", String(invoice.data.tenant_id));
  params.set("metadata[brand_code]", String(invoice.data.brand_code || ""));
  // Stripe Connect later: send the Stripe-Account header and application_fee_amount
  // from a per-brand connected account. This build charges the platform test account only.

  const stripe = await fetch("https://api.stripe.com/v1/checkout/sessions", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${Deno.env.get("STRIPE_SECRET_KEY")}`,
      "Content-Type": "application/x-www-form-urlencoded",
      "Idempotency-Key": `${embedded ? "embedded" : "checkout"}-${invoice.data.id}-${amount}`,
    },
    body: params,
  });
  const payload = await stripe.json();
  if (!stripe.ok) return json(req, { ...mode, message: "Stripe did not open a test checkout." });
  if (embedded) {
    if (typeof payload.client_secret !== "string") return json(req, { ...mode, message: "Stripe did not open a test checkout." });
    return json(req, { configured: true, testMode: true, clientSecret: payload.client_secret });
  }
  if (typeof payload.url !== "string") return json(req, { ...mode, message: "Stripe did not open a test checkout." });
  return json(req, { configured: true, testMode: true, url: payload.url });
});
