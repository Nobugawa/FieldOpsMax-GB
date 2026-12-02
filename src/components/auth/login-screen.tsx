"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { rememberReturnTo, safeReturnPath } from "@/lib/demo-mode";
import { useSession } from "@/lib/supabase/auth";

export function LoginScreen() {
  const { email: signedIn, sendEmail, verifyCode, signOut, enterDemo } = useSession();
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [sent, setSent] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [returnTo, setReturnTo] = useState("/canvass/");

  useEffect(() => {
    const next = safeReturnPath(new URLSearchParams(window.location.search).get("returnTo"));
    if (next) setReturnTo(next);
  }, []);

  function exploreDemo() {
    enterDemo();
    router.replace(returnTo);
  }

  return (
    <main className="mx-auto flex min-h-screen max-w-[440px] flex-col justify-center px-4 py-10">
      <p className="text-xs font-semibold tracking-[0.16em] text-muted-foreground uppercase">Field Ops Max</p>
      <h1 className="mt-2 text-3xl font-semibold">Sign in</h1>
      <p className="mt-2 text-sm text-muted-foreground">
        Use the email on the Great Precision staff list. We send a sign-in link and a 6-digit code. Jobs, invoices, and the schedule stay on the sample book.
      </p>
      {returnTo !== "/canvass/" ? (
        <p className="mt-3 text-sm">After sign-in you’ll return to {returnTo.replace(/^\//, "").replace(/\/$/, "") || "home"}.</p>
      ) : null}
      {signedIn ? (
        <div className="mt-6 rounded-2xl border border-border bg-card p-4">
          <p className="text-sm">Signed in as {signedIn}.</p>
          <div className="mt-3 flex gap-2">
            <Button className="h-11" onClick={() => router.replace(returnTo)}>Continue</Button>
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
            rememberReturnTo(returnTo);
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
              rememberReturnTo(returnTo);
              verifyCode(email, code)
                .catch((reason) => setError(reason instanceof Error ? reason.message : "That code was not accepted"))
                .finally(() => setBusy(false));
            }}
          >
            Sign in with code
          </Button>
          <button type="button" className="text-left text-sm underline" onClick={exploreDemo}>
            Explore demo data
          </button>
        </form>
      )}
      {error ? <p role="alert" className="mt-3 text-sm text-destructive">{error}</p> : null}
    </main>
  );
}
