"use client";

import { useState, type ReactNode } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { PageHeader } from "@/components/shell/page-header";
import { StatusChip } from "@/components/status-chip";
import { EmptyState, ErrorState } from "@/components/states";
import { CustomerEditor } from "@/components/customers/customer-editor";
import { CUSTOMER_SECTIONS, Fold, SectionControls, useSectionGroup } from "@/components/records/record-sections";
import { LiveCustomerList, labelize } from "@/components/customers/live-customers";
import { useBrandForRecord, useFieldOps } from "@/lib/data/store";
import { useSession } from "@/lib/supabase/auth";
import { useTerms } from "@/lib/terminology-context";
import { SEEDED_CUSTOMER_IDS } from "@/lib/data/seed";
import {
  brandOf,
  byId,
  childProperties,
  customerName,
  customersForBrand,
  jobsForCustomer,
  jobsForProperty,
  propertyAccess,
  propertyChain,
  propertyHeading,
  topProperties,
} from "@/lib/data/selectors";
import { cityLine, formatOfficeDate, formatPhone, phoneMatches, telHref } from "@/lib/format";
import { PhoneInput } from "@/components/phone-input";
import type { Property } from "@/lib/data/types";

export function CustomerList() {
  const { session, demo } = useSession();
  const { db, activeBrandId, actions, error } = useFieldOps();
  const { t } = useTerms();
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [accountType, setAccountType] = useState("all");
  const [status, setStatus] = useState("all");
  const [open, setOpen] = useState(false);
  const [inlineId, setInlineId] = useState<string | null>(null);
  const [form, setForm] = useState({ displayName: "", phone: "", email: "", city: "" });
  if (session && !demo) return <LiveCustomerList />;
  if (!db) return null;
  const brand = brandOf(db, activeBrandId);
  const needle = query.trim().toLowerCase();
  const rows = customersForBrand(db, activeBrandId).filter((customer) => {
    const profile = mockAccount(customer.id);
    if (accountType !== "all" && profile.accountType !== accountType) return false;
    if (status !== "all" && profile.status !== status) return false;
    if (!needle) return true;
    const hay = `${customer.displayName} ${customer.email ?? ""}`.toLowerCase();
    return hay.includes(needle) || phoneMatches(needle, customer.phone);
  });

  function openCustomer(id: string) {
    if (SEEDED_CUSTOMER_IDS.includes(id)) router.push(`/customers/${id}`);
    else setInlineId(id);
  }

  async function saveCustomer() {
    try {
      const id = await actions.createCustomer({
        brandId: activeBrandId,
        displayName: form.displayName,
        phone: form.phone,
        email: form.email || null,
        city: form.city,
      });
      toast.success("Customer saved");
      setOpen(false);
      setForm({ displayName: "", phone: "", email: "", city: "" });
      if (id) setInlineId(id);
    } catch {
      return;
    }
  }

  return (
    <div>
      <PageHeader
        eyebrow={brand.shortName}
        title={t("customer", "plural")}
        description={`A phone number is enough. Email can wait. ${t("property", "plural")} and ${t("job", "singular", "lower")} history sit on the ${t("customer", "singular", "lower")}.`}
        actions={
          <Button className="h-11" onClick={() => setOpen(true)}>
            New customer
          </Button>
        }
      />
      <Label htmlFor="customer-search" className="sr-only">
        Search customers
      </Label>
      <Input
        id="customer-search"
        value={query}
        onChange={(event) => setQuery(event.target.value)}
        placeholder="Name or phone"
        className="h-11"
      />
      <div className="mt-2 grid gap-2 sm:grid-cols-2">
        <Filter label="Account type" value={accountType} onChange={setAccountType} options={[["all", "All types"], ["residential", "Residential"], ["commercial", "Commercial"]]} />
        <Filter label="Status" value={status} onChange={setStatus} options={[["all", "All statuses"], ["active", "Active"], ["inactive", "Inactive"], ["prospect", "Prospect"], ["lost", "Lost"], ["do_not_service", "Do not service"]]} />
        <Filter label="Brand" value={brand.code} onChange={() => undefined} options={[[brand.code, brand.shortName]]} />
        <Filter label="Needs review" value="all" onChange={() => undefined} options={[["all", "All"], ["yes", "Needs review"]]} />
      </div>
      <ul className="mt-4 space-y-2">
        {rows.length === 0 ? (
          <li>
            <EmptyState title="No customers match" body="Try a different name or phone, or save a new customer with just a number." />
          </li>
        ) : (
          rows.map((customer) => (
            <li key={customer.id}>
              <button
                type="button"
                onClick={() => openCustomer(customer.id)}
                className="flex w-full items-center justify-between gap-3 rounded-2xl border border-border bg-card px-4 py-3 text-left"
              >
                <span>
                  <span className="block font-medium">{customer.displayName}</span>
                  <span className="block text-sm text-muted-foreground">
                    {labelize(mockAccount(customer.id).accountType)} · {formatPhone(customer.phone)}
                    {customer.email ? "" : " · Phone only"}
                  </span>
                </span>
                <span className="text-sm text-muted-foreground">{topProperties(db, customer.id).length} properties</span>
              </button>
            </li>
          ))
        )}
      </ul>
      {inlineId ? (
        <div className="mt-6">
          <CustomerDetail id={inlineId} />
        </div>
      ) : null}
      <Sheet open={open} onOpenChange={setOpen}>
        <SheetContent side="bottom" className="max-h-[90vh] rounded-t-3xl">
          <SheetHeader>
            <SheetTitle>New {brand.shortName} {t("customer", "singular", "lower")}</SheetTitle>
            <SheetDescription>Phone is required. Name, email, and city can be filled in later.</SheetDescription>
          </SheetHeader>
          <div className="grid gap-3 px-4">
            <Field label="Phone" id="new-phone">
              <PhoneInput id="new-phone" value={form.phone} onChange={(value) => setForm({ ...form, phone: value })} className="h-11" />
            </Field>
            <Field label="Name" id="new-name">
              <Input id="new-name" value={form.displayName} onChange={(event) => setForm({ ...form, displayName: event.target.value })} className="h-11" />
            </Field>
            <Field label="Email" id="new-email">
              <Input id="new-email" type="email" value={form.email} onChange={(event) => setForm({ ...form, email: event.target.value })} className="h-11" />
            </Field>
            <Field label="City" id="new-city">
              <Input id="new-city" value={form.city} onChange={(event) => setForm({ ...form, city: event.target.value })} className="h-11" />
            </Field>
          </div>
          {error ? <p className="px-4 text-sm text-destructive" role="alert">{error}</p> : null}
          <SheetFooter>
            <Button className="h-11" onClick={saveCustomer}>
              Save {t("customer", "singular", "lower")}
            </Button>
          </SheetFooter>
        </SheetContent>
      </Sheet>
    </div>
  );
}

function Filter({ label, value, onChange, options }: { label: string; value: string; onChange: (value: string) => void; options: string[][] }) {
  return (
    <label className="grid gap-1 text-sm">
      <span>{label}</span>
      <select value={value} onChange={(event) => onChange(event.target.value)} className="h-11 rounded-lg px-2">
        {options.map(([id, name]) => <option key={id} value={id}>{name}</option>)}
      </select>
    </label>
  );
}

function mockAccount(id: string): { accountType: string; subtype: string; status: string; needsReview: boolean; reasons: string[]; brands: string[] } {
  if (id === "cust_harbor") return { accountType: "commercial", subtype: "property_manager", status: "active", needsReview: true, reasons: ["Confirm who receives the bill"], brands: ["GPFM", "GPPS"] };
  if (id === "cust_meridian") return { accountType: "commercial", subtype: "landlord", status: "active", needsReview: false, reasons: [], brands: ["GPFM"] };
  if (id === "cust_lena") return { accountType: "commercial", subtype: "landlord", status: "active", needsReview: false, reasons: [], brands: ["GPPS"] };
  if (id === "cust_jill") return { accountType: "residential", subtype: "", status: "lost", needsReview: false, reasons: [], brands: ["GPPS"] };
  return { accountType: "residential", subtype: "", status: "active", needsReview: false, reasons: [], brands: ["GPPS"] };
}

function Field({ label, id, children }: { label: string; id: string; children: ReactNode }) {
  return (
    <div className="grid gap-1.5">
      <Label htmlFor={id}>{label}</Label>
      {children}
    </div>
  );
}

export function CustomerDetail({ id }: { id: string }) {
  const { db } = useFieldOps();
  const { t } = useTerms();
  const sections = useSectionGroup(CUSTOMER_SECTIONS);
  const customer = db ? byId(db.customers, id) : undefined;
  useBrandForRecord(customer?.brandId);
  if (!db) return null;
  if (!customer) return <ErrorState title={`${t("customer")} not in the book`} body="That record is not in the sample data for this session." />;
  const brand = brandOf(db, customer.brandId);
  const profile = mockAccount(customer.id);
  const properties = topProperties(db, customer.id);
  const jobs = jobsForCustomer(db, customer.id);
  return (
    <div>
      <PageHeader
        eyebrow={brand.shortName}
        title={customer.displayName}
        description={undefined}
        actions={
          <a className="inline-flex h-11 items-center rounded-lg bg-primary px-4 text-sm font-medium text-primary-foreground" href={telHref(customer.phone)}>
            Call {formatPhone(customer.phone)}
          </a>
        }
      />
      <SectionControls onExpandAll={() => sections.setAll(true)} onCollapseAll={() => sections.setAll(false)} />
      <section className="mb-4 rounded-2xl border border-border bg-card px-4 py-3">
        <h2 className="text-sm font-medium">Notes</h2>
        <p className="mt-1 whitespace-pre-wrap text-sm">{customer.notes.trim() ? customer.notes : "—"}</p>
      </section>
      <dl className="grid gap-2 text-sm sm:grid-cols-2">
        <div className="rounded-xl bg-card px-3 py-2"><dt className="text-xs text-muted-foreground">Type</dt><dd>{labelize(profile.accountType)}</dd></div>
        <div className="rounded-xl bg-card px-3 py-2"><dt className="text-xs text-muted-foreground">Status</dt><dd>{labelize(profile.status)}</dd></div>
        <div className="rounded-xl bg-card px-3 py-2"><dt className="text-xs text-muted-foreground">Brands</dt><dd>{profile.brands.join(", ") || "—"}</dd></div>
        <div className="rounded-xl bg-card px-3 py-2"><dt className="text-xs text-muted-foreground">Phone</dt><dd>{customer.phone ? <a className="underline" href={telHref(customer.phone)}>{formatPhone(customer.phone)}</a> : "—"}</dd></div>
        <div className="rounded-xl bg-card px-3 py-2"><dt className="text-xs text-muted-foreground">Email</dt><dd>{customer.email ? <a className="underline" href={`mailto:${customer.email}`}>{customer.email}</a> : "—"}</dd></div>
      </dl>
      <section className="mt-4 rounded-2xl border border-border bg-card px-4 py-3 text-sm">
        <h2 className="font-medium">Primary location</h2>
        <p className="mt-1">{properties[0] ? `${properties[0].street}, ${properties[0].city}` : "—"}</p>
      </section>
      <Fold title="More about this customer" open={Boolean(sections.open["customer-more"])} onToggle={(value) => sections.setOne("customer-more", value)}>
        <dl className="grid gap-2 sm:grid-cols-2">
          <div className="rounded-xl bg-background px-3 py-2"><dt className="text-xs text-muted-foreground">Subtype</dt><dd>{profile.subtype ? labelize(profile.subtype) : "—"}</dd></div>
          <div className="rounded-xl bg-background px-3 py-2"><dt className="text-xs text-muted-foreground">Needs review</dt><dd>{profile.needsReview ? "Yes" : "No"}</dd></div>
          <div className="rounded-xl bg-background px-3 py-2"><dt className="text-xs text-muted-foreground">Preferred contact</dt><dd>—</dd></div>
          <div className="rounded-xl bg-background px-3 py-2"><dt className="text-xs text-muted-foreground">Website</dt><dd>—</dd></div>
          <div className="rounded-xl bg-background px-3 py-2"><dt className="text-xs text-muted-foreground">Bill to</dt><dd>—</dd></div>
          <div className="rounded-xl bg-background px-3 py-2"><dt className="text-xs text-muted-foreground">Tags</dt><dd>—</dd></div>
          <div className="rounded-xl bg-background px-3 py-2 sm:col-span-2"><dt className="text-xs text-muted-foreground">Custom fields</dt><dd>—</dd></div>
        </dl>
      </Fold>
      <Fold title="Other locations" open={Boolean(sections.open["customer-locations"])} onToggle={(value) => sections.setOne("customer-locations", value)}>
        {properties.slice(1).length ? properties.slice(1).map((property) => <p key={property.id}>{property.label}: {property.street}, {property.city}</p>) : <p>—</p>}
      </Fold>
      <Fold title="Contacts" open={Boolean(sections.open["customer-contacts"])} onToggle={(value) => sections.setOne("customer-contacts", value)}>
        <p>{customer.displayName} · Primary</p>
        <p className="mt-1">Phone: {customer.phone ? <a className="underline" href={telHref(customer.phone)}>{formatPhone(customer.phone)}</a> : "—"}</p>
        <p className="mt-1">Email: {customer.email ? <a className="underline" href={`mailto:${customer.email}`}>{customer.email}</a> : "—"}</p>
      </Fold>
      <CustomerEditor
        live={false}
        customer={{
          id: customer.id,
          displayName: customer.displayName,
          companyName: profile.accountType === "commercial" ? customer.displayName : "",
          email: customer.email ?? "",
          mobile: "",
          phone: customer.phone,
          accountType: profile.accountType,
          accountSubtype: profile.subtype,
          status: profile.status,
          needsReview: profile.needsReview,
          reviewReasons: profile.reasons,
          notes: customer.notes,
          city: "",
          brands: profile.brands,
          website: "",
          nextFollowUp: "",
          preferredContact: "",
          tags: [],
          billToId: "",
          billToName: "",
          customFields: {},
          locations: properties.map((property) => ({
            id: property.id,
            label: property.label,
            line1: property.street,
            line2: "",
            city: property.city,
            state: property.state,
            postalCode: property.postalCode,
            isPrimary: true,
            isBilling: false,
            accessNotes: "",
          })),
          contacts: [{ id: `${customer.id}-primary`, name: customer.displayName, relationship: "Primary", email: customer.email ?? "", mobile: "", phone: customer.phone, isPrimary: true }],
        }}
      />
      <section>
        <h2 className="font-serif text-xl font-semibold">{t("property", "plural")}</h2>
        {properties.length === 0 ? (
          <div className="mt-2">
            <EmptyState title={`No ${t("property", "singular", "lower")} yet`} body={`The ${t("customer", "singular", "lower")} is saved. Add a street when someone has walked the ${t("job", "singular", "lower")}.`} />
          </div>
        ) : (
          <ul className="mt-2 space-y-2">
            {properties.map((property) => (
              <li key={property.id}>
                <PropertyCard property={property} />
              </li>
            ))}
          </ul>
        )}
      </section>
      <section className="mt-6">
        <h2 className="font-serif text-xl font-semibold">{t("job", "plural")}</h2>
        <ul className="mt-2 space-y-2">
          {jobs.map((job) => (
            <li key={job.id}>
              <Link href={`/jobs/${job.id}`} className="flex items-center justify-between gap-3 rounded-2xl border border-border bg-card px-4 py-3">
                <span>
                  <span className="block font-medium">{job.title}</span>
                  <span className="text-sm text-muted-foreground">{propertyHeading(db, job.propertyId)}</span>
                </span>
                <StatusChip status={job.status} />
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}

function PropertyCard({ property }: { property: Property }) {
  const { db } = useFieldOps();
  if (!db) return null;
  const access = propertyAccess(db, property.id);
  return (
    <Link href={`/properties/${property.id}`} className="block rounded-2xl border border-border bg-card px-4 py-3">
      <span className="block font-medium">{property.kind === "complex" ? property.label : property.label}</span>
      <span className="block text-sm text-muted-foreground">
        {property.street}, {cityLine(property.city, property.state, property.postalCode)}
      </span>
      {access.gate ? <span className="mt-1 block text-sm">Gate {access.gate}</span> : null}
      {property.kind === "complex" ? (
        <span className="mt-2 block text-sm text-muted-foreground">
          {childProperties(db, property.id).length} buildings
        </span>
      ) : null}
    </Link>
  );
}

export function PropertyDetail({ id }: { id: string }) {
  const { db } = useFieldOps();
  const { t } = useTerms();
  const property = db ? byId(db.properties, id) : undefined;
  useBrandForRecord(property?.brandId);
  if (!db) return null;
  if (!property) return <ErrorState title={`${t("property")} not found`} body={`That ${t("property", "singular", "lower")} is not in the sample book.`} />;
  const customer = byId(db.customers, property.customerId);
  const chain = propertyChain(db, property.id);
  const access = propertyAccess(db, property.id);
  const children = childProperties(db, property.id);
  const jobs = jobsForProperty(db, property.id);
  return (
    <div>
      <PageHeader
        eyebrow={customer ? customerName(db, customer.id) : t("property")}
        title={propertyHeading(db, property.id)}
        description={access.notes || "No access note yet."}
      />
      <p className="text-sm text-muted-foreground">
        {chain.map((item) => item.label).join(" / ")} · {property.street}, {cityLine(property.city, property.state, property.postalCode)}
      </p>
      {access.gate ? (
        <p className="mt-3 inline-flex rounded-2xl bg-primary px-4 py-3 font-serif text-2xl text-primary-foreground">Gate {access.gate}</p>
      ) : null}
      {children.length > 0 ? (
        <section className="mt-6">
          <h2 className="font-serif text-xl font-semibold">{property.kind === "complex" ? "Buildings" : "Units"}</h2>
          <ul className="mt-2 space-y-2">
            {children.map((child) => (
              <li key={child.id}>
                <Link href={`/properties/${child.id}`} className="block rounded-2xl border border-border bg-card px-4 py-3">
                  <span className="font-medium">{child.label}</span>
                  <span className="mt-1 block text-sm text-muted-foreground">
                    {childProperties(db, child.id).length > 0
                      ? `${childProperties(db, child.id).length} units`
                      : child.accessNotes}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
      <section className="mt-6">
        <h2 className="font-serif text-xl font-semibold">History</h2>
        {jobs.length === 0 ? (
          <div className="mt-2">
            <EmptyState title="No jobs on this property" body="History shows up here once a lead is tied to the property." />
          </div>
        ) : (
          <ul className="mt-2 space-y-2">
            {jobs.map((job) => (
              <li key={job.id}>
                <Link href={`/jobs/${job.id}`} className="flex items-center justify-between gap-3 rounded-2xl border border-border bg-card px-4 py-3">
                  <span>
                    <span className="block font-medium">{job.title}</span>
                    <span className="text-sm text-muted-foreground">{formatOfficeDate(job.createdOn)}</span>
                  </span>
                  <StatusChip status={job.status} />
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
