import type { Metadata } from "next";
import { PropertyDetail } from "@/components/customers/customer-book";
import { SEEDED_PROPERTY_IDS } from "@/lib/data/seed";

export const metadata: Metadata = { title: "Property" };

export function generateStaticParams() {
  return SEEDED_PROPERTY_IDS.map((id) => ({ id }));
}

export default async function PropertyPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <PropertyDetail id={id} />;
}
