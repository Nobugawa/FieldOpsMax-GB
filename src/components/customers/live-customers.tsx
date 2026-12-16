"use client";

import { useEffect, useState, type ReactNode } from "react";
import Link from "next/link";
import { Input } from "@/components/ui/input";
import { PageHeader } from "@/components/shell/page-header";
import { EmptyState, ErrorState } from "@/components/states";
import { useFieldOps } from "@/lib/data/store";
import { useTerms } from "@/lib/terminology-context";
import { brandOf } from "@/lib/data/selectors";
import { formatOfficeDate, formatPhone, phoneMatches, telHref } from "@/lib/format";
import { getSupabase } from "@/lib/supabase/client";
import { CustomerEditor } from "@/components/customers/customer-editor";
import { CUSTOMER_SECTIONS, Fold, SectionControls, useSectionGroup } from "@/components/records/record-sections";
import { Button } from "@/components/ui/button";
import { NewCustomerForm } from "@/components/customers/new-customer";
import { loadCustomerDetail, loadCustomerDirectory, type CustomerDetail, type CustomerRow } from "@/lib/customers-repo";

const TYPES = ["all", "residential", "commercial"] as const;
const STATUSES = ["all", "active", "inactive", "prospect", "lost", "do_not_service"] as const;

export function labelize(value: string): string {
  if (!value) return "—";
  return value.replaceAll("_", " ").replace(/\b\w/g, (letter) => letter.toUpperCase());
}

export function LiveCustomerList() {
  const { db, activeBrandId } = useFieldOps();
  const { t } = useTerms();
  const brandCode = db ? brandOf(db, activeBrandId).code : "gpps";
  const [rows, setRows] = useState<CustomerRow[]>([]);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const [ready, setReady] = useState(false);
  const [query, setQuery] = useState("");
  const [accountType, setAccountType] = useState("all");
  const [status, setStatus] = useState("all");
  const [brand, setBrand] = useState<string>(brandCode);
  const [review, setReview] = useState("all");
  const [follow, setFollow] = useState("all");
  const [creating, setCreating] = useState(false);

  useEffect(() => {
    setBrand(brandCode);
  }, [brandCode]);

  useEffect(() => {
    let cancel = false;
    setReady(false);
    loadCustomerDirectory(getSupabase(), brand)
      .then((result) => {
        if (cancel) return;
        setRows(result.rows);
        setNotice(result.notice);
      })
      .catch((reason) => {
        if (!cancel) setError(reason instanceof Error ? reason.message : "Could not load customers");
      })
      .finally(() => {
        if (!cancel) setReady(true);
      });
    return () => {
      cancel = true;
    };
  }, [brand]);

  const needle = query.trim().toLowerCase();
  const shown = rows.filter((row) => {
    if (accountType !== "all" && row.accountType !== accountType) return false;
    if (status !== "all" && row.status !== status) return false;
    if (review === "yes" && !row.needsReview) return false;
    if (review === "no" && row.needsReview) return false;
    if (follow === "due" && (!row.nextFollowUp || row.nextFollowUp > todayEt())) return false;
    if (follow === "scheduled" && !row.nextFollowUp) return false;
    if (follow === "none" && row.nextFollowUp) return false;
    if (!needle) return true;
    const hay = `${row.displayName} ${row.companyName} ${row.email} ${row.city}`.toLowerCase();
    return hay.includes(needle) || phoneMatches(needle, row.phone, row.mobile);
  });

  return (
    <div>
      <PageHeader
        eyebrow={brand.toUpperCase()}
        title={t("customer", "plural")}
        description={ready ? `${shown.length} on this brand. Jobs and invoices stay on the sample book.` : "Opening your customer list."}
        actions={<Button className="h-11" onClick={() => setCreating((value) => !value)}>{creating ? "Close" : "New customer"}</Button>}
      />
      {creating ? <NewCustomerForm brandCode={brand} onClose={() => setCreating(false)} /> : null}
      {notice ? <p className="mb-3 text-sm">{notice}</p> : null}
      {error ? <ErrorState title="Customer list" body={error} /> : null}
      <div className="grid gap-2 sm:grid-cols-2">
        <Input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Name, company, or phone" aria-label="Search customers" className="h-11 sm:col-span-2" />
        <Filter label="Account type" value={accountType} onChange={setAccountType} options={TYPES.map((item) => ({ id: item, label: item === "all" ? "All types" : labelize(item) }))} />
        <Filter label="Status" value={status} onChange={setStatus} options={STATUSES.map((item) => ({ id: item, label: item === "all" ? "All statuses" : labelize(item) }))} />
        <Filter label="Brand" value={brand} onChange={setBrand} options={[{ id: "gpps", label: "GPPS" }, { id: "gpfm", label: "GPFM" }]} />
        <Filter label="Needs review" value={review} onChange={setReview} options={[{ id: "all", label: "All" }, { id: "yes", label: "Needs review" }, { id: "no", label: "Reviewed" }]} />
        <Filter label="Follow-up" value={follow} onChange={setFollow} options={[{ id: "all", label: "All" }, { id: "due", label: "Due" }, { id: "scheduled", label: "Scheduled" }, { id: "none", label: "None" }]} />
      </div>
      <ul className="mt-4 space-y-2">
        {ready && shown.length === 0 ? (
          <li><EmptyState title="No customers match" body="Try another type, status, or brand." /></li>
        ) : shown.map((row) => (
          <li key={row.id}>
            <Link href={`/customers/record?id=${row.id}`} className="flex items-center justify-between gap-3 rounded-2xl border border-border bg-card px-4 py-3">
              <span>
                <span className="block font-medium">{row.displayName}</span>
                <span className="block text-sm text-muted-foreground">
                  {labelize(row.accountType)} · {formatPhone(row.mobile || row.phone)}
                  {row.needsReview ? " · Needs review" : ""}
                  {row.nextFollowUp ? ` · Follow-up ${formatOfficeDate(row.nextFollowUp)}` : ""}
                </span>
              </span>
              <span className="text-sm text-muted-foreground">{row.city}</span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}

function todayEt(): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "America/New_York", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());
}

function Filter({ label, value, onChange, options }: { label: string; value: string; onChange: (value: string) => void; options: { id: string; label: string }[] }) {
  return (
    <label className="grid gap-1 text-sm">
      <span>{label}</span>
      <select value={value} onChange={(event) => onChange(event.target.value)} className="h-11 rounded-lg px-2">
        {options.map((option) => <option key={option.id} value={option.id}>{option.label}</option>)}
      </select>
    </label>
  );
}

export function LiveCustomerDetail({ id }: { id: string }) {
  const { t } = useTerms();
  const [row, setRow] = useState<CustomerDetail | null>(null);
  const [error, setError] = useState("");
  const [reloadKey, setReloadKey] = useState(0);
  const sections = useSectionGroup(CUSTOMER_SECTIONS);
  useEffect(() => {
    let cancel = false;
    loadCustomerDetail(getSupabase(), id)
      .then((result) => { if (!cancel) setRow(result); })
      .catch((reason) => { if (!cancel) setError(reason instanceof Error ? reason.message : "Could not open the customer"); });
    return () => { cancel = true; };
  }, [id, reloadKey]);
  if (error) return <ErrorState title={t("customer")} body={error} />;
  if (!row) return <p className="text-sm">Opening the customer…</p>;
  const phone = row.mobile || row.phone;
  const primary = row.locations.find((place) => place.isPrimary) ?? row.locations[0];
  const others = row.locations.filter((place) => place !== primary);
  const customEntries = Object.entries(row.customFields).filter(([key]) => key !== "website" && key !== "next_follow_up_on");
  return (
    <div>
      <PageHeader
        eyebrow={row.brands.join(" · ") || t("customer")}
        title={row.displayName}
        description={row.companyName || undefined}
        actions={phone ? <a className="inline-flex h-11 items-center rounded-lg bg-primary px-4 text-sm font-medium text-primary-foreground" href={telHref(phone)}>Call {formatPhone(phone)}</a> : undefined}
      />
      <SectionControls onExpandAll={() => sections.setAll(true)} onCollapseAll={() => sections.setAll(false)} />
      <NotesCard text={row.notes} />
      <dl className="grid gap-2 text-sm sm:grid-cols-2">
        <Fact label="Type" value={labelize(row.accountType)} />
        <Fact label="Status" value={labelize(row.status)} />
        <Fact label="Brands" value={dash(row.brands.join(", "))} />
        <Fact label="Mobile" value={phoneLink(row.mobile)} />
        <Fact label="Phone" value={phoneLink(row.phone)} />
        <Fact label="Email" value={row.email ? <a className="underline" href={`mailto:${row.email}`}>{row.email}</a> : "—"} />
        <Fact label="Next follow-up" value={row.nextFollowUp ? formatDay(row.nextFollowUp) : "—"} />
      </dl>
      <section className="mt-4 rounded-2xl border border-border bg-card px-4 py-3 text-sm">
        <h2 className="font-medium">Primary location</h2>
        <p className="mt-1 whitespace-pre-wrap">{primary ? placeLine(primary) : "—"}</p>
      </section>
      <Fold title="More about this customer" open={Boolean(sections.open["customer-more"])} onToggle={(value) => sections.setOne("customer-more", value)}>
        <dl className="grid gap-2 sm:grid-cols-2">
          <Fact label="Subtype" value={dash(row.accountSubtype ? labelize(row.accountSubtype) : "")} />
          <Fact label="Preferred contact" value={dash(row.preferredContact ? labelize(row.preferredContact) : "")} />
          <Fact label="Website" value={row.website ? <a className="underline" href={webHref(row.website)}>{row.website}</a> : "—"} />
          <Fact label="Bill to" value={row.billToId ? <Link className="underline" href={`/customers/record?id=${row.billToId}`}>{row.billToName || "Open the account"}</Link> : "—"} />
          <Fact label="Needs review" value={row.needsReview ? `Yes${row.reviewReasons.length ? `: ${row.reviewReasons.join(", ")}` : ""}` : "No"} />
          <div className="rounded-xl bg-background px-3 py-2 sm:col-span-2">
            <dt className="text-xs text-muted-foreground">Tags</dt>
            <dd className="mt-1">{row.tags.length ? <span className="flex flex-wrap gap-2">{row.tags.map((tag) => <span key={tag} className="rounded-full border border-[#5c564c] bg-white px-3 py-1">{tag}</span>)}</span> : "—"}</dd>
          </div>
          <div className="rounded-xl bg-background px-3 py-2 sm:col-span-2">
            <dt className="text-xs text-muted-foreground">Custom fields</dt>
            <dd className="mt-1">{customEntries.length ? customEntries.map(([key, value]) => <span key={key} className="block">{labelize(key)}: {value}</span>) : "—"}</dd>
          </div>
        </dl>
      </Fold>
      <Fold title="Other locations" open={Boolean(sections.open["customer-locations"])} onToggle={(value) => sections.setOne("customer-locations", value)}>
        {others.length ? (
          <ul className="space-y-2">
            {others.map((place) => (
              <li key={place.id}>
                <span className="font-medium">{place.label || "Location"}</span>
                <span className="mt-1 block">{placeLine(place)}</span>
                <span className="mt-1 block text-muted-foreground">Access notes: {dash(place.accessNotes)}</span>
              </li>
            ))}
          </ul>
        ) : <p>—</p>}
      </Fold>
      <Fold title="Contacts" open={Boolean(sections.open["customer-contacts"])} onToggle={(value) => sections.setOne("customer-contacts", value)}>
        {row.contacts.length ? (
          <ul className="space-y-3">
            {row.contacts.map((person) => (
              <li key={person.id}>
                <span className="font-medium">{dash(person.name)}{person.isPrimary ? " · Primary" : ""}</span>
                <span className="mt-1 block">Role: {dash(person.relationship)}</span>
                <span className="mt-1 block">Phone: {phoneLink(person.phone)} · Mobile: {phoneLink(person.mobile)}</span>
                <span className="mt-1 block">Email: {person.email ? <a className="underline" href={`mailto:${person.email}`}>{person.email}</a> : "—"}</span>
              </li>
            ))}
          </ul>
        ) : <p>—</p>}
      </Fold>
      <CustomerEditor customer={row} live onSaved={() => setReloadKey((value) => value + 1)} />
    </div>
  );
}

function NotesCard({ text }: { text: string }) {
  return (
    <section className="mb-4 rounded-2xl border border-border bg-card px-4 py-3">
      <h2 className="text-sm font-medium">Notes</h2>
      <p className="mt-1 whitespace-pre-wrap text-sm">{text.trim() ? text : "—"}</p>
    </section>
  );
}

function dash(value: string): string {
  return value.trim() ? value : "—";
}

function phoneLink(value: string): ReactNode {
  return value.trim() ? <a className="underline" href={telHref(value)}>{formatPhone(value)}</a> : "—";
}

function placeLine(place: { line1: string; line2: string; city: string; state: string; postalCode: string }): string {
  const line = [place.line1, place.line2, place.city, place.state, place.postalCode].filter(Boolean).join(", ");
  return line || "—";
}

function Fact({ label, value }: { label: string; value: ReactNode }) {
  return (
    <div className="rounded-xl bg-card px-3 py-2">
      <dt className="text-xs text-muted-foreground">{label}</dt>
      <dd>{value}</dd>
    </div>
  );
}

function formatDay(iso: string): string {
  const [year, month, day] = iso.slice(0, 10).split("-").map(Number);
  if (!year || !month || !day) return iso;
  return new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" }).format(new Date(Date.UTC(year, month - 1, day, 12)));
}

function webHref(value: string): string {
  return /^https?:\/\//i.test(value) ? value : `https://${value}`;
}
