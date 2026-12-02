import { Suspense } from "react";
import type { Metadata } from "next";
import { RecordScreen } from "@/components/customers/record-screen";

export const metadata: Metadata = { title: "Customer" };

export default function CustomerRecordPage() {
  return (
    <Suspense fallback={<p className="text-sm">Opening the customer…</p>}>
      <RecordScreen />
    </Suspense>
  );
}
