"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { findDuplicates, parseCustomFields, phoneDigits } from "@/lib/customer-match";
import { PhoneInput } from "@/components/phone-input";
import { createCustomer, loadDuplicateIndex } from "@/lib/customers-repo";
import { getSupabase } from "@/lib/supabase/client";

const BRANDS = ["gpps", "gpfm"] as const;

export function NewCustomerForm({ brandCode, onClose }: { brandCode: string; onClose: () => void }) {
  const router = useRouter();
  const [displayName, setDisplayName] = useState("");
  const [company, setCompany] = useState("");
  const [accountType, setAccountType] = useState("commercial");
  const [status, setStatus] = useState("prospect");
  const [brands, setBrands] = useState<string[]>(brandCode.toLowerCase() === "gpfm" ? ["gpfm"] : ["gpps"]);
  const [line1, setLine1] = useState("");
  const [city, setCity] = useState("");
  const [state, setState] = useState("NJ");
  const [postal, setPostal] = useState("");
  const [contactName, setContactName] = useState("");
  const [role, setRole] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [notes, setNotes] = useState("");
  const [website, setWebsite] = useState("");
  const [follow, setFollow] = useState("");
  const [custom, setCustom] = useState("");
  const [duplicates, setDuplicates] = useState<{ id: string; name: string; reasons: string[] }[]>([]);
  const [force, setForce] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  function toggleBrand(code: string) {
    setBrands((current) => {
      const next = current.includes(code) ? current.filter((item) => item !== code) : [...current, code];
      return next.length ? next : current;
    });
  }

  async function save(ignoreDuplicates: boolean) {
    setError("");
    setBusy(true);
    try {
      const fields = parseCustomFields(custom);
      if (!ignoreDuplicates) {
        const index = await loadDuplicateIndex(getSupabase());
        const hits = findDuplicates(
          { name: displayName, phone, address: line1 },
          index.people,
          index.places,
        );
        if (hits.length) {
          setDuplicates(hits);
          setForce(false);
          setBusy(false);
          return;
        }
      }
      const created = await createCustomer(getSupabase(), {
        displayName,
        company,
        accountType,
        status,
        brandCodes: brands,
        line1,
        city,
        state,
        postalCode: postal,
        contactName,
        contactRole: role,
        contactPhone: phoneDigits(phone),
        contactEmail: email.trim(),
        notes,
        website,
        nextFollowUp: follow,
        customFields: fields,
      });
      if (created.notice) setError(created.notice);
      router.push(`/customers/record?id=${created.id}`);
      onClose();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Could not save the customer");
      setBusy(false);
    }
  }

  return (
    <form className="mb-4 grid max-w-[720px] gap-2 rounded-2xl border border-border bg-card p-3" onSubmit={(event) => { event.preventDefault(); void save(force); }}>
      <h2 className="text-lg font-semibold">New customer</h2>
      <Label htmlFor="new-name">Display name</Label>
      <Input id="new-name" value={displayName} onChange={(event) => { setDisplayName(event.target.value); setForce(false); }} className="h-11" required />
      <Label htmlFor="new-co">Company</Label>
      <Input id="new-co" value={company} onChange={(event) => setCompany(event.target.value)} className="h-11" />
      <Label htmlFor="new-type">Account type</Label>
      <select id="new-type" value={accountType} onChange={(event) => setAccountType(event.target.value)} className="h-11 w-full rounded-lg px-2">
        <option value="residential">Residential</option>
        <option value="commercial">Commercial</option>
      </select>
      <Label htmlFor="new-status">Status</Label>
      <select id="new-status" value={status} onChange={(event) => setStatus(event.target.value)} className="h-11 w-full rounded-lg px-2">
        {["prospect", "active", "inactive", "lost", "do_not_service"].map((item) => <option key={item} value={item}>{item.replaceAll("_", " ")}</option>)}
      </select>
      <fieldset>
        <legend className="text-sm font-medium">Brands</legend>
        <div className="mt-1 flex gap-4 text-sm">
          {BRANDS.map((code) => (
            <label key={code} className="flex items-center gap-2">
              <input type="checkbox" checked={brands.includes(code)} onChange={() => toggleBrand(code)} />
              {code.toUpperCase()}
            </label>
          ))}
        </div>
      </fieldset>
      <Label htmlFor="new-line">Primary address</Label>
      <Input id="new-line" value={line1} onChange={(event) => { setLine1(event.target.value); setForce(false); }} className="h-11" />
      <div className="grid gap-2 sm:grid-cols-3">
        <Input value={city} onChange={(event) => setCity(event.target.value)} aria-label="City" placeholder="City" className="h-11" />
        <Input value={state} onChange={(event) => setState(event.target.value)} aria-label="State" className="h-11" />
        <Input value={postal} onChange={(event) => setPostal(event.target.value)} aria-label="Postal code" placeholder="Postal code" className="h-11" />
      </div>
      <Label htmlFor="new-who">Contact name</Label>
      <Input id="new-who" value={contactName} onChange={(event) => setContactName(event.target.value)} className="h-11" />
      <Label htmlFor="new-role">Role</Label>
      <Input id="new-role" value={role} onChange={(event) => setRole(event.target.value)} className="h-11" />
      <Label htmlFor="new-phone">Phone</Label>
      <PhoneInput id="new-phone" value={phone} onChange={(value) => { setPhone(value); setForce(false); }} className="h-11" />
      <Label htmlFor="new-email">Email</Label>
      <Input id="new-email" type="email" value={email} onChange={(event) => setEmail(event.target.value)} className="h-11" />
      <Label htmlFor="new-notes">Notes</Label>
      <Textarea id="new-notes" value={notes} onChange={(event) => setNotes(event.target.value)} />
      <Label htmlFor="new-web">Website</Label>
      <Input id="new-web" value={website} onChange={(event) => setWebsite(event.target.value)} className="h-11" />
      <Label htmlFor="new-follow">Next follow-up</Label>
      <Input id="new-follow" type="date" value={follow} onChange={(event) => setFollow(event.target.value)} className="h-11" />
      <Label htmlFor="new-custom">Custom fields</Label>
      <Textarea id="new-custom" value={custom} onChange={(event) => setCustom(event.target.value)} placeholder={"gate: side door"} />
      {duplicates.length ? (
        <div role="alert" className="rounded-xl bg-[#f3e6c8] px-3 py-2 text-sm">
          <p>This matches someone already on the book.</p>
          <ul className="mt-1 list-disc pl-4">
            {duplicates.map((hit) => <li key={hit.id}>{hit.name}: {hit.reasons.join(", ")}</li>)}
          </ul>
        </div>
      ) : null}
      {error ? <p role="status" className="text-sm">{error}</p> : null}
      <div className="flex flex-wrap gap-2">
        <Button type="submit" className="h-11" disabled={busy}>{busy ? "Saving…" : "Save customer"}</Button>
        {duplicates.length && !force ? <Button type="button" variant="outline" className="h-11" onClick={() => { setForce(true); void save(true); }}>Save anyway</Button> : null}
        <Button type="button" variant="outline" className="h-11" onClick={onClose}>Cancel</Button>
      </div>
    </form>
  );
}
