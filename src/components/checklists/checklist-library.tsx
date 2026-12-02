"use client";

import { useMemo, useState, type ReactNode } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { PageHeader } from "@/components/shell/page-header";
import { useFieldOps } from "@/lib/data/store";
import { useTerms } from "@/lib/terminology-context";
import { brandOf, byId } from "@/lib/data/selectors";
import { formatEt } from "@/lib/format";
import type { ChecklistTemplateItem } from "@/lib/data/types";

type DraftItem = { key: string; label: string; required: boolean; needsPhoto: boolean };

export function ChecklistLibrary() {
  const { db, sessionStaffId } = useFieldOps();
  const { t } = useTerms();
  const [selectedId, setSelectedId] = useState<string | "new" | null>("tpl_turn");
  if (!db) return null;
  const role = byId(db.staff, sessionStaffId)?.role ?? "technician";
  const office = role === "owner" || role === "dispatcher";
  const templates = [...db.checklistTemplates].sort((a, b) => a.name.localeCompare(b.name));

  return (
    <div>
      <PageHeader
        eyebrow="Settings"
        title={`${t("checklist")} library`}
        description={`Office standards for a ${t("job", "singular", "lower")} type. Saving creates a new version. A ${t("job", "singular", "lower")} keeps its own copy.`}
      />
      <p className="mb-4 rounded-2xl bg-accent px-3 py-2 text-sm text-accent-foreground">
        {office
          ? `You are in the office, so you can edit standards. ${t("technician", "plural")} only work the copy on a ${t("job", "singular", "lower")}.`
          : `You are signed in as a ${t("technician", "singular", "lower")}. You can read standards here. Editing them is owner and office only.`}
      </p>
      <ul className="max-w-[720px] space-y-2">
        {templates.map((template) => {
          const brand = brandOf(db, template.brandId);
          const selected = selectedId === template.id;
          return (
            <li key={template.id}>
              <button
                type="button"
                aria-pressed={selected}
                onClick={() => setSelectedId(template.id)}
                className={`w-full rounded-2xl border px-4 py-3 text-left ${selected ? "border-primary bg-card" : "border-border bg-card"}`}
              >
                <span className="font-medium">{template.name}</span>
                <span className="mt-1 block text-sm text-muted-foreground">
                  {brand.shortName} · {template.jobType} · v{template.currentVersion}
                </span>
              </button>
            </li>
          );
        })}
      </ul>
      {office ? (
        <Button className="mt-3 h-11" variant="outline" onClick={() => setSelectedId("new")}>
          New standard
        </Button>
      ) : null}
      {selectedId ? (
        <TemplateEditor templateId={selectedId === "new" ? null : selectedId} office={office} key={selectedId} />
      ) : null}
    </div>
  );
}

function TemplateEditor({ templateId, office }: { templateId: string | null; office: boolean }) {
  const { db, actions, activeBrandId } = useFieldOps();
  const { t } = useTerms();
  const template = db?.checklistTemplates.find((item) => item.id === templateId);
  const versions = useMemo(
    () =>
      (db?.checklistTemplateVersions ?? [])
        .filter((item) => item.templateId === template?.id)
        .sort((a, b) => b.version - a.version),
    [db, template?.id],
  );
  const current = versions.find((item) => item.version === template?.currentVersion) ?? versions[0];
  const [viewVersionId, setViewVersionId] = useState(current?.id ?? "");
  const viewing = versions.find((item) => item.id === viewVersionId) ?? current;
  const sourceItems = (db?.checklistTemplateItems ?? [])
    .filter((item) => item.versionId === (viewing?.id ?? ""))
    .sort((a, b) => a.sort - b.sort);
  const [name, setName] = useState(template?.name ?? "");
  const [jobType, setJobType] = useState(template?.jobType ?? "");
  const [brandId, setBrandId] = useState(template?.brandId ?? activeBrandId);
  const [note, setNote] = useState("");
  const [items, setItems] = useState<DraftItem[]>(
    sourceItems.map((item) => ({
      key: item.id,
      label: item.label,
      required: item.required,
      needsPhoto: item.needsPhoto,
    })),
  );
  const [draft, setDraft] = useState("");
  if (!db) return null;
  const readOnly = !office || (viewing != null && viewing.id !== current?.id);

  function loadVersion(versionId: string) {
    if (!db) return;
    setViewVersionId(versionId);
    const rows = db.checklistTemplateItems
      .filter((item) => item.versionId === versionId)
      .sort((a, b) => a.sort - b.sort);
    setItems(rows.map((item: ChecklistTemplateItem) => ({
      key: item.id,
      label: item.label,
      required: item.required,
      needsPhoto: item.needsPhoto,
    })));
  }

  return (
    <div className="mt-6 grid gap-4 lg:grid-cols-[minmax(0,1fr)_16rem]">
      <form
        className="rounded-2xl border border-border bg-card p-4"
        onSubmit={(event) => {
          event.preventDefault();
          actions
            .saveChecklistTemplate({
              templateId: template?.id ?? null,
              brandId,
              name,
              jobType,
              note,
              items: items.map(({ label, required, needsPhoto }) => ({ label, required, needsPhoto })),
            })
            .then(() => {
              toast.success(template ? `Saved v${(template.currentVersion ?? 0) + 1}` : "Standard created");
              setNote("");
            })
            .catch(() => undefined);
        }}
      >
        <h2 className="text-lg font-semibold">{template ? `${template.name}` : "New standard"}</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          {viewing ? `Showing v${viewing.version}. ` : ""}
          Saving writes a new version and leaves older versions in the history.
        </p>
        <div className="mt-3 grid gap-3">
          <Field label="Name" id="tpl-name">
            <Input id="tpl-name" value={name} disabled={readOnly} onChange={(event) => setName(event.target.value)} className="h-11" />
          </Field>
          <Field label={`${t("job")} type`} id="tpl-type">
            <Input id="tpl-type" value={jobType} disabled={readOnly} onChange={(event) => setJobType(event.target.value)} className="h-11" />
          </Field>
          <Field label="Brand" id="tpl-brand">
            <select
              id="tpl-brand"
              value={brandId}
              disabled={readOnly}
              onChange={(event) => setBrandId(event.target.value)}
              className="h-11 w-full rounded-lg border border-input bg-background px-3"
            >
              {db.brands.map((brand) => (
                <option key={brand.id} value={brand.id}>{brand.shortName}</option>
              ))}
            </select>
          </Field>
          <Field label="Note for this version" id="tpl-note">
            <Input id="tpl-note" value={note} disabled={readOnly} onChange={(event) => setNote(event.target.value)} className="h-11" />
          </Field>
        </div>
        <ul className="mt-4 space-y-2">
          {items.map((item, index) => (
            <li key={item.key} className="rounded-xl bg-muted/60 px-3 py-2">
              <Input
                value={item.label}
                disabled={readOnly}
                aria-label={`Item ${index + 1}`}
                onChange={(event) =>
                  setItems((rows) => rows.map((row) => (row.key === item.key ? { ...row, label: event.target.value } : row)))
                }
                className="h-10"
              />
              <div className="mt-2 flex flex-wrap gap-3 text-sm">
                <label className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={item.required}
                    disabled={readOnly}
                    onChange={(event) =>
                      setItems((rows) => rows.map((row) => (row.key === item.key ? { ...row, required: event.target.checked } : row)))
                    }
                  />
                  Required
                </label>
                <label className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={item.needsPhoto}
                    disabled={readOnly}
                    onChange={(event) =>
                      setItems((rows) => rows.map((row) => (row.key === item.key ? { ...row, needsPhoto: event.target.checked } : row)))
                    }
                  />
                  Needs photo
                </label>
                {!readOnly ? (
                  <>
                    <button type="button" className="underline" disabled={index === 0} onClick={() => setItems((rows) => swap(rows, index, -1))}>Up</button>
                    <button type="button" className="underline" disabled={index === items.length - 1} onClick={() => setItems((rows) => swap(rows, index, 1))}>Down</button>
                    <button type="button" className="underline" onClick={() => setItems((rows) => rows.filter((row) => row.key !== item.key))}>Remove</button>
                  </>
                ) : null}
              </div>
            </li>
          ))}
        </ul>
        {!readOnly ? (
          <div className="mt-3 flex gap-2">
            <Input value={draft} onChange={(event) => setDraft(event.target.value)} placeholder="New item" aria-label="New standard item" className="h-11" />
            <Button
              type="button"
              variant="outline"
              className="h-11"
              onClick={() => {
                if (!draft.trim()) return;
                setItems((rows) => [...rows, { key: `new_${rows.length}_${draft}`, label: draft.trim(), required: false, needsPhoto: false }]);
                setDraft("");
              }}
            >
              Add item
            </Button>
          </div>
        ) : (
          <p className="mt-3 text-sm text-muted-foreground">Older versions stay as they were. Switch back to the current version to edit.</p>
        )}
        {office && !readOnly ? (
          <Button type="submit" className="mt-4 h-11">Save as new version</Button>
        ) : null}
      </form>
      <aside className="rounded-2xl border border-border bg-card p-4">
        <h3 className="font-semibold">Version history</h3>
        <ul className="mt-3 space-y-2">
          {versions.map((version) => {
            const author = byId(db.staff, version.createdById);
            const selected = version.id === viewing?.id;
            return (
              <li key={version.id}>
                <button
                  type="button"
                  aria-pressed={selected}
                  onClick={() => loadVersion(version.id)}
                  className={`w-full rounded-xl px-3 py-2 text-left text-sm ${selected ? "bg-primary text-primary-foreground" : "bg-muted"}`}
                >
                  <span className="block font-medium">v{version.version}{version.version === template?.currentVersion ? " · current" : ""}</span>
                  <span className="block">{version.note}</span>
                  <span className="block opacity-80">{author?.name.split(" ")[0]} · {formatEt(version.createdAt)}</span>
                </button>
              </li>
            );
          })}
        </ul>
      </aside>
    </div>
  );
}

function Field({ label, id, children }: { label: string; id: string; children: ReactNode }) {
  return (
    <div className="grid gap-1.5">
      <Label htmlFor={id}>{label}</Label>
      {children}
    </div>
  );
}

function swap<T>(rows: T[], index: number, direction: -1 | 1): T[] {
  const next = [...rows];
  const target = index + direction;
  if (target < 0 || target >= next.length) return rows;
  const hold = next[index];
  next[index] = next[target];
  next[target] = hold;
  return next;
}
