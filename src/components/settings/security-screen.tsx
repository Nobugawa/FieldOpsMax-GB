"use client";

import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { PageHeader } from "@/components/shell/page-header";
import { useAuthPolicy } from "@/lib/auth-policy-context";
import { AUTH_ROLES, type MfaPolicy } from "@/lib/auth-policy";

const METHODS = [
  { key: "emailPassword" as const, title: "Email and password", detail: "The usual email and password sign-in." },
  { key: "magicLink" as const, title: "Magic link", detail: "Email a one-time sign-in link. No password." },
  { key: "emailOtp" as const, title: "Email one-time passcode", detail: "Email a 6-digit code." },
  { key: "google" as const, title: "Google sign-in", detail: "Continue with a Google account." },
];

export function SecurityScreen() {
  const { policy, setFlag, setMfa, reset } = useAuthPolicy();

  return (
    <div>
      <PageHeader
        eyebrow="Settings"
        title="Sign-in and security"
        description="Prototype only. These toggles are the tenant’s login policy. Nothing here sends a real email, text, or authenticator challenge."
      />
      <div className="grid max-w-[720px] gap-3">
        {METHODS.map((method) => (
          <div key={method.key} className="flex items-center justify-between gap-4 rounded-2xl border border-border bg-card px-4 py-3">
            <div>
              <p className="font-medium">{method.title}</p>
              <p className="mt-1 text-sm text-muted-foreground">{method.detail}</p>
            </div>
            <Switch
              checked={policy[method.key]}
              onCheckedChange={(checked) => setFlag(method.key, checked)}
              aria-label={method.title}
            />
          </div>
        ))}
        <div className="flex items-center justify-between gap-4 rounded-2xl border border-border bg-muted/50 px-4 py-3">
          <div>
            <p className="font-medium">Phone / SMS one-time code</p>
            <p className="mt-1 text-sm text-muted-foreground">
              Off — needs SMS provider approval. About 1¢ per text via Twilio. The switch stays off in this prototype.
            </p>
          </div>
          <Switch checked={false} disabled aria-label="Phone SMS one-time code" />
        </div>
        <section className="rounded-2xl border border-border bg-card p-4">
          <h2 className="font-semibold">Authenticator app (TOTP)</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Per role: Required, Optional, or Off. Owner, admin, and office default to Required. Tech defaults to Optional.
          </p>
          <ul className="mt-3 space-y-3">
            {AUTH_ROLES.map((role) => (
              <li key={role.id} className="flex items-center justify-between gap-3">
                <Label htmlFor={`mfa-${role.id}`}>{role.label}</Label>
                <select
                  id={`mfa-${role.id}`}
                  value={policy.mfa[role.id]}
                  onChange={(event) => setMfa(role.id, event.target.value as MfaPolicy)}
                  className="h-10 rounded-lg border border-input bg-background px-2"
                >
                  <option value="required">Required</option>
                  <option value="optional">Optional</option>
                  <option value="off">Off</option>
                </select>
              </li>
            ))}
          </ul>
        </section>
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" className="h-11" onClick={reset}>Reset sign-in defaults</Button>
          <Link href="/login" className="inline-flex h-11 items-center rounded-lg bg-primary px-4 text-sm font-medium text-primary-foreground">
            Open mock login
          </Link>
        </div>
      </div>
    </div>
  );
}
