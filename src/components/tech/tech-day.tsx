"use client";

import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from "react";
import Link from "next/link";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { PageHeader } from "@/components/shell/page-header";
import { useFieldOps } from "@/lib/data/store";
import {
  brandOf,
  byId,
  customerName,
  invoicesForJob,
  planDay,
  propertyAccess,
  propertyHeading,
  technicians,
} from "@/lib/data/selectors";
import { DEMO_TODAY, formatMinute, formatPhone } from "@/lib/format";
import { invoiceMath } from "@/lib/data/selectors";

export function TechDay() {
  const { db, activeBrandId } = useFieldOps();
  const techs = db ? technicians(db, activeBrandId) : [];
  const [techId, setTechId] = useState(techs[0]?.id ?? "");
  useEffect(() => {
    setTechId("");
  }, [activeBrandId]);
  const activeTech = techs.find((tech) => tech.id === techId) ?? techs[0];
  if (!db || !activeTech) return null;
  const brand = brandOf(db, activeBrandId);
  const stops = planDay(db, activeTech.id, DEMO_TODAY);

  return (
    <div className="mx-auto max-w-md">
      <PageHeader
        eyebrow="Technician phone"
        title={activeTech.name.split(" ")[0] + "’s day"}
        description={`${brand.shortName} · Monday, November 30. Gate codes, checklist, photos, and signature stay on the stop.`}
      />
      {techs.length > 1 ? (
        <div className="mb-4 flex gap-2" role="group" aria-label="Technician">
          {techs.map((tech) => (
            <button
              key={tech.id}
              type="button"
              aria-pressed={tech.id === activeTech.id}
              onClick={() => setTechId(tech.id)}
              className={`rounded-full px-3 py-1.5 text-sm ${tech.id === activeTech.id ? "bg-primary text-primary-foreground" : "bg-muted"}`}
            >
              {tech.name.split(" ")[0]}
            </button>
          ))}
        </div>
      ) : null}
      <ol className="space-y-4">
        {stops.map((visit, index) => (
          <li key={visit.id}>
            <StopCard visitId={visit.id} index={index + 1} travel={`${visit.travelMinutes} min from ${visit.travelFrom}`} />
          </li>
        ))}
      </ol>
    </div>
  );
}

function StopCard({ visitId, index, travel }: { visitId: string; index: number; travel: string }) {
  const { db, actions } = useFieldOps();
  const [name, setName] = useState("");
  const [ink, setInk] = useState("");
  const [error, setError] = useState("");
  if (!db) return null;
  const visit = byId(db.visits, visitId);
  if (!visit) return null;
  const job = byId(db.jobs, visit.jobId);
  if (!job) return null;
  const customer = byId(db.customers, job.customerId);
  const access = propertyAccess(db, job.propertyId);
  const items = db.checklist.filter((item) => item.visitId === visit.id).sort((a, b) => a.sort - b.sort);
  const photos = db.photos.filter((photo) => photo.visitId === visit.id);
  const signature = db.signatures.find((item) => item.visitId === visit.id);
  const invoice = invoicesForJob(db, job.id).find((item) => invoiceMath(db, item).balanceCents > 0);

  const complete = async () => {
    try {
      await actions.setVisitStatus(visit.id, "complete");
      toast.success("Stop complete");
      setError("");
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Could not complete the stop.");
    }
  };

  return (
    <article className="rounded-3xl border border-border bg-card p-4 shadow-sm">
      <p className="text-xs font-semibold tracking-[0.14em] text-muted-foreground uppercase">Stop {index}</p>
      <h2 className="mt-1 font-serif text-2xl font-semibold">{customer ? customerName(db, customer.id) : job.title}</h2>
      <p className="text-sm text-muted-foreground">
        {formatMinute(visit.startMinute)}–{formatMinute(visit.endMinute)} · {travel}
      </p>
      <p className="mt-1 text-sm">{propertyHeading(db, job.propertyId)}</p>
      {access.gate ? <p className="mt-3 rounded-2xl bg-primary px-3 py-2 font-serif text-2xl text-primary-foreground">Gate {access.gate}</p> : null}
      {access.notes ? <p className="mt-2 text-sm">{access.notes}</p> : null}
      {customer ? <p className="mt-2 text-sm">{formatPhone(customer.phone)}</p> : null}

      <h3 className="mt-4 text-sm font-semibold">Checklist</h3>
      <ul className="mt-2 space-y-2">
        {items.map((item) => (
          <li key={item.id}>
            <label className="flex items-start gap-2 text-sm">
              <input
                type="checkbox"
                className="mt-1 size-4"
                checked={item.done}
                onChange={() => actions.toggleChecklist(item.id)}
              />
              {item.label}
            </label>
          </li>
        ))}
      </ul>

      <h3 className="mt-4 text-sm font-semibold">Photos</h3>
      <div className="mt-2 flex gap-2">
        <Button variant="outline" className="h-10" onClick={() => actions.addPhoto(visit.id, "before")}>Before</Button>
        <Button variant="outline" className="h-10" onClick={() => actions.addPhoto(visit.id, "after")}>After</Button>
      </div>
      <ul className="mt-2 grid grid-cols-2 gap-2">
        {photos.map((photo) => (
          <li key={photo.id} className="rounded-xl bg-muted p-2 text-xs">
            <span className="font-medium capitalize">{photo.kind}</span>
            <span className="block text-muted-foreground">{photo.caption}</span>
          </li>
        ))}
      </ul>

      <h3 className="mt-4 text-sm font-semibold">Signature</h3>
      {signature ? (
        <div className="mt-2">
          <img src={signature.dataUrl} alt={`Signature of ${signature.signedName}`} className="h-24 w-full rounded-xl border bg-white object-contain" />
          <p className="text-sm">{signature.signedName}</p>
        </div>
      ) : (
        <div className="mt-2">
          <SignaturePad onChange={setInk} />
          <Label htmlFor={`sign-${visit.id}`} className="mt-2">Name</Label>
          <Input id={`sign-${visit.id}`} value={name} onChange={(event) => setName(event.target.value)} className="mt-1 h-11" />
          <Button
            className="mt-2 h-10"
            onClick={() =>
              actions
                .saveSignature(visit.id, name, ink)
                .then(() => toast.success("Signature saved"))
                .catch(() => undefined)
            }
          >
            Save signature
          </Button>
        </div>
      )}

      {error ? <p role="alert" className="mt-3 text-sm text-destructive">{error}</p> : null}
      <div className="mt-4 grid gap-2">
        {visit.status === "scheduled" ? (
          <Button className="h-11" onClick={() => actions.sendOnMyWay(visit.id).then(() => toast.success("On-my-way text drafted"))}>
            Text on my way
          </Button>
        ) : null}
        {visit.status !== "complete" ? (
          <Button variant="outline" className="h-11" onClick={complete}>
            Mark complete
          </Button>
        ) : (
          <p className="text-sm text-muted-foreground">This stop is complete.</p>
        )}
        {invoice ? (
          <Link href={`/pay/${invoice.payToken}`} className="inline-flex h-11 items-center justify-center rounded-lg bg-primary text-sm font-medium text-primary-foreground">
            Collect payment
          </Link>
        ) : (
          <p className="text-sm text-muted-foreground">No open balance on this job yet.</p>
        )}
        <Link href={`/jobs/${job.id}`} className="text-center text-sm underline">Job timeline</Link>
      </div>
    </article>
  );
}

function SignaturePad({ onChange }: { onChange: (dataUrl: string) => void }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const drawing = useRef(false);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const ratio = window.devicePixelRatio || 1;
    canvas.width = rect.width * ratio;
    canvas.height = rect.height * ratio;
    const context = canvas.getContext("2d");
    if (!context) return;
    context.scale(ratio, ratio);
    context.lineWidth = 2.2;
    context.lineCap = "round";
    context.strokeStyle = "#1c1915";
  }, []);

  function point(event: ReactPointerEvent<HTMLCanvasElement>) {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();
    return { x: event.clientX - rect.left, y: event.clientY - rect.top };
  }

  return (
    <div>
      <canvas
        ref={canvasRef}
        className="h-32 w-full touch-none rounded-xl border border-border bg-white"
        aria-label="Signature"
        onPointerDown={(event) => {
          const canvas = canvasRef.current;
          const context = canvas?.getContext("2d");
          if (!context) return;
          drawing.current = true;
          const { x, y } = point(event);
          context.beginPath();
          context.moveTo(x, y);
          event.currentTarget.setPointerCapture(event.pointerId);
        }}
        onPointerMove={(event) => {
          if (!drawing.current) return;
          const context = canvasRef.current?.getContext("2d");
          if (!context) return;
          const { x, y } = point(event);
          context.lineTo(x, y);
          context.stroke();
        }}
        onPointerUp={() => {
          drawing.current = false;
          const canvas = canvasRef.current;
          if (canvas) onChange(canvas.toDataURL("image/png"));
        }}
      />
      <button
        type="button"
        className="mt-1 text-sm underline"
        onClick={() => {
          const canvas = canvasRef.current;
          const context = canvas?.getContext("2d");
          if (!canvas || !context) return;
          context.clearRect(0, 0, canvas.width, canvas.height);
          onChange("");
        }}
      >
        Clear
      </button>
    </div>
  );
}
