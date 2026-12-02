"use client";

import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import type { Session, SupabaseClient } from "@supabase/supabase-js";
import { absoluteAppUrl } from "@/lib/public-url";
import { logDiagnostic } from "@/lib/diagnostics";
import { getSupabase } from "@/lib/supabase/client";

type AuthValue = {
  client: SupabaseClient;
  ready: boolean;
  session: Session | null;
  email: string;
  sendEmail: (email: string) => Promise<void>;
  verifyCode: (email: string, token: string) => Promise<void>;
  signOut: () => Promise<void>;
};

const AuthContext = createContext<AuthValue | null>(null);

export function SupabaseAuthProvider({ children }: { children: ReactNode }) {
  const client = useMemo(() => getSupabase(), []);
  const [ready, setReady] = useState(false);
  const [session, setSession] = useState<Session | null>(null);

  useEffect(() => {
    let active = true;
    client.auth.getSession().then(({ data, error }) => {
      if (!active) return;
      if (error) logDiagnostic("Session read failed", error.message);
      setSession(data.session);
      setReady(true);
    });
    const { data } = client.auth.onAuthStateChange((_event, next) => {
      setSession(next);
      setReady(true);
    });
    return () => {
      active = false;
      data.subscription.unsubscribe();
    };
  }, [client]);

  const value = useMemo<AuthValue>(
    () => ({
      client,
      ready,
      session,
      email: session?.user.email ?? "",
      sendEmail: async (email) => {
        const { error } = await client.auth.signInWithOtp({
          email: email.trim(),
          options: {
            shouldCreateUser: true,
            emailRedirectTo: absoluteAppUrl("/canvass"),
          },
        });
        if (error) throw new Error(error.message);
      },
      verifyCode: async (email, token) => {
        const { error } = await client.auth.verifyOtp({
          email: email.trim(),
          token: token.trim(),
          type: "email",
        });
        if (error) throw new Error(error.message);
      },
      signOut: async () => {
        const { error } = await client.auth.signOut();
        if (error) {
          logDiagnostic("Sign out failed", error.message);
          throw new Error(error.message);
        }
      },
    }),
    [client, ready, session],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useSession(): AuthValue {
  const value = useContext(AuthContext);
  if (!value) throw new Error("useSession must be used inside SupabaseAuthProvider");
  return value;
}
