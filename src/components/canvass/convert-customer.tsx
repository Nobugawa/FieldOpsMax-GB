"use client";

import { useState } from "react";
import Link from "next/link";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useCanvass } from "@/lib/canvass/store";
import type { CanvassBusiness } from "@/lib/canvass/types";
import { useFieldOps } from "@/lib/data/store";
import { brandOf } from "@/lib/data/selectors";
import { loadMembership } from "@/lib/canvass-repo";
import { getSupabase } from "@/lib/supabase/client";
import { useSession } from "@/lib/supabase/auth";
import { formatPhone } from "@/lib/phone";
import { PhoneInput } from "@/components/phone-input";

function digits(value: string): string {
  const raw = value.replace(/\D/g, "");
  return raw.length === 11 && raw.startsWith("1") ? raw.slice(1) : raw.slice(0, 10);
}

export function ConvertCustomerForm({ business }: { business: CanvassBusiness }) {
  const { source, markConverted } = useCanvass();
  const { session } = useSession();
  const { db, activeBrandId } = useFieldOps();
  const brand = db ? brandOf(db, activeBrandId) : null;
  const latest = business.visits.find((visit) => visit.spokeWith);
  const [displayName, setDisplayName] = useState(business.name);
  const [company, setCompany] = useState(business.name);
  const [accountType, setAccountType] = useState("commercial");
  const [status, setStatus] = useState("prospect");
  const [line1, setLine1] = useState(business.address);
  const [city, setCity] = useState(business.town);
  const [phone, setPhone] = useState(formatPhone(business.phone));
  const [contact, setContact] = useState(latest?.spokeWith ?? "");
  const [relationship, setRelationship] = useState(latest?.role ?? business.askFor);
  const [busy, setBusy] = useState(false);
  const [customerId, setCustomerId] = useState(business.customerId ?? "");
  const [error, setError] = useState("");

  if (customerId) {
    return (
      <p className="rounded-2xl bg-card px-3 py-2 text-sm" role="status">
        Converted. <Link className="underline" href={source === "live" ? `/customers/record?id=${customerId}` : "/customers/"}>Open the customer</Link>
      </p>
    );
  }

  async function save() {
    setBusy(true);
    setError("");
    const id = crypto.randomUUID();
    try {
      if (source === "live" && session) {
        const client = getSupabase();
        const member = await loadMembership(client);
        if (!member) throw new Error("This email is not on the staff list.");
        const { data: brands, error: brandError } = await client.from("brands").select("id, code").is("deleted_at", null);
        if (brandError) throw new Error(brandError.message);
        const brandId = (brands ?? []).find((row) => String(row.code).toLowerCase() === (brand?.code ?? "gpps"))?.id;
        const inserted = await client.from("customers").insert({
          id,
          tenant_id: member.tenantId,
          display_name: displayName,
          company_name: company || null,
          account_type: accountType,
          status,
          phone: digits(phone) || null,
          source: "canvass",
          external_id: business.id,
        });
        if (inserted.error) throw new Error(inserted.error.message);
        const location = await client.from("customer_locations").insert({
          id: crypto.randomUUID(),
          tenant_id: member.tenantId,
          customer_id: id,
          label: "Primary",
          line1: line1 || null,
          city: city || null,
          state: "NJ",
          country: "US",
          is_primary: true,
          is_billing: true,
          source: "canvass",
        });
        if (location.error) throw new Error(location.error.message);
        if (contact) {
          const [first, ...rest] = contact.split(" ");
          const person = await client.from("customer_contacts").insert({
            id: crypto.randomUUID(),
            tenant_id: member.tenantId,
            customer_id: id,
            first_name: first,
            last_name: rest.join(" ") || null,
            relationship: relationship || null,
            phone: digits(phone) || null,
            is_primary: true,
            source: "canvass",
          });
          if (person.error) throw new Error(person.error.message);
        }
        if (brandId) {
          const link = await client.from("customer_brands").insert({
            tenant_id: member.tenantId,
            customer_id: id,
            brand_id: brandId,
            is_home: true,
            source: "canvass",
          });
          if (link.error) throw new Error(link.error.message);
        }
        const site = await client.from("canvass_sites").update({
          customer_id: id,
          customer_name: displayName,
          custom_fields: { ...business.customFields, customer_id: id },
          stage: status === "active" ? "client" : "lead",
          stage_source: "lead_conversion",
        }).eq("id", business.id);
        if (site.error) throw new Error(site.error.message);
      }
      markConverted(business.id, id, displayName);
      setCustomerId(id);
      toast.success("Converted");
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Could not convert");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className="grid max-w-[720px] gap-2 rounded-2xl border border-border bg-card p-3" onSubmit={(event) => { event.preventDefault(); void save(); }}>
      <h2 className="text-lg font-semibold">Convert to customer</h2>
      <Label htmlFor="conv-name">Display name</Label>
      <Input id="conv-name" value={displayName} onChange={(event) => setDisplayName(event.target.value)} className="h-11" required />
      <Label htmlFor="conv-co">Company</Label>
      <Input id="conv-co" value={company} onChange={(event) => setCompany(event.target.value)} className="h-11" />
      <Label htmlFor="conv-type">Account type</Label>
      <select id="conv-type" value={accountType} onChange={(event) => setAccountType(event.target.value)} className="h-11 rounded-lg px-2">
        <option value="commercial">Commercial</option>
        <option value="residential">Residential</option>
      </select>
      <Label htmlFor="conv-status">Status</Label>
      <select id="conv-status" value={status} onChange={(event) => setStatus(event.target.value)} className="h-11 rounded-lg px-2">
        <option value="prospect">Prospect</option>
        <option value="active">Active</option>
      </select>
      <Label htmlFor="conv-line">Address</Label>
      <Input id="conv-line" value={line1} onChange={(event) => setLine1(event.target.value)} className="h-11" />
      <Label htmlFor="conv-city">Town</Label>
      <Input id="conv-city" value={city} onChange={(event) => setCity(event.target.value)} className="h-11" />
      <Label htmlFor="conv-phone">Phone</Label>
      <PhoneInput id="conv-phone" value={phone} onChange={setPhone} className="h-11" />
      <Label htmlFor="conv-who">Spoke with</Label>
      <Input id="conv-who" value={contact} onChange={(event) => setContact(event.target.value)} className="h-11" />
      <Label htmlFor="conv-role">Role</Label>
      <Input id="conv-role" value={relationship} onChange={(event) => setRelationship(event.target.value)} className="h-11" />
      <p className="text-sm text-muted-foreground">Brand {brand?.shortName ?? "GPPS"} is the home brand. Source is canvass.</p>
      {error ? <p role="alert" className="text-sm text-destructive">{error}</p> : null}
      <Button type="submit" className="h-11" disabled={busy}>{busy ? "Saving…" : "Save customer"}</Button>
    </form>
  );
}
