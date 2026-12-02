"use client";

import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import {
  AUTH_POLICY_STORAGE_KEY,
  DEFAULT_AUTH_POLICY,
  mergeAuthPolicy,
  type AuthPolicy,
  type AuthRole,
  type MfaPolicy,
} from "@/lib/auth-policy";

type AuthPolicyValue = {
  policy: AuthPolicy;
  setFlag: (key: "emailPassword" | "magicLink" | "emailOtp" | "google", value: boolean) => void;
  setMfa: (role: AuthRole, value: MfaPolicy) => void;
  reset: () => void;
};

const AuthPolicyContext = createContext<AuthPolicyValue | null>(null);

export function AuthPolicyProvider({ children }: { children: ReactNode }) {
  const [policy, setPolicy] = useState<AuthPolicy>(DEFAULT_AUTH_POLICY);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(AUTH_POLICY_STORAGE_KEY);
      if (raw) setPolicy(mergeAuthPolicy(JSON.parse(raw)));
    } catch {
      /* keep defaults */
    }
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    localStorage.setItem(AUTH_POLICY_STORAGE_KEY, JSON.stringify(policy));
  }, [hydrated, policy]);

  const value = useMemo<AuthPolicyValue>(
    () => ({
      policy,
      setFlag: (key, enabled) => setPolicy((current) => ({ ...current, [key]: enabled })),
      setMfa: (role, mfa) => setPolicy((current) => ({ ...current, mfa: { ...current.mfa, [role]: mfa } })),
      reset: () => setPolicy(structuredClone(DEFAULT_AUTH_POLICY)),
    }),
    [policy],
  );

  return <AuthPolicyContext.Provider value={value}>{children}</AuthPolicyContext.Provider>;
}

export function useAuthPolicy(): AuthPolicyValue {
  const value = useContext(AuthPolicyContext);
  if (!value) throw new Error("useAuthPolicy must be used inside AuthPolicyProvider");
  return value;
}
