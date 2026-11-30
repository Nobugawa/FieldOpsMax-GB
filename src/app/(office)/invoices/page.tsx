import type { Metadata } from "next";
import { Suspense } from "react";
import { InvoiceList } from "@/components/invoices/invoice-desk";
import { LoadingOffice } from "@/components/states";

export const metadata: Metadata = { title: "Invoices" };

export default function InvoicesPage() {
  return (
    <Suspense fallback={<LoadingOffice />}>
      <InvoiceList />
    </Suspense>
  );
}
