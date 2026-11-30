import type { Metadata } from "next";
import { EstimateBuilder } from "@/components/estimates/estimate-builder";
import { SEEDED_ESTIMATE_IDS } from "@/lib/data/seed";

export const metadata: Metadata = { title: "Estimate" };

export function generateStaticParams() {
  return SEEDED_ESTIMATE_IDS.map((id) => ({ id }));
}

export default async function EstimatePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <EstimateBuilder id={id} />;
}
