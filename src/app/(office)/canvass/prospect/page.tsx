import { Suspense } from "react";
import type { Metadata } from "next";
import { ProspectScreen } from "@/components/canvass/canvass-screens";

export const metadata: Metadata = { title: "Prospect" };

export default function ProspectPage() {
  return (
    <Suspense fallback={<p className="text-sm">Opening the prospect…</p>}>
      <ProspectScreen />
    </Suspense>
  );
}
