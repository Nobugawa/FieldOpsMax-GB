"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { AuditHistory } from "@/components/history/audit-history";
import type { AuditRow } from "@/lib/audit-summary";
import { formatPhone } from "@/lib/format";
import { PhoneInput } from "@/components/phone-input";
import { getSupabase } from "@/lib/supabase/client";
import { loadMembership } from "@/lib/canvass-repo";
import type { CustomerContact, CustomerDetail, CustomerLocation } from "@/lib/customers-repo";

type Draft = {
  displayName: string;
  firstName: string;
  lastName: string;
  company: string;
  accountType: string;
  subtype: string;
  status: string;
  statusReason: string;
  email: string;
  mobile: string;
  phone: string;
  preferred: string;
  tags: string;
  notes: string;
  website: string;
  nextFollowUp: string;
  billTo: string;
  needsReview: boolean;
};

function digits(value: string): string {
  const raw = value.replace(/\D/g, "");
  return raw.length === 11 && raw.startsWith("1") ? raw.slice(1) : raw.slice(0, 10);
}

export function CustomerEditor({ customer, live, onSaved }: { customer: CustomerDetail; live: boolean; onSaved?: () => void }) {
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState<Draft>(() => fromCustomer(customer));
  const [locations, setLocations] = useState(customer.locations);
  const [contacts, setContacts] = useState(customer.contacts);
  const [history, setHistory] = useState<AuditRow[]>([]);
  const [names, setNames] = useState<{ id: string; name: string }[]>([]);
  const [error, setError] = useState("");
  const [confirm, setConfirm] = useState("");

  useEffect(() => {
    if (!live) return;
    const client = getSupabase();
    const ids = [customer.id, ...customer.locations.map((item) => item.id), ...customer.contacts.map((item) => item.id)];
    client.from("record_change_log").select("occurred_at, action, entity_table, entity_id, old_values, new_values").in("entity_id", ids).order("occurred_at", { ascending: false }).limit(30)
      .then(({ data, error: logError }) => {
        if (logError) {
          setHistory([]);
          return;
        }
        setHistory((data ?? []).map((row) => ({
          at: String(row.occurred_at),
          action: String(row.action),
          table: String(row.entity_table),
          entityId: String(row.entity_id),
          oldValues: (row.old_values ?? {}) as Record<string, unknown>,
          newValues: (row.new_values ?? {}) as Record<string, unknown>,
        })));
      });
    client.from("customers").select("id, display_name").is("deleted_at", null).limit(200)
      .then(({ data }) => setNames((data ?? []).map((row) => ({ id: String(row.id), name: String(row.display_name) }))));
  }, [customer, live]);

  function patch(partial: Partial<Draft>) {
    setDraft((current) => ({ ...current, ...partial }));
  }

  async function save() {
    setError("");
    if (!live) {
      setOpen(false);
      return;
    }
    const client = getSupabase();
    const member = await loadMembership(client);
    const payload = {
      display_name: draft.displayName,
      first_name: draft.firstName || null,
      last_name: draft.lastName || null,
      company_name: draft.company || null,
      account_type: draft.accountType,
      account_subtype: draft.subtype || null,
      status: draft.status,
      status_reason: draft.statusReason || null,
      email: draft.email || null,
      mobile: digits(draft.mobile) || null,
      phone: digits(draft.phone) || null,
      preferred_contact: draft.preferred || null,
      tags: draft.tags.split(",").map((item) => item.trim()).filter(Boolean),
      notes: draft.notes || null,
      website: draft.website || null,
      next_follow_up_on: draft.nextFollowUp || null,
      bill_to_customer_id: draft.billTo || null,
      needs_review: draft.needsReview,
    };
    let saved = await client.from("customers").update(payload).eq("id", customer.id);
    if (saved.error && /website|next_follow_up/i.test(saved.error.message)) {
      const { website: site, next_follow_up_on: follow, ...rest } = payload;
      saved = await client.from("customers").update({ ...rest, custom_fields: { website: site ?? "", next_follow_up_on: follow ?? "" } }).eq("id", customer.id);
    }
    if (saved.error) {
      setError(saved.error.message);
      return;
    }
    void member;
    setOpen(false);
    onSaved?.();
  }

  async function markReviewed() {
    if (!live) {
      patch({ needsReview: false });
      return;
    }
    const client = getSupabase();
    const member = await loadMembership(client);
    const saved = await client.from("customers").update({
      needs_review: false,
      reviewed_at: new Date().toISOString(),
      reviewed_by: member?.staffId ?? null,
    }).eq("id", customer.id);
    if (saved.error) setError(saved.error.message);
    else patch({ needsReview: false });
  }

  return (
    <section className="mt-6 max-w-[720px]">
      <div className="flex flex-wrap gap-2">
        <Button type="button" className="h-11" variant="outline" onClick={() => setOpen((value) => !value)}>{open ? "Close edit" : "Edit"}</Button>
        {draft.needsReview ? <Button type="button" className="h-11" onClick={() => void markReviewed()}>Mark reviewed</Button> : null}
      </div>
      {open ? (
        <form className="mt-3 grid gap-2" onSubmit={(event) => { event.preventDefault(); void save(); }}>
          <Label htmlFor="ed-name">Display name</Label>
          <Input id="ed-name" value={draft.displayName} onChange={(event) => patch({ displayName: event.target.value })} className="h-11" />
          <Label htmlFor="ed-first">First name</Label>
          <Input id="ed-first" value={draft.firstName} onChange={(event) => patch({ firstName: event.target.value })} className="h-11" />
          <Label htmlFor="ed-last">Last name</Label>
          <Input id="ed-last" value={draft.lastName} onChange={(event) => patch({ lastName: event.target.value })} className="h-11" />
          <Label htmlFor="ed-co">Company</Label>
          <Input id="ed-co" value={draft.company} onChange={(event) => patch({ company: event.target.value })} className="h-11" />
          <Label htmlFor="ed-type">Account type</Label>
          <select id="ed-type" value={draft.accountType} onChange={(event) => patch({ accountType: event.target.value })} className="h-11 rounded-lg px-2">
            <option value="residential">Residential</option>
            <option value="commercial">Commercial</option>
          </select>
          <Label htmlFor="ed-sub">Subtype</Label>
          <select id="ed-sub" value={draft.subtype} onChange={(event) => patch({ subtype: event.target.value })} className="h-11 rounded-lg px-2">
            <option value="">None</option>
            {["property_manager", "hoa", "landlord", "realtor", "government", "other"].map((item) => <option key={item} value={item}>{item.replaceAll("_", " ")}</option>)}
          </select>
          <Label htmlFor="ed-status">Status</Label>
          <select id="ed-status" value={draft.status} onChange={(event) => patch({ status: event.target.value })} className="h-11 rounded-lg px-2">
            {["active", "inactive", "prospect", "lost", "do_not_service"].map((item) => <option key={item} value={item}>{item.replaceAll("_", " ")}</option>)}
          </select>
          <Label htmlFor="ed-why">Status reason</Label>
          <Input id="ed-why" value={draft.statusReason} onChange={(event) => patch({ statusReason: event.target.value })} className="h-11" />
          <Label htmlFor="ed-email">Email</Label>
          <Input id="ed-email" value={draft.email} onChange={(event) => patch({ email: event.target.value })} className="h-11" />
          <Label htmlFor="ed-mobile">Mobile</Label>
          <PhoneInput id="ed-mobile" value={draft.mobile} onChange={(value) => patch({ mobile: value })} className="h-11" />
          <Label htmlFor="ed-phone">Phone</Label>
          <PhoneInput id="ed-phone" value={draft.phone} onChange={(value) => patch({ phone: value })} className="h-11" />
          <Label htmlFor="ed-pref">Preferred contact</Label>
          <select id="ed-pref" value={draft.preferred} onChange={(event) => patch({ preferred: event.target.value })} className="h-11 rounded-lg px-2">
            {["call", "text", "email", "paper"].map((item) => <option key={item} value={item}>{item}</option>)}
          </select>
          <Label htmlFor="ed-tags">Tags</Label>
          <Input id="ed-tags" value={draft.tags} onChange={(event) => patch({ tags: event.target.value })} className="h-11" placeholder="comma separated" />
          <Label htmlFor="ed-notes">Notes</Label>
          <Textarea id="ed-notes" value={draft.notes} onChange={(event) => patch({ notes: event.target.value })} />
          <Label htmlFor="ed-web">Website</Label>
          <Input id="ed-web" value={draft.website} onChange={(event) => patch({ website: event.target.value })} className="h-11" />
          <Label htmlFor="ed-follow">Next follow-up</Label>
          <Input id="ed-follow" type="date" value={draft.nextFollowUp} onChange={(event) => patch({ nextFollowUp: event.target.value })} className="h-11" />
          <Label htmlFor="ed-bill">Bill to</Label>
          <Input id="ed-bill" value={draft.billTo} onChange={(event) => patch({ billTo: event.target.value })} className="h-11" list="bill-to-names" placeholder="Search a customer" />
          <datalist id="bill-to-names">
            {names.filter((item) => item.name.toLowerCase().includes(draft.billTo.toLowerCase())).slice(0, 8).map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
          </datalist>
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" checked={draft.needsReview} onChange={(event) => patch({ needsReview: event.target.checked })} />
            Needs review
          </label>
          {error ? <p role="alert" className="text-sm text-destructive">{error}</p> : null}
          <Button type="submit" className="h-11">Save customer</Button>
          <LocationEditor live={live} customerId={customer.id} locations={locations} setLocations={setLocations} confirm={confirm} setConfirm={setConfirm} />
          <ContactEditor live={live} customerId={customer.id} contacts={contacts} setContacts={setContacts} confirm={confirm} setConfirm={setConfirm} />
        </form>
      ) : null}
      <AuditHistory rows={history} extra={live ? [] : [{ at: "2026-12-02T23:15:00-05:00", text: "Sample book opened this account" }]} />
    </section>
  );
}

function fromCustomer(customer: CustomerDetail): Draft {
  return {
    displayName: customer.displayName,
    firstName: "",
    lastName: "",
    company: customer.companyName,
    accountType: customer.accountType || "residential",
    subtype: customer.accountSubtype,
    status: customer.status || "active",
    statusReason: "",
    email: customer.email,
    mobile: formatPhone(customer.mobile),
    phone: formatPhone(customer.phone),
    preferred: customer.preferredContact || "call",
    tags: customer.tags.join(", "),
    notes: customer.notes,
    website: customer.website,
    nextFollowUp: customer.nextFollowUp,
    billTo: customer.billToId,
    needsReview: customer.needsReview,
  };
}

function LocationEditor({ live, customerId, locations, setLocations, confirm, setConfirm }: {
  live: boolean;
  customerId: string;
  locations: CustomerLocation[];
  setLocations: (rows: CustomerLocation[]) => void;
  confirm: string;
  setConfirm: (value: string) => void;
}) {
  const [line1, setLine1] = useState("");
  return (
    <div className="mt-4">
      <h3 className="font-semibold">Locations</h3>
      <ul className="mt-2 space-y-2">
        {locations.map((place) => (
          <li key={place.id} className="rounded-xl border border-border px-3 py-2 text-sm">
            {place.line1 || place.label} {place.isPrimary ? "· Primary" : ""}
            {confirm === place.id ? (
              <span className="mt-2 flex gap-2">
                <Button type="button" className="h-9" onClick={() => void removeLocation(place.id)}>Remove</Button>
                <Button type="button" variant="outline" className="h-9" onClick={() => setConfirm("")}>Cancel</Button>
              </span>
            ) : (
              <button type="button" className="mt-1 block underline" onClick={() => setConfirm(place.id)}>Remove</button>
            )}
          </li>
        ))}
      </ul>
      <Label htmlFor="new-loc" className="mt-2">Add a street</Label>
      <Input id="new-loc" value={line1} onChange={(event) => setLine1(event.target.value)} className="h-11" />
      <Button type="button" variant="outline" className="mt-2 h-10" onClick={() => void addLocation()}>Add location</Button>
    </div>
  );

  async function addLocation() {
    if (!line1.trim()) return;
    const id = crypto.randomUUID();
    const row: CustomerLocation = { id, label: "Site", line1, line2: "", city: "", state: "NJ", postalCode: "", isPrimary: locations.length === 0, isBilling: locations.length === 0, accessNotes: "" };
    if (live) {
      const client = getSupabase();
      const member = await loadMembership(client);
      if (!member) return;
      const inserted = await client.from("customer_locations").insert({
        id, tenant_id: member.tenantId, customer_id: customerId, label: "Site", line1, state: "NJ", country: "US", is_primary: row.isPrimary, is_billing: row.isBilling, source: "manual",
      });
      if (inserted.error) return;
    }
    setLocations([...locations, row]);
    setLine1("");
  }

  async function removeLocation(id: string) {
    if (live) {
      await getSupabase().from("customer_locations").update({ deleted_at: new Date().toISOString() }).eq("id", id);
    }
    setLocations(locations.filter((item) => item.id !== id));
    setConfirm("");
  }
}

function ContactEditor({ live, customerId, contacts, setContacts, confirm, setConfirm }: {
  live: boolean;
  customerId: string;
  contacts: CustomerContact[];
  setContacts: (rows: CustomerContact[]) => void;
  confirm: string;
  setConfirm: (value: string) => void;
}) {
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  return (
    <div className="mt-4">
      <h3 className="font-semibold">Contacts</h3>
      <ul className="mt-2 space-y-2 text-sm">
        {contacts.map((person) => (
          <li key={person.id} className="rounded-xl border border-border px-3 py-2">
            {person.name || "Contact"} · {formatPhone(person.mobile || person.phone)}
            {confirm === `c-${person.id}` ? (
              <span className="mt-2 flex gap-2">
                <Button type="button" className="h-9" onClick={() => void removeContact(person.id)}>Remove</Button>
                <Button type="button" variant="outline" className="h-9" onClick={() => setConfirm("")}>Cancel</Button>
              </span>
            ) : (
              <button type="button" className="mt-1 block underline" onClick={() => setConfirm(`c-${person.id}`)}>Remove</button>
            )}
          </li>
        ))}
      </ul>
      <Label htmlFor="new-person" className="mt-2">Add a person</Label>
      <Input id="new-person" value={name} onChange={(event) => setName(event.target.value)} className="h-11" />
      <Label htmlFor="new-person-phone" className="mt-2">Phone</Label>
      <PhoneInput id="new-person-phone" value={phone} onChange={setPhone} className="h-11" />
      <Button type="button" variant="outline" className="mt-2 h-10" onClick={() => void addContact()}>Add contact</Button>
    </div>
  );

  async function addContact() {
    if (!name.trim()) return;
    const id = crypto.randomUUID();
    const [first, ...rest] = name.split(" ");
    const stored = digits(phone);
    const row: CustomerContact = { id, name, relationship: "", email: "", mobile: "", phone: stored, isPrimary: contacts.length === 0 };
    if (live) {
      const client = getSupabase();
      const member = await loadMembership(client);
      if (!member) return;
      const inserted = await client.from("customer_contacts").insert({
        id, tenant_id: member.tenantId, customer_id: customerId, first_name: first, last_name: rest.join(" ") || null, phone: stored || null, is_primary: row.isPrimary, source: "manual",
      });
      if (inserted.error) return;
    }
    setContacts([...contacts, row]);
    setName("");
    setPhone("");
  }

  async function removeContact(id: string) {
    if (live) {
      await getSupabase().from("customer_contacts").update({ deleted_at: new Date().toISOString() }).eq("id", id);
    }
    setContacts(contacts.filter((item) => item.id !== id));
    setConfirm("");
  }
}
