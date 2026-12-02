"use client";

import { createContext, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import type { Session, SupabaseClient } from "@supabase/supabase-js";
import { absoluteAppUrl } from "@/lib/public-url";
import { isAuthCallback, readDemoFlag, rememberReturnTo, takeReturnTo, writeDemoFlag } from "@/lib/demo-mode";
import { logDiagnostic } from "@/lib/diagnostics";
import { getSupabase } from "@/lib/supabase/client";

type AuthValue = {
  client: SupabaseClient;
  ready: boolean;
  session: Session | null;
  email: string;
  demo: boolean;
  sendEmail: (email: string) => Promise<void>;
  verifyCode: (email: string, token: string) => Promise<void>;
  signOut: () => Promise<void>;
  enterDemo: () => void;
  exitDemo: () => void;
};

const AuthContext = createContext<AuthValue | null>(null);

export function SupabaseAuthProvider({ children }: { children: ReactNode }) {
  const client = useMemo(() => getSupabase(), []);
  const router = useRouter();
  const [ready, setReady] = useState(false);
  const [session, setSession] = useState<Session | null>(null);
  const [demo, setDemo] = useState(false);
  const routed = useRef(false);

  useEffect(() => {
    setDemo(readDemoFlag());
    let active = true;
    const timeout = window.setTimeout(() => {
      if (!active) return;
      setReady(true);
    }, isAuthCallback() ? 8000 : 4000);
    const { data } = client.auth.onAuthStateChange((event, next) => {
      if (!active) return;
      setSession(next);
      if (event === "INITIAL_SESSION" || event === "SIGNED_IN" || event === "SIGNED_OUT") {
        window.clearTimeout(timeout);
        setReady(true);
      }
    });
    return () => {
      active = false;
      window.clearTimeout(timeout);
      data.subscription.unsubscribe();
    };
  }, [client]);

  useEffect(() => {
    if (!ready) return;
    if (!session) {
      routed.current = false;
      return;
    }
    if (routed.current) return;
    const path = window.location.pathname;
    const onLogin = path.includes("/login");
    const callback = isAuthCallback();
    if (!onLogin && !callback) {
      routed.current = true;
      return;
    }
    const next = takeReturnTo();
    routed.current = true;
    if (next) router.replace(next);
    else if (onLogin) router.replace("/canvass/");
  }, [ready, router, session]);

  const value = useMemo<AuthValue>(
    () => ({
      client,
      ready,
      session,
      email: session?.user.email ?? "",
      demo,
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
        writeDemoFlag(false);
        setDemo(false);
        const { error } = await client.auth.signOut();
        if (error) {
          logDiagnostic("Sign out failed", error.message);
          throw new Error(error.message);
        }
        router.replace("/login/");
      },
      enterDemo: () => {
        writeDemoFlag(true);
        setDemo(true);
      },
      exitDemo: () => {
        writeDemoFlag(false);
        setDemo(false);
        router.replace("/login/");
      },
    }),
    [client, demo, ready, router, session],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useSession(): AuthValue {
  const value = useContext(AuthContext);
  if (!value) throw new Error("useSession must be used inside SupabaseAuthProvider");
  return value;
}

export function rememberLoginReturn(path: string): void {
  rememberReturnTo(path);
}
