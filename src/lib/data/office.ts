import { lineAmountCents } from "@/lib/money";
import type {
  ChecklistTemplateItem,
  Database,
  EstimateLine,
  JobChecklistItem,
  StaffRole,
  TrashEntry,
} from "@/lib/data/types";

function clone(db: Database): Database {
  return structuredClone(db);
}

function nid(prefix: string): string {
  return `${prefix}_${Math.random().toString(36).slice(2, 10)}`;
}

function stamp(): string {
  return new Date().toISOString();
}

export function staffRole(db: Database, actorId: string): StaffRole | null {
  return db.staff.find((person) => person.id === actorId)?.role ?? null;
}

export function assertOffice(db: Database, actorId: string) {
  const role = staffRole(db, actorId);
  if (role !== "owner" && role !== "dispatcher") {
    throw new Error("Standard checklists are edited by the owner or the office.");
  }
}

function log(
  db: Database,
  checklistId: string,
  itemId: string | null,
  actorId: string,
  action: Database["checklistLogs"][number]["action"],
  detail: string,
) {
  db.checklistLogs.push({
    id: nid("clog"),
    checklistId,
    itemId,
    at: stamp(),
    actorId,
    action,
    detail,
  });
}

export function setLargeDeleteThreshold(db: Database, cents: number): Database {
  if (!Number.isFinite(cents) || cents < 0) throw new Error("Enter a threshold of zero or more.");
  const next = clone(db);
  next.settings.largeDeleteThresholdCents = Math.round(cents);
  return next;
}

export function trashEstimateLine(db: Database, lineId: string, actorId: string): Database {
  const next = clone(db);
  const line = next.estimateLines.find((item) => item.id === lineId);
  if (!line) throw new Error("That line is already gone.");
  const entry: TrashEntry = {
    id: nid("trash"),
    kind: "estimate_line",
    label: line.name,
    sizeCents: lineAmountCents(line.qty, line.unitPriceCents),
    deletedAt: stamp(),
    deletedById: actorId,
    snapshot: structuredClone(line),
  };
  next.estimateLines = next.estimateLines.filter((item) => item.id !== lineId);
  next.trash.unshift(entry);
  return next;
}

export function trashJob(db: Database, jobId: string, actorId: string): Database {
  const next = clone(db);
  const job = next.jobs.find((item) => item.id === jobId);
  if (!job || job.deletedAt) throw new Error("That job is already in the trash.");
  job.deletedAt = stamp();
  next.trash.unshift({
    id: nid("trash"),
    kind: "job",
    label: job.title,
    sizeCents: 0,
    deletedAt: job.deletedAt,
    deletedById: actorId,
    snapshot: { jobId: job.id },
  });
  return next;
}

export function trashChecklistItem(db: Database, itemId: string, actorId: string): Database {
  const next = clone(db);
  const item = next.jobChecklistItems.find((row) => row.id === itemId);
  if (!item) throw new Error("That checklist item is already gone.");
  next.jobChecklistItems = next.jobChecklistItems.filter((row) => row.id !== itemId);
  next.trash.unshift({
    id: nid("trash"),
    kind: "job_checklist_item",
    label: item.label,
    sizeCents: 0,
    deletedAt: stamp(),
    deletedById: actorId,
    snapshot: structuredClone(item),
  });
  log(next, item.checklistId, item.id, actorId, "removed", `removed "${item.label}"`);
  return next;
}

export function restoreTrash(db: Database, trashId: string): Database {
  const next = clone(db);
  const entry = next.trash.find((item) => item.id === trashId);
  if (!entry) throw new Error("That trash item is already gone.");
  if (entry.kind === "estimate_line") {
    const line = entry.snapshot as EstimateLine;
    if (!next.estimateOptions.some((option) => option.id === line.optionId)) {
      throw new Error("The estimate option is gone, so this line cannot come back.");
    }
    if (!next.estimateLines.some((item) => item.id === line.id)) next.estimateLines.push(structuredClone(line));
  } else if (entry.kind === "job_checklist_item") {
    const item = entry.snapshot as JobChecklistItem;
    if (!next.jobChecklists.some((list) => list.id === item.checklistId)) {
      throw new Error("The job checklist is gone, so this item cannot come back.");
    }
    if (!next.jobChecklistItems.some((row) => row.id === item.id)) {
      next.jobChecklistItems.push(structuredClone(item));
    }
    log(next, item.checklistId, item.id, entry.deletedById, "added", `restored "${item.label}"`);
  } else if (entry.kind === "job") {
    const jobId = (entry.snapshot as { jobId: string }).jobId;
    const job = next.jobs.find((item) => item.id === jobId);
    if (!job) throw new Error("That job record is gone.");
    job.deletedAt = null;
  }
  next.trash = next.trash.filter((item) => item.id !== trashId);
  return next;
}

export function emptyTrash(db: Database): Database {
  const next = clone(db);
  next.trash = [];
  return next;
}

export function toggleJobChecklistItem(db: Database, itemId: string, actorId: string): Database {
  const next = clone(db);
  const item = next.jobChecklistItems.find((row) => row.id === itemId);
  if (!item) throw new Error("Checklist item was not found.");
  item.done = !item.done;
  log(
    next,
    item.checklistId,
    item.id,
    actorId,
    item.done ? "checked" : "unchecked",
    `${item.done ? "checked" : "unchecked"} "${item.label}"`,
  );
  return next;
}

export function addJobChecklistItem(
  db: Database,
  checklistId: string,
  label: string,
  actorId: string,
): Database {
  const next = clone(db);
  const list = next.jobChecklists.find((item) => item.id === checklistId);
  if (!list) throw new Error("Checklist was not found.");
  const text = label.trim();
  if (!text) throw new Error("Write the checklist item first.");
  const sort = next.jobChecklistItems.filter((item) => item.checklistId === checklistId).length;
  const item: JobChecklistItem = {
    id: nid("jci"),
    checklistId,
    label: text,
    required: false,
    needsPhoto: false,
    sort,
    done: false,
  };
  next.jobChecklistItems.push(item);
  log(next, checklistId, item.id, actorId, "added", `added "${text}"`);
  return next;
}

export function rewordJobChecklistItem(
  db: Database,
  itemId: string,
  label: string,
  actorId: string,
): Database {
  const next = clone(db);
  const item = next.jobChecklistItems.find((row) => row.id === itemId);
  if (!item) throw new Error("Checklist item was not found.");
  const text = label.trim();
  if (!text) throw new Error("An item needs words.");
  if (text === item.label) return next;
  const previous = item.label;
  item.label = text;
  log(next, item.checklistId, item.id, actorId, "reworded", `reworded "${previous}" to "${text}"`);
  return next;
}

export function moveJobChecklistItem(
  db: Database,
  itemId: string,
  direction: -1 | 1,
  actorId: string,
): Database {
  const next = clone(db);
  const item = next.jobChecklistItems.find((row) => row.id === itemId);
  if (!item) throw new Error("Checklist item was not found.");
  const siblings = next.jobChecklistItems
    .filter((row) => row.checklistId === item.checklistId)
    .sort((a, b) => a.sort - b.sort);
  const index = siblings.findIndex((row) => row.id === itemId);
  const target = index + direction;
  if (target < 0 || target >= siblings.length) return next;
  const other = siblings[target];
  const sort = item.sort;
  item.sort = other.sort;
  other.sort = sort;
  log(next, item.checklistId, item.id, actorId, "reordered", `moved "${item.label}"`);
  return next;
}

export type TemplateItemInput = {
  label: string;
  required: boolean;
  needsPhoto: boolean;
};

export function saveChecklistTemplate(
  db: Database,
  input: {
    templateId: string | null;
    brandId: string;
    name: string;
    jobType: string;
    note: string;
    items: TemplateItemInput[];
    actorId: string;
  },
): Database {
  assertOffice(db, input.actorId);
  const name = input.name.trim();
  const jobType = input.jobType.trim();
  if (!name) throw new Error("Name the checklist.");
  if (!jobType) throw new Error("Name the job type.");
  const items = input.items
    .map((item) => ({ ...item, label: item.label.trim() }))
    .filter((item) => item.label);
  if (items.length === 0) throw new Error("Add at least one item.");
  const next = clone(db);
  let template = input.templateId
    ? next.checklistTemplates.find((item) => item.id === input.templateId)
    : undefined;
  if (input.templateId && !template) throw new Error("Template was not found.");
  if (!template) {
    template = {
      id: nid("tpl"),
      brandId: input.brandId,
      name,
      jobType,
      currentVersion: 0,
    };
    next.checklistTemplates.unshift(template);
  }
  template.name = name;
  template.jobType = jobType;
  template.brandId = input.brandId;
  const version = template.currentVersion + 1;
  template.currentVersion = version;
  const versionId = nid("tplv");
  next.checklistTemplateVersions.push({
    id: versionId,
    templateId: template.id,
    version,
    createdAt: stamp(),
    createdById: input.actorId,
    note: input.note.trim() || (version === 1 ? "First version." : "Edited the standard."),
  });
  items.forEach((item, sort) => {
    const row: ChecklistTemplateItem = {
      id: nid("tpli"),
      versionId,
      label: item.label,
      required: item.required,
      needsPhoto: item.needsPhoto,
      sort,
    };
    next.checklistTemplateItems.push(row);
  });
  return next;
}
