import type { Metadata } from "next";
import { PayDesk } from "@/components/pay/pay-desk";
import { seed } from "@/lib/data/seed";

export const metadata: Metadata = { title: "Pay" };

export function generateStaticParams() {
  return seed.invoices.map((invoice) => ({ token: invoice.payToken }));
}

export default async function PayPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  return <PayDesk token={token} />;
}
