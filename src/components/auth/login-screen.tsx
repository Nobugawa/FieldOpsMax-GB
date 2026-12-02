"use client";

import { useState } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useAuthPolicy } from "@/lib/auth-policy-context";
import { AUTH_ROLES, type AuthRole } from "@/lib/auth-policy";

type Method = "password" | "magic" | "emailCode" | "sms";

export function LoginScreen() {
  const { policy } = useAuthPolicy();
  const [method, setMethod] = useState<Method>("password");
  const [role, setRole] = useState<AuthRole>("owner");
  const [step, setStep] = useState<"methods" | "mfa" | "sent">("methods");
  const [code, setCode] = useState("");
  const [notice, setNotice] = useState("");
  const mfa = policy.mfa[role];

  const methods = [
    policy.emailPassword ? { id: "password" as const, label: "Email and password" } : null,
    policy.magicLink ? { id: "magic" as const, label: "Email me a link" } : null,
    policy.emailOtp ? { id: "emailCode" as const, label: "Email me a code" } : null,
    policy.phoneOtp ? { id: "sms" as const, label: "Text me a code" } : null,
  ].filter((item): item is { id: Method; label: string } => item != null);

  function continueSignIn() {
    if (mfa === "required" || (mfa === "optional" && method !== "magic")) {
      setStep("mfa");
      setNotice("");
      return;
    }
    if (method === "magic") {
      setStep("sent");
      setNotice("Mock only. No email was sent. In production this is a Supabase magic link.");
      return;
    }
    setStep("sent");
    setNotice("Mock sign-in. No account was checked.");
  }

  return (
    <main className="mx-auto flex min-h-screen max-w-[440px] flex-col justify-center px-4 py-10">
      <p className="text-xs font-semibold tracking-[0.16em] text-muted-foreground uppercase">Field Ops Max · mock</p>
      <h1 className="mt-2 text-3xl font-semibold">Sign in</h1>
      <p className="mt-2 text-sm text-muted-foreground">
        Great Precision. The buttons below are the methods this tenant has turned on.
      </p>
      <label className="mt-4 grid gap-1 text-sm">
        <span className="font-medium">Signing in as</span>
        <select
          value={role}
          onChange={(event) => setRole(event.target.value as AuthRole)}
          className="h-11 rounded-lg border border-input bg-background px-3"
        >
          {AUTH_ROLES.map((item) => (
            <option key={item.id} value={item.id}>
              {item.label} · authenticator {policy.mfa[item.id]}
            </option>
          ))}
        </select>
      </label>

      {step === "methods" ? (
        <form
          className="mt-4 grid gap-3"
          onSubmit={(event) => {
            event.preventDefault();
            continueSignIn();
          }}
        >
          <div className="flex flex-wrap gap-2" role="group" aria-label="Sign-in method">
            {methods.map((item) => (
              <button
                key={item.id}
                type="button"
                aria-pressed={method === item.id}
                onClick={() => setMethod(item.id)}
                className={`rounded-full px-3 py-1.5 text-sm ${method === item.id ? "bg-primary text-primary-foreground" : "bg-muted"}`}
              >
                {item.label}
              </button>
            ))}
          </div>
          {methods.length === 0 ? (
            <p className="text-sm">No sign-in methods are enabled. Turn one on under Settings.</p>
          ) : null}
          {method !== "sms" ? (
            <div className="grid gap-1">
              <Label htmlFor="login-email">Email</Label>
              <Input id="login-email" type="email" defaultValue="philos@greatprecision.example" className="h-11" />
            </div>
          ) : (
            <div className="grid gap-1">
              <Label htmlFor="login-phone">Mobile number</Label>
              <Input id="login-phone" defaultValue="(973) 555-0100" className="h-11" />
            </div>
          )}
          {method === "password" ? (
            <div className="grid gap-1">
              <Label htmlFor="login-password">Password</Label>
              <Input id="login-password" type="password" defaultValue="not-a-real-password" className="h-11" />
            </div>
          ) : null}
          {method === "emailCode" ? (
            <p className="text-sm text-muted-foreground">Continue pretends to email a 6-digit code. The next step is the authenticator app when this role requires it.</p>
          ) : null}
          {policy.google ? (
            <Button type="button" variant="outline" className="h-11" onClick={continueSignIn}>
              Continue with Google
            </Button>
          ) : null}
          <Button type="submit" className="h-11" disabled={methods.length === 0}>Continue</Button>
        </form>
      ) : null}

      {step === "mfa" ? (
        <form
          className="mt-4 grid gap-3"
          onSubmit={(event) => {
            event.preventDefault();
            setNotice(code.length === 6 ? "Mock authenticator accepted. No session was created." : "");
          }}
        >
          <h2 className="text-lg font-semibold">Authenticator code</h2>
          <p className="text-sm text-muted-foreground">
            {mfa === "required"
              ? `${AUTH_ROLES.find((item) => item.id === role)?.label} must enter a 6-digit authenticator code.`
              : "Optional for this role. Enter a 6-digit code or skip."}
          </p>
          <Label htmlFor="mfa-code">6-digit code</Label>
          <Input
            id="mfa-code"
            inputMode="numeric"
            autoComplete="one-time-code"
            maxLength={6}
            value={code}
            onChange={(event) => setCode(event.target.value.replace(/\D/g, "").slice(0, 6))}
            className="h-11 tracking-[0.4em]"
          />
          <Button type="submit" className="h-11" disabled={mfa === "required" && code.length !== 6}>
            Verify
          </Button>
          {mfa === "optional" ? (
            <Button type="button" variant="outline" className="h-11" onClick={() => setNotice("Skipped the optional authenticator step.")}>
              Skip for now
            </Button>
          ) : null}
          <Button type="button" variant="outline" className="h-11" onClick={() => setStep("methods")}>
            Back
          </Button>
        </form>
      ) : null}

      {notice ? <p className="mt-4 rounded-xl bg-muted px-3 py-2 text-sm" role="status">{notice}</p> : null}
      <Link href="/settings/security" className="mt-6 text-sm underline">Back to sign-in settings</Link>
    </main>
  );
}
