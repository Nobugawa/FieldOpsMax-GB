"use client";

import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useFieldOps } from "@/lib/data/store";
import { useTerms } from "@/lib/terminology-context";
import { byId } from "@/lib/data/selectors";
import { formatEt } from "@/lib/format";
import type { JobChecklistItem } from "@/lib/data/types";

export function JobChecklistPanel({
  jobId,
  actorId,
}: {
  jobId: string;
  /** Person stamped on the change log. The tech phone passes the technician on the stop. */
  actorId: string;
}) {
  const { db, actions } = useFieldOps();
  const { t } = useTerms();
  const [draft, setDraft] = useState("");
  const [editing, setEditing] = useState<string | null>(null);
  const [reword, setReword] = useState("");
  if (!db) return null;
  const list = db.jobChecklists.find((item) => item.jobId === jobId);
  if (!list) {
    return (
      <section className="mt-6 rounded-2xl border border-dashed border-border px-4 py-5">
        <h2 className="text-lg font-semibold">{t("checklist")}</h2>
        <p className="mt-1 text-sm text-muted-foreground">This {t("job", "singular", "lower")} has no {t("checklist", "singular", "lower")} copy yet.</p>
      </section>
    );
  }
  const items = db.jobChecklistItems
    .filter((item) => item.checklistId === list.id)
    .sort((a, b) => a.sort - b.sort);
  const logs = db.checklistLogs
    .filter((entry) => entry.checklistId === list.id)
    .sort((a, b) => b.at.localeCompare(a.at));
  const actor = byId(db.staff, actorId);

  async function commitReword(item: JobChecklistItem) {
    try {
      await actions.rewordJobChecklistItem(item.id, reword, actorId);
      setEditing(null);
    } catch {
      /* surfaced */
    }
  }

  return (
    <section className="mt-6 rounded-2xl border border-border bg-card p-4">
      <h2 className="text-lg font-semibold">{t("checklist")}</h2>
      <p className="mt-1 text-sm text-muted-foreground">
        {list.name}
        {list.templateVersion ? ` · standard v${list.templateVersion}` : ""}. This is the {t("job", "singular", "lower")} copy. Rewording it does not change the office standard.
      </p>
      <p className="mt-1 text-sm text-muted-foreground">
        Logged as {actor?.name ?? "the office"}. {t("technician", "plural")} work this copy. Standard templates stay with the owner and the office.
      </p>
      <ul className="mt-3 space-y-2">
        {items.map((item, index) => (
          <li key={item.id} className="rounded-xl bg-muted/50 px-3 py-2">
            <div className="flex items-start gap-2">
              <input
                type="checkbox"
                className="mt-1 size-4"
                checked={item.done}
                aria-label={item.label}
                onChange={() => actions.toggleChecklist(item.id, actorId).catch(() => undefined)}
              />
              <div className="min-w-0 flex-1">
                {editing === item.id ? (
                  <form
                    className="flex gap-2"
                    onSubmit={(event) => {
                      event.preventDefault();
                      void commitReword(item);
                    }}
                  >
                    <Input value={reword} onChange={(event) => setReword(event.target.value)} className="h-10" aria-label="Item wording" />
                    <Button type="submit" className="h-10">Save</Button>
                  </form>
                ) : (
                  <p className="text-sm">
                    {item.label}
                    {item.required ? <span className="ml-2 text-xs text-muted-foreground">Required</span> : null}
                    {item.needsPhoto ? <span className="ml-2 text-xs text-muted-foreground">Needs photo</span> : null}
                  </p>
                )}
              </div>
            </div>
            <div className="mt-2 flex flex-wrap gap-2 pl-6">
              <Button
                variant="outline"
                className="h-8"
                onClick={() => {
                  setEditing(item.id);
                  setReword(item.label);
                }}
              >
                Reword
              </Button>
              <Button variant="outline" className="h-8" disabled={index === 0} onClick={() => actions.moveJobChecklistItem(item.id, -1, actorId)}>
                Up
              </Button>
              <Button
                variant="outline"
                className="h-8"
                disabled={index === items.length - 1}
                onClick={() => actions.moveJobChecklistItem(item.id, 1, actorId)}
              >
                Down
              </Button>
              <Button variant="outline" className="h-8" onClick={() => actions.trashChecklistItem(item.id, actorId).then(() => toast.success("Moved to trash"))}>
                Remove
              </Button>
            </div>
          </li>
        ))}
      </ul>
      <form
        className="mt-3 flex gap-2"
        onSubmit={(event) => {
          event.preventDefault();
          actions
            .addJobChecklistItem(list.id, draft, actorId)
            .then(() => {
              setDraft("");
              toast.success("Item added on this job");
            })
            .catch(() => undefined);
        }}
      >
        <Input value={draft} onChange={(event) => setDraft(event.target.value)} placeholder="Add an item on this job" aria-label="New checklist item" className="h-11" />
        <Button type="submit" className="h-11">Add</Button>
      </form>
      <h3 className="mt-4 text-sm font-semibold">Change log</h3>
      {logs.length === 0 ? (
        <p className="mt-1 text-sm text-muted-foreground">No changes yet.</p>
      ) : (
        <ul className="mt-2 space-y-1 text-sm">
          {logs.map((entry) => {
            const person = byId(db.staff, entry.actorId);
            const who = person?.name.split(" ")[0] ?? "Someone";
            return (
              <li key={entry.id}>
                {who} {entry.detail}, {formatEt(entry.at)}
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
