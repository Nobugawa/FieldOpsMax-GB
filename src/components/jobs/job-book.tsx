"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useMemo, useState, type ReactNode } from "react";
import { PageHeader } from "@/components/shell/page-header";
import { StatusChip } from "@/components/status-chip";
import { EmptyState, ErrorState } from "@/components/states";
import { useBrandForRecord, useFieldOps } from "@/lib/data/store";
import {
  brandOf,
  byId,
  customerName,
  estimatesForJob,
  invoicesForJob,
  propertyHeading,
  propertyStreet,
} from "@/lib/data/selectors";
import { formatStamp } from "@/lib/format";
import { JOB_STATUSES, JOB_STATUS_LABEL } from "@/lib/data/types";

const BUCKETS = ["all", "estimates", "working", "complete"] as const;

export function JobList() {
  const { db, activeBrandId } = useFieldOps();
  const params = useSearchParams();
  const initial = params.get("bucket") === "estimates" ? "estimates" : "all";
  const [bucket, setBucket] = useState<(typeof BUCKETS)[number]>(initial);
  const [query, setQuery] = useState("");
  const jobs = useMemo(() => {
    if (!db) return [];
    return db.jobs
      .filter((job) => job.brandId === activeBrandId)
      .filter((job) => {
        if (bucket === "estimates") return job.status === "lead" || job.status === "estimate";
        if (bucket === "working") return ["approved", "scheduled", "en_route", "arrived", "in_progress"].includes(job.status);
        if (bucket === "complete") return job.status === "complete" || job.status === "cancelled";
        return true;
      })
      .filter((job) => {
        const needle = query.trim().toLowerCase();
        if (!needle) return true;
        return `${job.title} ${customerName(db, job.customerId)}`.toLowerCase().includes(needle);
      })
      .sort((a, b) => b.createdOn.localeCompare(a.createdOn));
  }, [activeBrandId, bucket, db, query]);

  if (!db) return null;
  const brand = brandOf(db, activeBrandId);

  return (
    <div>
      <PageHeader
        eyebrow={brand.shortName}
        title="Jobs"
        description="The job holds the lead, estimates, visits, photos, invoices, and payments."
      />
      <input
        value={query}
        onChange={(event) => setQuery(event.target.value)}
        placeholder="Search title or customer"
        aria-label="Search jobs"
        className="h-11 w-full rounded-lg border border-input bg-background px-3"
      />
      <div className="mt-3 flex gap-2 overflow-x-auto" role="group" aria-label="Job filter">
        {BUCKETS.map((value) => (
          <button
            key={value}
            type="button"
            aria-pressed={bucket === value}
            onClick={() => setBucket(value)}
            className={`rounded-full px-3 py-1.5 text-sm whitespace-nowrap ${bucket === value ? "bg-primary text-primary-foreground" : "bg-muted text-foreground"}`}
          >
            {value === "all" ? "All" : value === "estimates" ? "Open estimates" : value === "working" ? "In motion" : "Closed"}
          </button>
        ))}
      </div>
      <ul className="mt-4 space-y-2">
        {jobs.length === 0 ? (
          <li>
            <EmptyState title="Nothing in this filter" body="Switch filters or the brand. Cancelled work sits under Closed." />
          </li>
        ) : (
          jobs.map((job) => (
            <li key={job.id}>
              <Link href={`/jobs/${job.id}`} className="flex items-center justify-between gap-3 rounded-2xl border border-border bg-card px-4 py-3">
                <span>
                  <span className="block font-medium">{job.title}</span>
                  <span className="text-sm text-muted-foreground">
                    {customerName(db, job.customerId)} · {propertyHeading(db, job.propertyId)}
                  </span>
                </span>
                <StatusChip status={job.status} />
              </Link>
            </li>
          ))
        )}
      </ul>
    </div>
  );
}

export function JobDetail({ id }: { id: string }) {
  const { db } = useFieldOps();
  const job = db ? byId(db.jobs, id) : undefined;
  useBrandForRecord(job?.brandId);
  if (!db) return null;
  if (!job) return <ErrorState title="Job not found" body="That job is not in the sample book." />;
  const brand = brandOf(db, job.brandId);
  const customer = byId(db.customers, job.customerId);
  const events = db.jobEvents.filter((event) => event.jobId === job.id).sort((a, b) => a.at.localeCompare(b.at));
  const photos = db.photos.filter((photo) => photo.jobId === job.id);
  const estimates = estimatesForJob(db, job.id);
  const invoices = invoicesForJob(db, job.id);

  return (
    <div>
      <PageHeader eyebrow={brand.shortName} title={job.title} description={job.summary} />
      <div className="mb-4 flex flex-wrap gap-1.5" aria-label="Job status">
        {JOB_STATUSES.map((status) => (
          <span key={status} className={status === job.status ? "" : "opacity-40"}>
            <StatusChip status={status} />
            <span className="sr-only">{status === job.status ? `${JOB_STATUS_LABEL[status]} is current` : ""}</span>
          </span>
        ))}
      </div>
      <div className="grid gap-3 md:grid-cols-3">
        <Info label="Customer" body={customer?.displayName ?? "Customer"}>
          {customer ? <Link className="text-sm underline" href={`/customers/${customer.id}`}>Open customer</Link> : null}
        </Info>
        <Info label="Property" body={propertyHeading(db, job.propertyId)}>
          <Link className="text-sm underline" href={`/properties/${job.propertyId}`}>
            {propertyStreet(db, job.propertyId)}
          </Link>
        </Info>
        <Info label="Office notes" body={job.internalNotes} />
      </div>

      <div className="mt-4 flex flex-wrap gap-2">
        {estimates.map((estimate) => (
          <Link key={estimate.id} href={`/estimates/${estimate.id}`} className="rounded-full bg-accent px-3 py-1.5 text-sm">
            {estimate.number}
          </Link>
        ))}
        {invoices.map((invoice) => (
          <Link key={invoice.id} href={`/invoices/${invoice.id}`} className="rounded-full bg-primary px-3 py-1.5 text-sm text-primary-foreground">
            {invoice.number}
          </Link>
        ))}
      </div>

      <section className="mt-8">
        <h2 className="font-serif text-xl font-semibold">Timeline</h2>
        <ol className="mt-3 space-y-3 border-l border-border pl-4">
          {events.map((event) => (
            <li key={event.id} className="relative">
              <span aria-hidden className="absolute top-1.5 -left-[1.3rem] size-2.5 rounded-full bg-primary" />
              <p className="text-xs text-muted-foreground">{formatStamp(event.at)} · {event.kind}</p>
              <p className="font-medium">{event.title}</p>
              {event.body ? <p className="text-sm text-muted-foreground">{event.body}</p> : null}
              {event.refType === "estimate" && event.refId ? (
                <Link className="text-sm underline" href={`/estimates/${event.refId}`}>Open estimate</Link>
              ) : null}
              {event.refType === "invoice" && event.refId ? (
                <Link className="text-sm underline" href={`/invoices/${event.refId}`}>Open invoice</Link>
              ) : null}
            </li>
          ))}
        </ol>
      </section>

      <section className="mt-8">
        <h2 className="font-serif text-xl font-semibold">Photos</h2>
        {photos.length === 0 ? (
          <div className="mt-2">
            <EmptyState title="No photos yet" body="Before and after placeholders land here from the technician view." />
          </div>
        ) : (
          <ul className="mt-3 grid grid-cols-2 gap-3 md:grid-cols-3">
            {photos.map((photo) => (
              <li key={photo.id} className={`rounded-2xl bg-gradient-to-br p-3 text-sm ${tone(photo.tone)}`}>
                <p className="font-medium capitalize">{photo.kind}</p>
                <p>{photo.caption}</p>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

function Info({ label, body, children }: { label: string; body: string; children?: ReactNode }) {
  return (
    <div className="rounded-2xl border border-border bg-card p-4">
      <p className="text-xs font-medium tracking-wide text-muted-foreground uppercase">{label}</p>
      <p className="mt-1 text-sm">{body}</p>
      {children}
    </div>
  );
}

function tone(name: string) {
  if (name === "amber") return "from-amber-100 to-amber-300";
  if (name === "teal") return "from-teal-100 to-teal-300";
  if (name === "forest") return "from-emerald-100 to-emerald-300";
  return "from-stone-100 to-stone-300";
}
