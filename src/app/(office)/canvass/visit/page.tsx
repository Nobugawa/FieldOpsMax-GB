import { Suspense } from "react";
import type { Metadata } from "next";
import { VisitScreen } from "@/components/canvass/canvass-screens";

export const metadata: Metadata = { title: "Visit" };

export default function VisitPage() {
  return (
    <Suspense fallback={<p className="text-sm">Opening the stop…</p>}>
      <VisitScreen />
    </Suspense>
  );
}
