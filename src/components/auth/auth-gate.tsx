"use client";

import { useEffect, type ReactNode } from "react";
import { usePathname, useRouter } from "next/navigation";
import { isPublicPath, safeReturnPath } from "@/lib/demo-mode";
import { SUPABASE_CONFIGURED } from "@/lib/supabase/env";
import { useSession } from "@/lib/supabase/auth";

export function AuthGate({ children }: { children: ReactNode }) {
  const { ready, session, demo } = useSession();
  const pathname = usePathname() || "/";
  const router = useRouter();
  const publicRoute = isPublicPath(pathname);

  useEffect(() => {
    if (!SUPABASE_CONFIGURED || !ready || publicRoute || session || demo) return;
    const here = `${pathname}${window.location.search}`;
    const returnTo = safeReturnPath(here) ?? "/canvass";
    router.replace(`/login?returnTo=${encodeURIComponent(returnTo)}`);
  }, [demo, pathname, publicRoute, ready, router, session]);

  if (!SUPABASE_CONFIGURED || publicRoute) return children;
  if (!ready) return <Checking label="Checking sign-in…" />;
  if (!session && !demo) return <Checking label="Checking sign-in…" />;
  return children;
}

function Checking({ label }: { label: string }) {
  return (
    <main className="mx-auto flex min-h-screen max-w-md flex-col justify-center px-4" role="status" aria-live="polite">
      <p className="text-lg font-medium">{label}</p>
      <div className="mt-4 h-3 w-40 animate-pulse rounded-full bg-muted" />
    </main>
  );
}
