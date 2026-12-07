"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Input } from "@/components/ui/input";
import { PageHeader } from "@/components/shell/page-header";
import { EmptyState, ErrorState } from "@/components/states";
import { useFieldOps } from "@/lib/data/store";
import { useTerms } from "@/lib/terminology-context";
import { brandOf } from "@/lib/data/selectors";
import { formatOfficeDate, formatPhone, telHref } from "@/lib/format";
import { getSupabase } from "@/lib/supabase/client";
import { CustomerEditor } from "@/components/customers/customer-editor";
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
    const hay = `${row.displayName} ${row.companyName} ${row.email} ${row.phone} ${row.mobile} ${row.city}`.toLowerCase();
    return hay.includes(needle);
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
  useEffect(() => {
    let cancel = false;
    loadCustomerDetail(getSupabase(), id)
      .then((result) => { if (!cancel) setRow(result); })
      .catch((reason) => { if (!cancel) setError(reason instanceof Error ? reason.message : "Could not open the customer"); });
    return () => { cancel = true; };
  }, [id]);
  if (error) return <ErrorState title={t("customer")} body={error} />;
  if (!row) return <p className="text-sm">Opening the customer…</p>;
  const phone = row.mobile || row.phone;
  return (
    <div>
      <PageHeader
        eyebrow={row.brands.join(" · ") || t("customer")}
        title={row.displayName}
        description={row.companyName || row.notes}
        actions={phone ? <a className="inline-flex h-11 items-center rounded-lg bg-primary px-4 text-sm font-medium text-primary-foreground" href={telHref(phone)}>Call {formatPhone(phone)}</a> : undefined}
      />
      {row.needsReview ? (
        <p role="status" className="mb-4 rounded-2xl bg-[#f3e6c8] px-3 py-2 text-sm">
          Needs review{row.reviewReasons.length ? `: ${row.reviewReasons.join(", ")}` : "."}
        </p>
      ) : null}
      <dl className="grid gap-2 text-sm sm:grid-cols-2">
        <Fact label="Type" value={labelize(row.accountType)} />
        <Fact label="Subtype" value={labelize(row.accountSubtype)} />
        <Fact label="Status" value={labelize(row.status)} />
        <Fact label="Brands" value={row.brands.join(", ") || "—"} />
        <Fact label="Website" value={row.website || "—"} />
        <Fact label="Next follow-up" value={row.nextFollowUp ? formatOfficeDate(row.nextFollowUp) : "—"} />
      </dl>
      {row.notes ? <p className="mt-4 text-sm">{row.notes}</p> : null}
      <section className="mt-6">
        <h2 className="text-xl font-semibold">Locations</h2>
        <ul className="mt-2 space-y-2">
          {row.locations.map((place) => (
            <li key={place.id} className="rounded-2xl border border-border bg-card px-4 py-3 text-sm">
              <span className="font-medium">{place.label || (place.isPrimary ? "Primary" : "Location")}</span>
              <span className="mt-1 block text-muted-foreground">{[place.line1, place.line2, place.city, place.state, place.postalCode].filter(Boolean).join(", ")}</span>
              {place.accessNotes ? <span className="mt-1 block">{place.accessNotes}</span> : null}
            </li>
          ))}
        </ul>
      </section>
      <section className="mt-6">
        <h2 className="text-xl font-semibold">Contacts</h2>
        <ul className="mt-2 space-y-2">
          {row.contacts.map((person) => (
            <li key={person.id} className="rounded-2xl border border-border bg-card px-4 py-3 text-sm">
              <span className="font-medium">{person.name || "Contact"}{person.isPrimary ? " · Primary" : ""}</span>
              <span className="mt-1 block text-muted-foreground">{[person.relationship, formatPhone(person.mobile || person.phone), person.email].filter(Boolean).join(" · ")}</span>
            </li>
          ))}
        </ul>
      </section>
      <CustomerEditor customer={row} live />
    </div>
  );
}

function Fact({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl bg-card px-3 py-2">
      <dt className="text-xs text-muted-foreground">{label}</dt>
      <dd>{value}</dd>
    </div>
  );
}
