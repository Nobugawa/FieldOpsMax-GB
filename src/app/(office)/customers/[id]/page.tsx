import type { Metadata } from "next";
import { CustomerDetail } from "@/components/customers/customer-book";
import { SEEDED_CUSTOMER_IDS } from "@/lib/data/seed";

export const metadata: Metadata = { title: "Customer" };

export function generateStaticParams() {
  return SEEDED_CUSTOMER_IDS.map((id) => ({ id }));
}

export default async function CustomerPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <CustomerDetail id={id} />;
}
