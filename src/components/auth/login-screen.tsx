"use client";

import { useState } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useSession } from "@/lib/supabase/auth";

export function LoginScreen() {
  const { email: signedIn, sendEmail, verifyCode, signOut } = useSession();
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [sent, setSent] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  return (
    <main className="mx-auto flex min-h-screen max-w-[440px] flex-col justify-center px-4 py-10">
      <p className="text-xs font-semibold tracking-[0.16em] text-muted-foreground uppercase">Field Ops Max</p>
      <h1 className="mt-2 text-3xl font-semibold">Sign in</h1>
      <p className="mt-2 text-sm text-muted-foreground">
        Use the email on the Great Precision staff list. We send a sign-in link and a 6-digit code. Jobs, invoices, and the schedule stay on the sample book.
      </p>
      {signedIn ? (
        <div className="mt-6 rounded-2xl border border-border bg-card p-4">
          <p className="text-sm">Signed in as {signedIn}.</p>
          <div className="mt-3 flex gap-2">
            <Link href="/canvass" className="inline-flex h-11 items-center rounded-lg bg-primary px-4 text-sm text-primary-foreground">Open canvass</Link>
            <Button variant="outline" className="h-11" onClick={() => signOut().catch((reason) => setError(reason instanceof Error ? reason.message : "Could not sign out"))}>Sign out</Button>
          </div>
        </div>
      ) : (
        <form
          className="mt-6 grid gap-3"
          onSubmit={(event) => {
            event.preventDefault();
            setBusy(true);
            setError("");
            sendEmail(email)
              .then(() => setSent(true))
              .catch((reason) => setError(reason instanceof Error ? reason.message : "Could not send the email"))
              .finally(() => setBusy(false));
          }}
        >
          <Label htmlFor="email">Email</Label>
          <Input id="email" type="email" autoComplete="email" inputMode="email" required value={email} onChange={(event) => setEmail(event.target.value)} className="h-11" />
          <Button type="submit" className="h-11" disabled={busy}>{busy ? "Sending…" : "Email me a link"}</Button>
          <Button type="button" className="h-11" variant="outline" disabled>
            Continue with Google · coming soon
          </Button>
          {sent ? <p className="text-sm" role="status">Check that inbox. The link opens this site, or type the 6-digit code below.</p> : null}
          <Label htmlFor="code">6-digit code</Label>
          <Input id="code" inputMode="numeric" autoComplete="one-time-code" value={code} onChange={(event) => setCode(event.target.value)} className="h-11" />
          <Button
            type="button"
            className="h-11"
            variant="outline"
            disabled={code.trim().length < 6 || busy}
            onClick={() => {
              setBusy(true);
              setError("");
              verifyCode(email, code)
                .catch((reason) => setError(reason instanceof Error ? reason.message : "That code was not accepted"))
                .finally(() => setBusy(false));
            }}
          >
            Sign in with code
          </Button>
        </form>
      )}
      {error ? <p role="alert" className="mt-3 text-sm text-destructive">{error}</p> : null}
      <p className="mt-6 text-sm text-muted-foreground">
        <Link href="/canvass" className="underline">Continue with the demo list</Link>
      </p>
    </main>
  );
}
