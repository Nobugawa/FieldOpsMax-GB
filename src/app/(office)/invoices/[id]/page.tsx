import type { Metadata } from "next";
import { InvoiceDesk } from "@/components/invoices/invoice-desk";
import { SEEDED_INVOICE_IDS } from "@/lib/data/seed";

export const metadata: Metadata = { title: "Invoice" };

export function generateStaticParams() {
  return SEEDED_INVOICE_IDS.map((id) => ({ id }));
}

export default async function InvoicePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <InvoiceDesk id={id} />;
}
