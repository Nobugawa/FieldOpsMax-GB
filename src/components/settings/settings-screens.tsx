"use client";

import { useState } from "react";
import Link from "next/link";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { PageHeader } from "@/components/shell/page-header";
import { TypeToConfirm } from "@/components/delete/type-to-confirm";
import { useFieldOps } from "@/lib/data/store";
import { useTerms } from "@/lib/terminology-context";
import { useSession } from "@/lib/supabase/auth";
import { byId } from "@/lib/data/selectors";
import { formatEt } from "@/lib/format";
import { formatMoney } from "@/lib/money";

const EMPTY_CODE = "EMPTY";

export function SettingsHome() {
  const { db, actions, sessionStaffId, setSessionStaffId } = useFieldOps();
  const { t } = useTerms();
  const { email, signOut } = useSession();
  const [dollars, setDollars] = useState("");
  if (!db) return null;
  const person = byId(db.staff, sessionStaffId);
  const threshold = db.settings.largeDeleteThresholdCents;
  return (
    <div>
      <PageHeader
        eyebrow="Office"
        title="Settings"
        description="Trash, checklist standards, and the size that makes a delete ask you to type a name."
      />
      <div className="grid max-w-[720px] gap-3">
        <Link href="/settings/branding" className="rounded-2xl border border-border bg-card px-4 py-3">
          <span className="font-medium">Branding</span>
          <span className="mt-1 block text-sm text-muted-foreground">Logo for GPPS and GPFM. Shown in the header when you are signed in.</span>
        </Link>
        <Link href="/settings/security" className="rounded-2xl border border-border bg-card px-4 py-3">
          <span className="font-medium">Sign-in and security</span>
          <span className="mt-1 block text-sm text-muted-foreground">Email, magic link, one-time codes, Google, and authenticator rules. Mock only.</span>
        </Link>
        <Link href="/settings/terminology" className="rounded-2xl border border-border bg-card px-4 py-3">
          <span className="font-medium">Words and labels</span>
          <span className="mt-1 block text-sm text-muted-foreground">Rename jobs, invoices, customers, and the number prefixes. One set for the tenant.</span>
        </Link>
        <Link href="/settings/import" className="rounded-2xl border border-border bg-card px-4 py-3">
          <span className="font-medium">Import to this device only (offline demo)</span>
          <span className="mt-1 block text-sm text-muted-foreground">Canvass workbook (.xlsx). Parsed in the browser. It does not replace the signed-in list.</span>
        </Link>
        <Link href="/settings/diagnostics" className="rounded-2xl border border-border bg-card px-4 py-3">
          <span className="font-medium">Diagnostics</span>
          <span className="mt-1 block text-sm text-muted-foreground">Canvass sync, membership, and column mismatches.</span>
        </Link>
        <section className="rounded-2xl border border-border bg-card p-4">
          <h2 className="font-semibold">Account</h2>
          <p className="mt-1 text-sm text-muted-foreground">{email ? `Signed in as ${email}.` : "Signed out. Canvass is showing the demo list."}</p>
          <div className="mt-3 flex gap-2">
            {email ? <Button className="h-11" variant="outline" onClick={() => signOut().then(() => toast.success("Signed out")).catch(() => undefined)}>Sign out</Button> : <Link href="/login" className="inline-flex h-11 items-center rounded-lg bg-primary px-4 text-sm text-primary-foreground">Sign in</Link>}
          </div>
        </section>
        <Link href="/settings/checklists" className="rounded-2xl border border-border bg-card px-4 py-3">
          <span className="font-medium">{t("checklist", "plural")}</span>
          <span className="mt-1 block text-sm text-muted-foreground">Standards, versions, and the {t("job", "singular", "lower")} copies people actually use.</span>
        </Link>
        <Link href="/settings/trash" className="rounded-2xl border border-border bg-card px-4 py-3">
          <span className="font-medium">Trash</span>
          <span className="mt-1 block text-sm text-muted-foreground">{db.trash.length} item{db.trash.length === 1 ? "" : "s"} waiting to restore.</span>
        </Link>
        <section className="rounded-2xl border border-border bg-card p-4">
          <h2 className="font-semibold">Large-delete threshold</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            A delete at or above {formatMoney(threshold)} asks for the item name before it moves to trash. Smaller deletes go straight to trash. Empty trash always asks for a code.
          </p>
          <form
            className="mt-3 flex gap-2"
            onSubmit={(event) => {
              event.preventDefault();
              const cents = Math.round(Number(dollars) * 100);
              actions.setLargeDeleteThreshold(cents).then(() => toast.success("Threshold saved")).catch(() => undefined);
            }}
          >
            <Label htmlFor="threshold" className="sr-only">Threshold in dollars</Label>
            <Input id="threshold" inputMode="decimal" value={dollars} placeholder={(threshold / 100).toFixed(2)} onChange={(event) => setDollars(event.target.value)} className="h-11" />
            <Button type="submit" className="h-11">Save</Button>
          </form>
        </section>
        <section className="rounded-2xl border border-border bg-card p-4">
          <h2 className="font-semibold">Working as</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            {person?.name} · {person?.role}. {t("technician", "plural")} can work a {t("job", "singular", "lower")} {t("checklist", "singular", "lower")}. They cannot edit the standard library.
          </p>
          <Label htmlFor="session-staff" className="mt-3">Person</Label>
          <select
            id="session-staff"
            value={sessionStaffId}
            onChange={(event) => setSessionStaffId(event.target.value)}
            className="mt-1 h-11 w-full rounded-lg border border-input bg-background px-3"
          >
            {db.staff.map((member) => (
              <option key={member.id} value={member.id}>{member.name} · {member.role}</option>
            ))}
          </select>
        </section>
      </div>
    </div>
  );
}

export function TrashScreen() {
  const { db, actions } = useFieldOps();
  const { t } = useTerms();
  const [confirm, setConfirm] = useState(false);
  if (!db) return null;
  return (
    <div>
      <PageHeader
        eyebrow="Settings"
        title="Trash"
        description={`Deleted lines, ${t("checklist", "singular", "lower")} items, and ${t("job", "plural", "lower")} stay here until you restore them or empty the bin.`}
      />
      {db.trash.length === 0 ? (
        <p className="rounded-2xl border border-dashed px-4 py-6 text-sm text-muted-foreground">Trash is empty.</p>
      ) : (
        <ul className="max-w-[720px] space-y-2">
          {db.trash.map((entry, index) => {
            const person = byId(db.staff, entry.deletedById);
            return (
              <li key={entry.id} className={`flex items-center justify-between gap-3 rounded-2xl px-4 py-3 ${index % 2 ? "bg-muted/70" : "bg-card"} border border-border`}>
                <span>
                  <span className="font-medium">{entry.label}</span>
                  <span className="mt-1 block text-sm text-muted-foreground">
                    {entry.kind.replaceAll("_", " ")} · {formatMoney(entry.sizeCents)} · {person?.name.split(" ")[0]} · {formatEt(entry.deletedAt)}
                  </span>
                </span>
                <Button className="h-10" variant="outline" onClick={() => actions.restoreTrash(entry.id).then(() => toast.success("Restored"))}>
                  Restore
                </Button>
              </li>
            );
          })}
        </ul>
      )}
      <Button className="mt-4 h-11" variant="outline" disabled={db.trash.length === 0} onClick={() => setConfirm(true)}>
        Empty trash
      </Button>
      <TypeToConfirm
        open={confirm}
        title="Empty trash"
        description="This permanently removes everything in the bin. Restored items are not affected."
        expected={EMPTY_CODE}
        confirmLabel="Empty trash"
        onOpenChange={setConfirm}
        onConfirm={async () => {
          await actions.emptyTrash();
          toast.success("Trash emptied");
        }}
      />
    </div>
  );
}
