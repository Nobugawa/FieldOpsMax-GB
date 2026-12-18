"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { PageHeader } from "@/components/shell/page-header";
import { HandwritingArea } from "@/components/ink/handwriting-area";
import { ImageAnnotator } from "@/components/ink/image-annotator";
import { useCanvass } from "@/lib/canvass/store";
import { CANVASS_STAGES, SIDE_STAGES, VISIT_OUTCOMES, wantsLead, type CanvassVisit, type VisitOutcome } from "@/lib/canvass/types";
import { friendlyLeaveBehind, primaryOutcome, toggleOutcome } from "@/lib/canvass/visit-outcomes";
import { ConvertCustomerForm } from "@/components/canvass/convert-customer";
import { CanvassStatus } from "@/components/canvass/canvass-status";
import { loadChangeLog, loadMembership } from "@/lib/canvass-repo";
import { AuditHistory } from "@/components/history/audit-history";
import type { AuditRow } from "@/lib/audit-summary";
import { formatEt } from "@/lib/format";
import { BUILTIN_PLATFORMS, addPlatform, loadPlatforms } from "@/lib/platforms";
import { getSupabase } from "@/lib/supabase/client";
import { useSession } from "@/lib/supabase/auth";
import { useTerms } from "@/lib/terminology-context";
import { sortByName, type AlphaOrder } from "@/lib/canvass/sort";
import { AddProspectForm } from "@/components/canvass/add-prospect";

export function PipelineScreen() {
  const { data, ready, source } = useCanvass();
  const { t } = useTerms();
  const [fit, setFit] = useState("all");
  const [loop, setLoop] = useState("all");
  const [town, setTown] = useState("all");
  const [priority, setPriority] = useState("all");
  const [target, setTarget] = useState("all");
  const [alpha, setAlpha] = useState<AlphaOrder>("az");
  const [adding, setAdding] = useState(false);
  const towns = [...new Set(data.businesses.map((item) => item.town).filter(Boolean))].sort();
  const loops = ["all", ...new Set(data.businesses.map((item) => item.loop).filter(Boolean))];
  const fits = ["all", ...new Set(data.businesses.map((item) => item.newFit).filter(Boolean))];
  const priorities = ["all", ...new Set(data.businesses.map((item) => item.priority).filter(Boolean))];
  const targets = ["all", ...new Set(data.businesses.map((item) => item.targetType).filter(Boolean))];
  const rows = data.businesses.filter((item) => {
    if (fit !== "all" && !item.newFit.toLowerCase().startsWith(fit.toLowerCase())) return false;
    if (loop !== "all" && item.loop !== loop) return false;
    if (town !== "all" && item.town !== town) return false;
    if (priority !== "all" && item.priority !== priority) return false;
    if (target !== "all" && item.targetType !== target) return false;
    return true;
  });
  const sorted = sortByName(rows, alpha, (item) => item.name);
  const counts = Object.fromEntries(CANVASS_STAGES.map((stage) => [stage.id, rows.filter((item) => item.stage === stage.id).length]));
  return (
    <div>
      <PageHeader
        eyebrow={source === "live" ? "Your list" : source === "device" ? "On this device" : "Sample list"}
        title="Prospects"
        description={ready ? (source === "live" ? `${rows.length} businesses on your account.` : source === "device" ? `${rows.length} businesses on this device only.` : `${rows.length} fictional businesses.`) : "Opening the canvass book."}
        actions={<Button className="h-11" onClick={() => setAdding((value) => !value)}>{adding ? "Close" : "Add prospect"}</Button>}
      />
      {adding ? <AddProspectForm town={town} loop={loop} onClose={() => setAdding(false)} /> : null}
      <CanvassStatus />
      <div className="mb-3 flex flex-wrap gap-2 text-sm">
        <Select label="Fit" value={fit} onChange={setFit} options={fits} />
        <Select label="Loop" value={loop} onChange={setLoop} options={loops} />
        <Select label="Town" value={town} onChange={setTown} options={["all", ...towns]} />
        <Select label="Priority" value={priority} onChange={setPriority} options={priorities} />
        <Select label="Target" value={target} onChange={setTarget} options={targets} />
        <Select label="Sort" value={alpha} onChange={(value) => setAlpha(value as AlphaOrder)} options={["az", "za"]} />
      </div>
      <div className="mb-3 flex gap-2 text-xs">
        <Link href="/canvass/funnel" className="underline">Funnel</Link>
        <Link href="/canvass/route" className="underline">Route</Link>
        <Link href="/canvass/channels" className="underline">Referral and bids</Link>
      </div>
      <div className="flex gap-3 overflow-x-auto pb-2">
        {CANVASS_STAGES.map((stage, index) => {
          const cards = sorted.filter((item) => item.stage === stage.id);
          const side = SIDE_STAGES.has(stage.id);
          const base = side ? counts.visited || counts.prospect : counts[CANVASS_STAGES[index - 1]?.id] || 0;
          const rate = index === 0 || !base ? null : Math.round((cards.length / base) * 100);
          const rateLabel = side ? "of visited" : "from prior";
          return (
            <section key={stage.id} className="w-56 shrink-0">
              <h2 className="text-sm font-semibold">{stage.label}</h2>
              <p className="text-xs text-muted-foreground">{cards.length}{rate != null ? ` · ${rate}% ${rateLabel}` : ""}</p>
              <ul className="mt-2 space-y-2">
                {cards.map((item) => (
                  <li key={item.id}>
                    <Link href={`/canvass/prospect?id=${item.id}`} className="block rounded-xl border border-border bg-card px-3 py-2">
                      <span className="block text-sm font-medium">{item.name}</span>
                      <span className="text-xs text-muted-foreground">{item.town} · {item.newFit} · {item.priority}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          );
        })}
      </div>
      <p className="sr-only">{t("customer")}</p>
    </div>
  );
}

function Select({ label, value, onChange, options }: { label: string; value: string; onChange: (value: string) => void; options: string[] }) {
  return (
    <label className="grid gap-1">
      <span>{label}</span>
      <select value={value} onChange={(event) => onChange(event.target.value)} className="h-10 rounded-lg border border-[#5c564c] bg-white px-2 text-foreground">
        {options.map((option) => <option key={option} value={option}>{option === "az" ? "A–Z" : option === "za" ? "Z–A" : option === "route" ? "Route order" : option === "all" ? "All" : option}</option>)}
      </select>
    </label>
  );
}

export function FunnelScreen() {
  const { data } = useCanvass();
  const counts = CANVASS_STAGES.map((stage) => ({ ...stage, count: data.businesses.filter((item) => item.stage === stage.id).length }));
  const visits = data.businesses.flatMap((item) => item.visits);
  const byDay = new Map<string, number>();
  const outcomes = new Map<string, number>();
  for (const visit of visits) {
    const day = visit.at.slice(0, 10);
    byDay.set(day, (byDay.get(day) ?? 0) + 1);
    const picked = visit.outcomes?.length ? visit.outcomes : [visit.outcome];
    for (const name of picked) outcomes.set(name, (outcomes.get(name) ?? 0) + 1);
  }
  const [alpha, setAlpha] = useState<AlphaOrder>("az");
  const due = sortByName(
    data.businesses.filter((item) => item.followUp && item.followUp <= "2026-12-03" && item.stage !== "won" && item.stage !== "lost" && item.stage !== "do_not_contact"),
    alpha,
    (item) => item.name,
  );
  return (
    <div>
      <PageHeader eyebrow="Canvass" title="Funnel" description="Stage counts, conversion, visits, and follow-ups." />
      <CanvassStatus />
      <ul className="grid max-w-[720px] gap-2">
        {counts.map((stage, index) => {
          const side = SIDE_STAGES.has(stage.id);
          const prior = side ? counts.find((item) => item.id === "visited")?.count ?? 0 : index === 0 ? stage.count : counts[index - 1].count;
          const rate = index === 0 || !prior ? "—" : `${Math.round((stage.count / prior) * 100)}%${side ? " of visited" : ""}`;
          return (
            <li key={stage.id} className="flex items-baseline gap-2 rounded-xl bg-card px-3 py-2 text-sm odd:bg-muted/60">
              <span className="font-medium">{stage.label}</span>
              <span className="min-w-4 flex-1 border-b border-dotted border-border" />
              <span>{stage.count} · {rate}</span>
            </li>
          );
        })}
      </ul>
      <h2 className="mt-6 text-lg font-semibold">Visits</h2>
      <ul className="mt-2 text-sm">
        {[...byDay.entries()].map(([day, count]) => <li key={day}>{day}: {count}</li>)}
      </ul>
      <h2 className="mt-4 text-lg font-semibold">Outcomes</h2>
      <ul className="mt-2 text-sm">{[...outcomes.entries()].map(([name, count]) => <li key={name}>{name.replaceAll("_", " ")} · {count}</li>)}</ul>
      <h2 className="mt-4 text-lg font-semibold">By loop and brand fit</h2>
      <p className="text-sm">Loop A {data.businesses.filter((item) => item.loop === "A").length} · Loop B {data.businesses.filter((item) => item.loop === "B").length}</p>
      <p className="text-sm">GPFM {data.businesses.filter((item) => item.newFit.startsWith("GPFM")).length} · GPPS {data.businesses.filter((item) => item.newFit.startsWith("GPPS")).length}</p>
      <div className="mt-4 flex items-end justify-between gap-3">
        <h2 className="text-lg font-semibold">Follow-ups due</h2>
        <Select label="Sort" value={alpha} onChange={(value) => setAlpha(value as AlphaOrder)} options={["az", "za"]} />
      </div>
      <ul className="mt-2 space-y-1 text-sm">
        {due.map((item) => <li key={item.id}>{item.followUp} · {item.name} · {item.town}</li>)}
      </ul>
    </div>
  );
}

export function RouteScreen() {
  const { data } = useCanvass();
  const [loopId, setLoopId] = useState("B");
  const [order, setOrder] = useState<"route" | AlphaOrder>("route");
  useEffect(() => {
    if (data.loops.some((item) => item.id === loopId)) return;
    const today = new Date().toLocaleDateString("en-CA", { timeZone: "America/New_York" });
    const match = data.loops.find((item) => item.plannedOn === today) ?? data.loops[0];
    if (match) setLoopId(match.id);
  }, [data.loops, loopId]);
  const loop = data.loops.find((item) => item.id === loopId) ?? data.loops[0];
  const stops = useMemo(() => {
    const plazas = data.plazas.filter((item) => item.loop === loopId).sort((a, b) => (a.stopNumber ?? 99) - (b.stopNumber ?? 99));
    return plazas.map((plaza) => ({
      plaza,
      businesses: data.businesses.filter((item) => item.mallId === plaza.mallId),
    }));
  }, [data, loopId]);
  return (
    <div>
      <PageHeader eyebrow="Phone route" title={loop?.title ?? "Route"} description={loop?.driveSummary} />
      <CanvassStatus />
      <div className="mb-3 flex flex-wrap items-end gap-2">
        <Select label="Order" value={order} onChange={(value) => setOrder(value as "route" | AlphaOrder)} options={["route", "az", "za"]} />
      </div>
      <div className="mb-3 flex gap-2">
        {data.loops.map((item) => (
          <button key={item.id} type="button" aria-pressed={item.id === loopId} onClick={() => setLoopId(item.id)} className={`rounded-full px-3 py-1 text-sm ${item.id === loopId ? "bg-primary text-primary-foreground" : "bg-muted"}`}>
            {item.label ?? `Loop ${item.id}`}
          </button>
        ))}
      </div>
      {order === "route" ? <ul className="space-y-4">
        {stops.map((stop, index) => (
          <li key={stop.plaza.mallId} className="rounded-2xl border border-border bg-card p-3">
            <p className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">Stop {stop.plaza.stopNumber}</p>
            <h2 className="text-lg font-semibold">{stop.plaza.name}</h2>
            <p className="text-sm text-muted-foreground">{stop.plaza.address}, {stop.plaza.town}</p>
            {loop?.legs[index] ? (
              <a className="mt-2 inline-block text-sm underline" href={loop.legs[index].url} target="_blank" rel="noreferrer">{loop.legs[index].label}</a>
            ) : null}
            <ul className="mt-3 space-y-2">
              {stop.businesses.map((business) => (
                <li key={business.id} className="rounded-xl bg-muted/60 px-3 py-2">
                  <p className="font-medium">{business.name}</p>
                  <p className="text-sm">Ask for {business.askFor}</p>
                  <p className="text-sm text-muted-foreground">{business.pitchAngle}</p>
                  <p className="text-sm">Leave {friendlyLeaveBehind(business.leaveBehind)}</p>
                  <p className="text-sm">Capture {business.intelToCapture}</p>
                  <div className="mt-2 flex gap-3 text-sm">
                    <Link className="underline" href={`/canvass/visit?id=${business.id}`}>Log visit</Link>
                    <Link className="underline" href={`/canvass/prospect?id=${business.id}`}>Detail</Link>
                  </div>
                </li>
              ))}
            </ul>
          </li>
        ))}
      </ul> : (
        <ul className="space-y-2">
          {sortByName(data.businesses.filter((item) => item.loop === loopId), order, (item) => item.name).map((business) => (
            <li key={business.id} className="rounded-xl border border-border bg-card px-3 py-2">
              <p className="font-medium">{business.name}</p>
              <p className="text-sm text-muted-foreground">{business.town} · {business.address}</p>
              <div className="mt-2 flex gap-3 text-sm">
                <Link className="underline" href={`/canvass/visit?id=${business.id}`}>Log visit</Link>
                <Link className="underline" href={`/canvass/prospect?id=${business.id}`}>Detail</Link>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export function VisitScreen() {
  const params = useSearchParams();
  const id = params.get("id") ?? "";
  const { data, logVisit } = useCanvass();
  const business = data.businesses.find((item) => item.id === id);
  const [picked, setPicked] = useState<VisitOutcome[]>(["left_materials"]);
  const [spokeWith, setSpokeWith] = useState("");
  const [role, setRole] = useState("");
  const [fmCompany, setFmCompany] = useState("");
  const [platform, setPlatform] = useState("");
  const [pmCompany, setPmCompany] = useState("");
  const [notes, setNotes] = useState("");
  const [followUp, setFollowUp] = useState("");
  const [photos, setPhotos] = useState<{ id: string; dataUrl: string; annotationPng?: string; annotationLayers?: unknown }[]>([]);
  const [activePhoto, setActivePhoto] = useState<string | null>(null);
  const [handwriting, setHandwriting] = useState("");
  const [inkStrokes, setInkStrokes] = useState<unknown>([]);
  const [annotationPng, setAnnotationPng] = useState("");
  const [annotationLayers, setAnnotationLayers] = useState<unknown>([]);
  const [checked, setChecked] = useState<string[]>([]);
  const [askLead, setAskLead] = useState(false);
  const [saved, setSaved] = useState(false);
  const leave = (business?.leaveBehind ?? "").split(/[;,]/).map((item) => item.trim()).filter(Boolean);
  if (!business) return <p className="text-sm">Pick a stop from the route.</p>;
  const stop = business;

  function save(makeLead: boolean) {
    logVisit(stop.id, {
      id: crypto.randomUUID(),
      at: new Date().toISOString(),
      outcome: primaryOutcome(picked) as VisitOutcome,
      outcomes: picked,
      spokeWith,
      role,
      leaveBehinds: checked,
      fmCompany,
      platform,
      pmCompany,
      notes,
      followUp,
      photoDataUrl: photos[0]?.dataUrl ?? "",
      photos,
      handwritingNote: handwriting,
      inkStrokes,
      annotationPng,
      annotationLayers,
    }, makeLead);
    setAskLead(false);
    setSaved(true);
  }

  return (
    <div>
      <PageHeader eyebrow={business.bizId} title={business.name} description={`${business.mallName} · ${business.town}`} />
      <CanvassStatus />
      <div className="flex flex-wrap gap-2" role="group" aria-label="Outcome">
        {VISIT_OUTCOMES.map((item) => (
          <button key={item.id} type="button" aria-pressed={picked.includes(item.id)} onClick={() => setPicked((current) => toggleOutcome(current, item.id) as VisitOutcome[])} className={`rounded-full px-3 py-2 text-sm ${picked.includes(item.id) ? "bg-primary text-primary-foreground" : "bg-muted"}`}>
            {item.label}
          </button>
        ))}
      </div>
      <div className="mt-3 grid gap-2">
        <Label htmlFor="spoke">Spoke with</Label>
        <Input id="spoke" value={spokeWith} onChange={(event) => setSpokeWith(event.target.value)} className="h-11" />
        <Label htmlFor="role">Role</Label>
        <Input id="role" value={role} onChange={(event) => setRole(event.target.value)} className="h-11" />
        <p className="text-sm font-medium">Leave-behinds</p>
        {leave.map((item) => (
          <label key={item} className="flex items-center gap-2 text-sm">
            <input type="checkbox" checked={checked.includes(item)} onChange={() => setChecked((rows) => rows.includes(item) ? rows.filter((row) => row !== item) : [...rows, item])} />
            {friendlyLeaveBehind(item)}
          </label>
        ))}
        <Label htmlFor="fm">FM company</Label>
        <Input id="fm" value={fmCompany} onChange={(event) => setFmCompany(event.target.value)} className="h-11" />
        <PlatformField value={platform} onChange={setPlatform} />
        <Label htmlFor="pm">PM company</Label>
        <Input id="pm" value={pmCompany} onChange={(event) => setPmCompany(event.target.value)} className="h-11" />
        <Label htmlFor="notes">Notes</Label>
        <Input id="notes" value={notes} onChange={(event) => setNotes(event.target.value)} className="h-11" />
        <Label htmlFor="follow">Follow-up date</Label>
        <Input id="follow" type="date" value={followUp} onChange={(event) => setFollowUp(event.target.value)} className="h-11" />
        {photos.length ? (
          <ul className="flex gap-2 overflow-x-auto">
            {photos.map((shot) => (
              <li key={shot.id}>
                <button type="button" className={`rounded-xl border-2 ${shot.id === activePhoto ? "border-primary" : "border-transparent"}`} onClick={() => setActivePhoto(shot.id)}>
                  <img src={shot.annotationPng || shot.dataUrl} alt="" className="h-16 w-16 rounded-lg object-cover" />
                </button>
              </li>
            ))}
          </ul>
        ) : null}
      </div>
      <div className="mt-4">
        <HandwritingArea onSave={(doc) => { setHandwriting(doc.pngDataUrl); setInkStrokes(doc.strokes); }} />
      </div>
      <div className="mt-4">
        <ImageAnnotator
          sourceId={business.id}
          onPhoto={(dataUrl) => {
            const shotId = crypto.randomUUID();
            setPhotos((rows) => [...rows, { id: shotId, dataUrl }]);
            setActivePhoto(shotId);
          }}
          onSave={(doc) => {
            setAnnotationPng(doc.pngDataUrl);
            setAnnotationLayers(doc.layers);
            setPhotos((rows) => rows.map((row) => row.id === activePhoto ? { ...row, annotationPng: doc.pngDataUrl, annotationLayers: doc.layers } : row));
          }}
        />
      </div>
      <Button
        className="mt-4 h-12 w-full"
        onClick={() => {
          if (!picked.length) return;
          if (wantsLead(picked)) setAskLead(true);
          else save(false);
        }}
      >
        Save visit
      </Button>
      {askLead ? (
        <div className="mt-3 rounded-2xl border border-border bg-card p-3" role="dialog" aria-label="Convert to lead">
          <p className="font-medium">Convert to lead?</p>
          <p className="text-sm text-muted-foreground">Interested and callback visits can become a lead. The visit stays on the timeline.</p>
          <div className="mt-2 flex gap-2">
            <Button className="h-11" onClick={() => save(true)}>Yes, make a lead</Button>
            <Button variant="outline" className="h-11" onClick={() => save(false)}>Not now</Button>
          </div>
        </div>
      ) : null}
      {saved ? <p className="mt-3 text-sm" role="status">Visit recorded. It syncs when you are signed in and online.</p> : null}
    </div>
  );
}

export function ProspectScreen() {
  const params = useSearchParams();
  const id = params.get("id") ?? "";
  const { data, acceptLead, source } = useCanvass();
  const { client, session } = useSession();
  const { t } = useTerms();
  const business = data.businesses.find((item) => item.id === id);
  const [serverLog, setServerLog] = useState<AuditRow[]>([]);
  const [showConvert, setShowConvert] = useState(false);
  useEffect(() => {
    if (!session || source !== "live" || !id) return;
    loadChangeLog(client, id).then((rows) => setServerLog(rows.map((row) => ({
      at: String(row.occurred_at ?? ""),
      action: String(row.action ?? ""),
      table: String(row.entity_table ?? ""),
      entityId: String(row.entity_id ?? ""),
      oldValues: (row.old_values ?? {}) as Record<string, unknown>,
      newValues: (row.new_values ?? {}) as Record<string, unknown>,
    })))).catch(() => setServerLog([]));
  }, [client, id, session, source]);
  if (!business) return <p className="text-sm">That prospect is not in the book.</p>;
  const stage = CANVASS_STAGES.find((item) => item.id === business.stage)?.label;
  return (
    <div>
      <PageHeader eyebrow={`${business.bizId} · ${stage ?? business.stage}`} title={business.name} description={`${business.address}, ${business.town}`} />
      <CanvassStatus />
      <p className="text-sm">Ask for {business.askFor}. {business.pitchAngle}</p>
      <p className="mt-1 text-sm text-muted-foreground">{business.newFit} · {business.priority} · Loop {business.loop}</p>
      <div className="mt-3 flex flex-wrap gap-2">
        <Link href={`/canvass/visit?id=${business.id}`} className="inline-flex h-11 items-center rounded-lg bg-primary px-4 text-sm text-primary-foreground">Log visit</Link>
        {!business.leadAt && (business.stage === "interested" || business.stage === "contact_made") ? (
          <Button className="h-11" variant="outline" onClick={() => acceptLead(business.id)}>Convert to lead</Button>
        ) : null}
        {business.customerId || business.customerName ? (
          <Link className="inline-flex h-11 items-center text-sm underline" href={business.customerId && source === "live" ? `/customers/record?id=${business.customerId}` : "/customers/"}>
            Customer: {business.customerName || business.name}
          </Link>
        ) : (
          <Button className="h-11" variant="outline" onClick={() => setShowConvert(true)}>Convert to customer</Button>
        )}
      </div>
      {showConvert && !business.customerId ? <div className="mt-4"><ConvertCustomerForm business={business} /></div> : null}
      <h2 className="mt-6 text-lg font-semibold">Visit timeline</h2>
      <ol className="mt-2 space-y-2 border-l border-border pl-3 text-sm">
        {business.visits.map((visit) => (
          <VisitLine key={visit.id} businessId={business.id} visit={visit} />
        ))}
        {business.leadAt ? <li>Lead opened {formatEt(business.leadAt)}</li> : null}
        {business.customerName ? <li>Converted to {t("customer", "singular", "lower")} without dropping the visit history.</li> : null}
      </ol>
      <AuditHistory
        rows={serverLog}
        extra={source === "live" ? [] : business.visits.map((visit) => ({ at: visit.at, text: `Visit logged, ${(visit.outcomes?.length ? visit.outcomes : [visit.outcome]).map((item) => item.replaceAll("_", " ")).join(", ")}` }))}
      />
    </div>
  );
}

export function ChannelScreen() {
  const { data } = useCanvass();
  const [alpha, setAlpha] = useState<AlphaOrder>("az");
  const referrals = sortByName(data.referrals, alpha, (item) => item.name);
  const bids = sortByName(data.bids, alpha, (item) => item.entity);
  return (
    <div>
      <PageHeader eyebrow="Canvass" title="Referral and bid channels" description="Short lists from the workbook. Fake rows ship with the prototype." />
      <Select label="Sort" value={alpha} onChange={(value) => setAlpha(value as AlphaOrder)} options={["az", "za"]} />
      <h2 className="mt-4 text-lg font-semibold">Referral channel</h2>
      <ul className="mt-2 space-y-2">
        {referrals.map((item) => (
          <li key={item.id} className="rounded-xl border border-border bg-card px-3 py-2 text-sm">
            <p className="font-medium">{item.name}</p>
            <p>{item.town} · Ask {item.askFor}</p>
            <p className="text-muted-foreground">{item.whatToAsk}</p>
          </li>
        ))}
      </ul>
      <h2 className="mt-4 text-lg font-semibold">Bid channel</h2>
      <ul className="mt-2 space-y-2">
        {bids.map((item) => (
          <li key={item.id} className="rounded-xl border border-border bg-card px-3 py-2 text-sm">
            <p className="font-medium">{item.entity}</p>
            <p>{item.type} · {item.county}</p>
            <p className="text-muted-foreground">{item.notes}</p>
          </li>
        ))}
      </ul>
      <Button
        className="mt-4 h-11"
        variant="outline"
        onClick={() => {
          const lines = [["bizId", "name", "at", "outcome", "spokeWith", "notes", "followUp"]];
          for (const business of data.businesses) {
            for (const visit of business.visits) {
              lines.push([business.bizId, business.name, visit.at, visit.outcome, visit.spokeWith, visit.notes, visit.followUp]);
            }
          }
          const csv = lines.map((row) => row.map((cell) => `"${String(cell).replaceAll('"', '""')}"`).join(",")).join("\n");
          const blob = new Blob([csv], { type: "text/csv" });
          const url = URL.createObjectURL(blob);
          const link = document.createElement("a");
          link.href = url;
          link.download = "canvass-visits.csv";
          link.click();
          URL.revokeObjectURL(url);
        }}
      >
        Export visits CSV
      </Button>
    </div>
  );
}

function PlatformField({ value, onChange }: { value: string; onChange: (value: string) => void }) {
  const { session } = useSession();
  const [options, setOptions] = useState(BUILTIN_PLATFORMS);
  const [adding, setAdding] = useState(false);
  const [custom, setCustom] = useState("");
  useEffect(() => {
    if (!session) return;
    loadPlatforms(getSupabase()).then(setOptions).catch(() => setOptions(BUILTIN_PLATFORMS));
  }, [session]);
  const selected = options.includes(value) || value === "" ? value : value;
  return (
    <div className="grid gap-1">
      <Label htmlFor="platform">Platform</Label>
      <select
        id="platform"
        className="h-11 w-full rounded-lg border border-[#5c564c] bg-white px-2 text-foreground"
        value={adding ? "__add" : selected}
        onChange={(event) => {
          if (event.target.value === "__add") {
            setAdding(true);
            return;
          }
          setAdding(false);
          onChange(event.target.value);
        }}
      >
        <option value="">Choose a platform</option>
        {(options.includes(value) || !value ? options : [value, ...options]).map((name) => <option key={name} value={name}>{name}</option>)}
        <option value="__add">Add another…</option>
      </select>
      {adding ? (
        <div className="flex gap-2">
          <Input value={custom} onChange={(event) => setCustom(event.target.value)} aria-label="New platform" className="h-11" />
          <Button type="button" className="h-11" onClick={() => {
            const name = custom.trim();
            if (!name) return;
            setOptions((current) => current.includes(name) ? current : [...current, name]);
            onChange(name);
            setAdding(false);
            setCustom("");
            if (session) {
              loadMembership(getSupabase()).then((member) => {
                if (member) return addPlatform(getSupabase(), member.tenantId, name);
                return undefined;
              }).catch(() => undefined);
            }
          }}>Save</Button>
          <Button type="button" variant="outline" className="h-11" onClick={() => { setAdding(false); setCustom(""); }}>Cancel</Button>
        </div>
      ) : null}
    </div>
  );
}

function VisitLine({ businessId, visit }: { businessId: string; visit: CanvassVisit }) {
  const { editVisit } = useCanvass();
  const [open, setOpen] = useState(false);
  const [picked, setPicked] = useState<VisitOutcome[]>(visit.outcomes?.length ? visit.outcomes : [visit.outcome]);
  const [spokeWith, setSpokeWith] = useState(visit.spokeWith);
  const [role, setRole] = useState(visit.role);
  const [notes, setNotes] = useState(visit.notes);
  const [followUp, setFollowUp] = useState(visit.followUp);
  const [when, setWhen] = useState(visit.at.slice(0, 16));
  const names = (visit.outcomes?.length ? visit.outcomes : [visit.outcome]).map((item) => item.replaceAll("_", " ")).join(", ");
  return (
    <li>
      <button type="button" className="text-left" onClick={() => setOpen((value) => !value)}>
        <p className="font-medium">{names}</p>
        <p className="text-muted-foreground">{formatEt(visit.at)} · {visit.spokeWith} {visit.role}</p>
        {visit.updatedAt ? <p className="text-xs text-muted-foreground">edited {formatEt(visit.updatedAt)}</p> : null}
        {visit.notes ? <p>{visit.notes}</p> : null}
      </button>
      {open ? (
        <div className="mt-2 grid gap-2 rounded-xl bg-muted/50 p-2">
          <div className="flex flex-wrap gap-1">
            {VISIT_OUTCOMES.map((item) => (
              <button key={item.id} type="button" aria-pressed={picked.includes(item.id)} onClick={() => setPicked((current) => toggleOutcome(current, item.id) as VisitOutcome[])} className={`rounded-full px-2 py-1 text-xs ${picked.includes(item.id) ? "bg-primary text-primary-foreground" : "bg-white"}`}>
                {item.label}
              </button>
            ))}
          </div>
          <Input value={spokeWith} onChange={(event) => setSpokeWith(event.target.value)} aria-label="Spoke with" className="h-10" />
          <Input value={role} onChange={(event) => setRole(event.target.value)} aria-label="Role" className="h-10" />
          <Input value={notes} onChange={(event) => setNotes(event.target.value)} aria-label="Notes" className="h-10" />
          <Input type="date" value={followUp} onChange={(event) => setFollowUp(event.target.value)} aria-label="Follow-up date" className="h-10" />
          <Input type="datetime-local" value={when} onChange={(event) => setWhen(event.target.value)} aria-label="Visit date and time" className="h-10" />
          <Button type="button" className="h-10" onClick={() => {
            editVisit(businessId, visit.id, {
              outcome: primaryOutcome(picked) as VisitOutcome,
              outcomes: picked,
              spokeWith,
              role,
              notes,
              followUp,
              at: when ? new Date(when).toISOString() : visit.at,
            });
            setOpen(false);
          }}>Save visit</Button>
        </div>
      ) : null}
    </li>
  );
}
