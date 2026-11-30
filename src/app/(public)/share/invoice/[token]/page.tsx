import type { Metadata } from "next";
import { CustomerInvoice } from "@/components/documents/customer-copy";
import { seed } from "@/lib/data/seed";

export const metadata: Metadata = { title: "Invoice" };

export function generateStaticParams() {
  return seed.invoices.map((invoice) => ({ token: invoice.shareToken }));
}

export default async function ShareInvoicePage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  return <CustomerInvoice token={token} />;
}
