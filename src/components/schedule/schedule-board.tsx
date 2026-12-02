"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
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
import { EmptyState } from "@/components/states";
import { useFieldOps } from "@/lib/data/store";
import { useTerms } from "@/lib/terminology-context";
import {
  brandOf,
  byId,
  customerName,
  planDay,
  propertyCity,
  propertyHeading,
  technicians,
  type PlannedVisit,
} from "@/lib/data/selectors";
import { addDays, DEMO_TODAY, formatMinute, formatOfficeDate, formatOfficeDateLong } from "@/lib/format";
import type { Visit } from "@/lib/data/types";

const DAY_START = 7 * 60;
const DAY_END = 18 * 60;
const PX = 1.05;

function weekStart(iso: string): string {
  const [year, month, day] = iso.split("-").map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  const weekday = date.getUTCDay();
  const delta = weekday === 0 ? -6 : 1 - weekday;
  return addDays(iso, delta);
}

function slots(): number[] {
  const values: number[] = [];
  for (let minute = DAY_START; minute < DAY_END; minute += 30) values.push(minute);
  return values;
}

export function ScheduleBoard() {
  const { db, activeBrandId, actions } = useFieldOps();
  const { t } = useTerms();
  const [mode, setMode] = useState<"day" | "week">("day");
  const [cursor, setCursor] = useState(DEMO_TODAY);
  const [sheetVisit, setSheetVisit] = useState<string | null>(null);
  const [draft, setDraft] = useState({ technicianId: "", serviceDate: DEMO_TODAY, startMinute: 8 * 60 });
  const [message, setMessage] = useState<string | null>(null);
  const [announce, setAnnounce] = useState("");
  const days = useMemo(() => {
    const start = weekStart(cursor);
    return Array.from({ length: 7 }, (_, index) => addDays(start, index));
  }, [cursor]);

  if (!db) return null;
  const brand = brandOf(db, activeBrandId);
  const techs = technicians(db, activeBrandId);

  function openSheet(visit: Visit) {
    setSheetVisit(visit.id);
    setDraft({
      technicianId: visit.technicianId,
      serviceDate: visit.serviceDate,
      startMinute: visit.startMinute,
    });
  }

  async function saveSheet() {
    if (!sheetVisit) return;
    try {
      await actions.rescheduleVisit({ visitId: sheetVisit, ...draft });
      setAnnounce(`Moved to ${formatOfficeDate(draft.serviceDate)} at ${formatMinute(draft.startMinute)}.`);
      toast.success("Stop moved");
      setSheetVisit(null);
    } catch {
      /* store surfaces the error */
    }
  }

  async function onMyWay(visitId: string) {
    try {
      const text = await actions.sendOnMyWay(visitId);
      setMessage(text);
    } catch {
      /* store surfaces the error */
    }
  }

  return (
    <div>
      <p className="sr-only" aria-live="polite">
        {announce}
      </p>
      <PageHeader
        eyebrow={brand.shortName}
        title={mode === "day" ? formatOfficeDateLong(cursor) : "This week"}
        description="Drag a stop to another time or lane, or open it and set the time. Travel minutes follow the town-to-town hop."
        actions={
          <>
            <div className="flex rounded-full bg-muted p-1" role="group" aria-label="Schedule range">
              {(["day", "week"] as const).map((value) => (
                <button
                  key={value}
                  type="button"
                  aria-pressed={mode === value}
                  className={`rounded-full px-3 py-1.5 text-sm ${mode === value ? "bg-card shadow-sm" : "text-muted-foreground"}`}
                  onClick={() => setMode(value)}
                >
                  {value === "day" ? "Day" : "Week"}
                </button>
              ))}
            </div>
            <Button variant="outline" className="h-10" onClick={() => setCursor(DEMO_TODAY)}>
              Demo day
            </Button>
            <Button
              variant="outline"
              className="h-10"
              onClick={() => setCursor(addDays(cursor, mode === "day" ? -1 : -7))}
            >
              Previous
            </Button>
            <Button
              variant="outline"
              className="h-10"
              onClick={() => setCursor(addDays(cursor, mode === "day" ? 1 : 7))}
            >
              Next
            </Button>
          </>
        }
      />

      {mode === "day" ? (
        <DayLanes
          date={cursor}
          techIds={techs.map((tech) => tech.id)}
          onOpen={openSheet}
          onMyWay={onMyWay}
          onCommit={async (input) => {
            try {
              await actions.rescheduleVisit(input);
              setAnnounce(`Moved to ${formatMinute(input.startMinute)}.`);
              toast.success("Stop moved");
            } catch {
              /* surfaced in the shell */
            }
          }}
        />
      ) : (
        <div className="grid gap-3 md:grid-cols-7">
          {days.map((date) => (
            <section key={date} className="rounded-2xl border border-border bg-card p-2">
              <h2 className="px-1 text-sm font-medium">{formatOfficeDate(date)}</h2>
              <ul className="mt-2 space-y-2">
                {techs.flatMap((tech) =>
                  planDay(db, tech.id, date).map((visit) => {
                    const job = byId(db.jobs, visit.jobId);
                    if (!job) return null;
                    return (
                      <li key={visit.id}>
                        <button
                          type="button"
                          onClick={() => openSheet(visit)}
                          className="w-full rounded-xl bg-muted px-2 py-2 text-left text-xs"
                        >
                          <span className="block font-medium">
                            {formatMinute(visit.startMinute)} {customerName(db, job.customerId)}
                          </span>
                          <span className="text-muted-foreground">{tech.name.split(" ")[0]}</span>
                        </button>
                      </li>
                    );
                  }),
                )}
              </ul>
            </section>
          ))}
        </div>
      )}

      <Sheet open={sheetVisit != null} onOpenChange={(open) => !open && setSheetVisit(null)}>
        <SheetContent side="bottom" className="max-h-[85vh] overflow-y-auto rounded-t-3xl bg-popover pb-8">
          <SheetHeader>
            <SheetTitle>Move this stop</SheetTitle>
            <SheetDescription>Choose the technician, day, and start time. The length stays the same.</SheetDescription>
          </SheetHeader>
          <div className="grid gap-3 px-4">
            <div className="grid gap-1.5">
              <Label htmlFor="move-date">Day</Label>
              <input
                id="move-date"
                type="date"
                value={draft.serviceDate}
                onChange={(event) => setDraft((current) => ({ ...current, serviceDate: event.target.value }))}
                className="h-11 rounded-lg border border-input bg-background px-3 text-base"
              />
            </div>
            <div className="grid gap-1.5">
              <Label htmlFor="move-start">Start</Label>
              <select
                id="move-start"
                value={draft.startMinute}
                onChange={(event) => setDraft((current) => ({ ...current, startMinute: Number(event.target.value) }))}
                className="h-11 w-full rounded-lg border border-input bg-background px-3"
              >
                {slots().map((minute) => (
                  <option key={minute} value={minute}>
                    {formatMinute(minute)}
                  </option>
                ))}
              </select>
            </div>
            <div className="grid gap-1.5">
              <Label htmlFor="move-tech">{t("technician")}</Label>
              <select
                id="move-tech"
                value={draft.technicianId}
                onChange={(event) => setDraft((current) => ({ ...current, technicianId: event.target.value }))}
                className="h-11 w-full rounded-lg border border-input bg-background px-3"
              >
                {techs.map((tech) => (
                  <option key={tech.id} value={tech.id}>
                    {tech.name}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <SheetFooter>
            <Button className="h-11" onClick={saveSheet}>
              Save time
            </Button>
          </SheetFooter>
        </SheetContent>
      </Sheet>

      <Dialog open={message != null} onOpenChange={(open) => !open && setMessage(null)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>On-my-way text</DialogTitle>
            <DialogDescription>
              Mock send. Nothing left this browser. The stop is marked en route.
            </DialogDescription>
          </DialogHeader>
          <p className="rounded-xl bg-muted p-3 text-sm">{message}</p>
          <DialogFooter>
            <Button className="h-11" onClick={() => setMessage(null)}>
              Close
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function DayLanes({
  date,
  techIds,
  onOpen,
  onMyWay,
  onCommit,
}: {
  date: string;
  techIds: string[];
  onOpen: (visit: Visit) => void;
  onMyWay: (visitId: string) => void;
  onCommit: (input: { visitId: string; technicianId: string; serviceDate: string; startMinute: number }) => void;
}) {
  const { db } = useFieldOps();
  const [preview, setPreview] = useState<{ id: string; start: number; techId: string } | null>(null);
  if (!db) return null;
  const height = (DAY_END - DAY_START) * PX;
  const any = techIds.some((techId) => planDay(db, techId, date).length > 0);

  return (
    <div>
      <div className="overflow-x-auto rounded-2xl border border-border bg-card">
        <div className="flex min-w-[640px]">
          <div className="w-14 shrink-0 border-r border-border" style={{ height: height + 36 }}>
            <div className="h-9" />
            {Array.from({ length: 11 }, (_, index) => (
              <div key={index} className="relative text-[10px] text-muted-foreground" style={{ height: 60 * PX }}>
                <span className="absolute -top-2 left-1">{formatMinute(DAY_START + index * 60)}</span>
              </div>
            ))}
          </div>
          {techIds.map((techId) => {
            const tech = byId(db.staff, techId);
            const visits = planDay(db, techId, date);
            return (
              <div key={techId} className="min-w-44 flex-1 border-r border-border last:border-r-0" data-tech-id={techId}>
                <div className="sticky top-0 z-10 flex h-9 items-center gap-2 border-b border-border bg-card px-2 text-sm font-medium">
                  <span className="size-2.5 rounded-full" style={{ background: tech?.color }} />
                  {tech?.name}
                </div>
                <div className="relative" style={{ height }} data-lane={techId}>
                  {visits.map((visit) => (
                    <VisitBlock
                      key={visit.id}
                      visit={preview?.id === visit.id ? { ...visit, startMinute: preview.start, technicianId: preview.techId } : visit}
                      hidden={preview?.id === visit.id && preview.techId !== techId}
                      onOpen={() => onOpen(visit)}
                      onDrag={(start, nextTech) => setPreview({ id: visit.id, start, techId: nextTech })}
                      onDrop={(start, nextTech) => {
                        setPreview(null);
                        if (start !== visit.startMinute || nextTech !== visit.technicianId) {
                          onCommit({
                            visitId: visit.id,
                            technicianId: nextTech,
                            serviceDate: visit.serviceDate,
                            startMinute: start,
                          });
                        }
                      }}
                    />
                  ))}
                  {preview && preview.techId === techId && !visits.some((visit) => visit.id === preview.id) ? (
                    <div
                      className="pointer-events-none absolute right-1 left-1 rounded-xl border border-dashed border-primary bg-primary/10"
                      style={{
                        top: (preview.start - DAY_START) * PX,
                        height: 60 * PX,
                      }}
                    />
                  ) : null}
                </div>
              </div>
            );
          })}
        </div>
      </div>
      <div className="mt-4 space-y-2">
        {!any ? (
          <EmptyState title="No stops this day" body="Use Next to look at another day, or move a stop onto this date." />
        ) : (
          techIds.flatMap((techId) =>
            planDay(db, techId, date).map((visit) => (
              <StopRow key={visit.id} visit={visit} onOpen={() => onOpen(visit)} onMyWay={() => onMyWay(visit.id)} />
            )),
          )
        )}
      </div>
    </div>
  );
}

function VisitBlock({
  visit,
  hidden,
  onOpen,
  onDrag,
  onDrop,
}: {
  visit: PlannedVisit;
  hidden?: boolean;
  onOpen: () => void;
  onDrag: (start: number, techId: string) => void;
  onDrop: (start: number, techId: string) => void;
}) {
  const { db } = useFieldOps();
  if (!db || hidden) return null;
  const job = byId(db.jobs, visit.jobId);
  if (!job) return null;
  const duration = visit.endMinute - visit.startMinute;
  const top = (visit.startMinute - DAY_START) * PX;

  return (
    <button
      type="button"
      className="absolute right-1 left-1 overflow-hidden rounded-xl px-2 py-1 text-left text-xs text-white shadow-sm"
      style={{ top, height: Math.max(36, duration * PX), background: byId(db.staff, visit.technicianId)?.color ?? "#1e4d3a", touchAction: "none" }}
      aria-label={`${customerName(db, job.customerId)}, ${formatMinute(visit.startMinute)} to ${formatMinute(visit.endMinute)}. ${visit.travelMinutes} minutes from ${visit.travelFrom}.`}
      onPointerDown={(event) => {
        if (event.button !== 0) return;
        event.preventDefault();
        const target = event.currentTarget;
        target.setPointerCapture(event.pointerId);
        const originY = event.clientY;
        const originX = event.clientX;
        const originStart = visit.startMinute;
        let moved = false;
        let start = originStart;
        let techId = visit.technicianId;
        const move = (ev: PointerEvent) => {
          if (Math.abs(ev.clientY - originY) > 8 || Math.abs(ev.clientX - originX) > 12) {
            moved = true;
          }
          const delta = Math.round((ev.clientY - originY) / PX / 30) * 30;
          start = Math.max(DAY_START, Math.min(DAY_END - duration, originStart + delta));
          const lane = document.elementFromPoint(ev.clientX, ev.clientY)?.closest("[data-lane]");
          const found = lane?.getAttribute("data-lane");
          if (found) techId = found;
          if (moved) onDrag(start, techId);
        };
        const up = () => {
          target.removeEventListener("pointermove", move);
          target.removeEventListener("pointerup", up);
          if (moved) onDrop(start, techId);
          else onOpen();
        };
        target.addEventListener("pointermove", move);
        target.addEventListener("pointerup", up);
      }}
    >
      <span className="block font-medium">{customerName(db, job.customerId)}</span>
      <span className="block opacity-90">
        {formatMinute(visit.startMinute)} · {visit.travelMinutes} min from {visit.travelFrom}
      </span>
    </button>
  );
}

function StopRow({ visit, onOpen, onMyWay }: { visit: PlannedVisit; onOpen: () => void; onMyWay: () => void }) {
  const { db } = useFieldOps();
  if (!db) return null;
  const job = byId(db.jobs, visit.jobId);
  const tech = byId(db.staff, visit.technicianId);
  if (!job || !tech) return null;
  return (
    <article className="rounded-2xl border border-border bg-card px-4 py-3">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="font-medium">
            {formatMinute(visit.startMinute)}–{formatMinute(visit.endMinute)} · {customerName(db, job.customerId)}
          </p>
          <p className="text-sm text-muted-foreground">
            {job.title} · {propertyHeading(db, job.propertyId)}, {propertyCity(db, job.propertyId)}
          </p>
          <p className="mt-1 text-sm text-muted-foreground">
            {visit.travelMinutes} min from {visit.travelFrom} · {tech.name}
          </p>
        </div>
        <StatusChip status={job.status} />
      </div>
      <div className="mt-3 flex flex-wrap gap-2">
        <Button variant="outline" className="h-10" onClick={onOpen}>
          Reschedule
        </Button>
        {visit.status === "scheduled" ? (
          <Button className="h-10" onClick={onMyWay}>
            Text on my way
          </Button>
        ) : null}
        <Link href={`/jobs/${job.id}`} className="inline-flex h-10 items-center px-2 text-sm font-medium underline-offset-4 hover:underline">
          Open job
        </Link>
      </div>
    </article>
  );
}
