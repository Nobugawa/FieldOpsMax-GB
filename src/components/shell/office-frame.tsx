"use client";

import { AppShell } from "@/components/shell/app-shell";
import { LoadingOffice } from "@/components/states";
import { useFieldOps } from "@/lib/data/store";

export function OfficeFrame({ children }: { children: React.ReactNode }) {
  const { ready } = useFieldOps();
  if (!ready) return <LoadingOffice />;
  return <AppShell>{children}</AppShell>;
}
