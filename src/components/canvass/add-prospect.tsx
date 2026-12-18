"use client";

import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { PhoneInput } from "@/components/phone-input";
import { useCanvass } from "@/lib/canvass/store";
import type { CanvassBusiness } from "@/lib/canvass/types";
import type { NewProspectInput } from "@/lib/canvass-repo";
import { formatPhone } from "@/lib/phone";
import { useFieldOps } from "@/lib/data/store";
import { brandOf } from "@/lib/data/selectors";
import { getSupabase } from "@/lib/supabase/client";
import { useSession } from "@/lib/supabase/auth";

const FITS = [
  { id: "gpps", label: "GPPS" },
  { id: "gpfm", label: "GPFM" },
  { id: "both", label: "Both" },
] as const;

const PRIORITIES = [
  { id: "high", label: "High" },
  { id: "med", label: "Med" },
  { id: "low", label: "Low" },
] as const;

export function AddProspectForm({
  town,
  loop,
  onClose,
}: {
  town: string;
  loop: string;
  onClose: () => void;
}) {
  const { data, addProspect } = useCanvass();
  const { session } = useSession();
  const { db, activeBrandId } = useFieldOps();
  const brandCode = db ? brandOf(db, activeBrandId).code.toLowerCase() : "gpps";
  const [name, setName] = useState("");
  const [street, setStreet] = useState("");
  const [city, setCity] = useState(town === "all" ? "" : town);
  const [state, setState] = useState("NJ");
  const [zip, setZip] = useState("");
  const [fit, setFit] = useState<"gpps" | "gpfm" | "both">(brandCode === "gpfm" ? "gpfm" : "gpps");
  const [priority, setPriority] = useState<"high" | "med" | "low">("med");
  const [stage, setStage] = useState("prospect");
  const [targetId, setTargetId] = useState("");
  const [loopCode, setLoopCode] = useState(loop === "all" ? "" : loop);
  const [contact, setContact] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [notes, setNotes] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [targets, setTargets] = useState<{ id: string; name: string }[]>([]);

  useEffect(() => {
    const local = [...new Set(data.businesses.map((item) => item.targetType).filter(Boolean))].sort();
    if (!session) {
      setTargets(local.map((name) => ({ id: "", name })));
      return;
    }
    getSupabase().from("canvass_target_types").select("id, name").is("deleted_at", null).order("name").then(({ data: rows, error: loadError }) => {
      if (loadError || !rows?.length) {
        setTargets(local.map((item) => ({ id: "", name: item })));
        return;
      }
      setTargets(rows.map((row) => ({ id: String(row.id), name: String(row.name) })));
    });
  }, [data.businesses, session]);

  const loops = [...new Set(data.businesses.map((item) => item.loop).filter(Boolean))].sort();

  async function save() {
    setBusy(true);
    setError("");
    const id = crypto.randomUUID();
    const target = targets.find((item) => item.id === targetId) ?? targets.find((item) => item.name === targetId);
    const category = target?.name ?? "";
    const fitLabel = FITS.find((item) => item.id === fit)?.label ?? "GPPS";
    const priorityLabel = PRIORITIES.find((item) => item.id === priority)?.label ?? "Med";
    const business: CanvassBusiness = {
      id,
      bizId: id.slice(0, 8),
      name: name.trim(),
      category,
      mallId: "",
      mallName: "",
      address: street.trim(),
      town: city.trim(),
      phone: formatPhone(phone),
      website: "",
      loop: loopCode,
      stopNumber: null,
      priority: priorityLabel,
      newFit: fitLabel,
      targetType: category,
      askFor: contact.trim(),
      leaveBehind: "",
      pitchAngle: "",
      intelToCapture: "",
      lat: null,
      lng: null,
      notes: notes.trim(),
      stage,
      followUp: "",
      customFields: { email: email.trim(), state, postal_code: zip.trim() },
      visits: [],
      leadAt: null,
      customerName: null,
    };
    const input: NewProspectInput = {
      id,
      name: business.name,
      street: street.trim(),
      town: city.trim(),
      state,
      postalCode: zip.trim(),
      fit,
      priority,
      stage,
      targetTypeId: target?.id ?? "",
      category,
      loop: loopCode,
      contact: contact.trim(),
      phone: formatPhone(phone),
      email: email.trim(),
      notes: notes.trim(),
    };
    try {
      await addProspect(business, input);
      toast.success("Prospect added");
      onClose();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Could not add the prospect");
      setBusy(false);
    }
  }

  return (
    <form className="mb-4 grid max-w-[720px] gap-2 rounded-2xl border border-border bg-card p-3" onSubmit={(event) => { event.preventDefault(); void save(); }}>
      <h2 className="text-lg font-semibold">Add prospect</h2>
      <Label htmlFor="prospect-name">Business name</Label>
      <Input id="prospect-name" value={name} onChange={(event) => setName(event.target.value)} className="h-11" required />
      <Label htmlFor="prospect-street">Address</Label>
      <Input id="prospect-street" value={street} onChange={(event) => setStreet(event.target.value)} className="h-11" />
      <Label htmlFor="prospect-town">Town</Label>
      <Input id="prospect-town" value={city} onChange={(event) => setCity(event.target.value)} className="h-11" />
      <div className="grid gap-2 sm:grid-cols-2">
        <div>
          <Label htmlFor="prospect-state">State</Label>
          <Input id="prospect-state" value={state} onChange={(event) => setState(event.target.value)} className="h-11" />
        </div>
        <div>
          <Label htmlFor="prospect-zip">ZIP</Label>
          <Input id="prospect-zip" value={zip} onChange={(event) => setZip(event.target.value)} className="h-11" />
        </div>
      </div>
      <Label htmlFor="prospect-fit">Brand / fit</Label>
      <select id="prospect-fit" value={fit} onChange={(event) => setFit(event.target.value as "gpps" | "gpfm" | "both")} className="h-11 w-full rounded-lg px-2">
        {FITS.map((item) => <option key={item.id} value={item.id}>{item.label}</option>)}
      </select>
      <Label htmlFor="prospect-priority">Priority</Label>
      <select id="prospect-priority" value={priority} onChange={(event) => setPriority(event.target.value as "high" | "med" | "low")} className="h-11 w-full rounded-lg px-2">
        {PRIORITIES.map((item) => <option key={item.id} value={item.id}>{item.label}</option>)}
      </select>
      <Label htmlFor="prospect-stage">Stage</Label>
      <select id="prospect-stage" value={stage} onChange={(event) => setStage(event.target.value)} className="h-11 w-full rounded-lg px-2">
        <option value="prospect">Prospect</option>
        <option value="visited">Visited</option>
      </select>
      <Label htmlFor="prospect-target">Target / category</Label>
      <select id="prospect-target" value={targetId} onChange={(event) => setTargetId(event.target.value)} className="h-11 w-full rounded-lg px-2">
        <option value="">None</option>
        {targets.map((item) => <option key={item.id || item.name} value={item.id || item.name}>{item.name}</option>)}
      </select>
      <Label htmlFor="prospect-loop">Loop</Label>
      <select id="prospect-loop" value={loopCode} onChange={(event) => setLoopCode(event.target.value)} className="h-11 w-full rounded-lg px-2">
        <option value="">None</option>
        {loops.map((item) => <option key={item} value={item}>{item}</option>)}
      </select>
      <Label htmlFor="prospect-who">Contact name</Label>
      <Input id="prospect-who" value={contact} onChange={(event) => setContact(event.target.value)} className="h-11" />
      <Label htmlFor="prospect-phone">Phone</Label>
      <PhoneInput id="prospect-phone" value={phone} onChange={setPhone} className="h-11" />
      <Label htmlFor="prospect-email">Email</Label>
      <Input id="prospect-email" type="email" value={email} onChange={(event) => setEmail(event.target.value)} className="h-11" />
      <Label htmlFor="prospect-notes">Notes</Label>
      <Textarea id="prospect-notes" value={notes} onChange={(event) => setNotes(event.target.value)} />
      {error ? <p role="alert" className="text-sm text-destructive">{error}</p> : null}
      <div className="flex flex-wrap gap-2">
        <Button type="submit" className="h-11" disabled={busy}>{busy ? "Saving…" : "Save prospect"}</Button>
        <Button type="button" variant="outline" className="h-11" onClick={onClose}>Cancel</Button>
      </div>
    </form>
  );
}
