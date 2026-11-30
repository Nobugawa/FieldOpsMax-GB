import type { Metadata } from "next";
import { CustomerEstimate } from "@/components/documents/customer-copy";
import { seed } from "@/lib/data/seed";

export const metadata: Metadata = { title: "Estimate" };

export function generateStaticParams() {
  return seed.estimates.map((estimate) => ({ token: estimate.shareToken }));
}

export default async function ShareEstimatePage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  return <CustomerEstimate token={token} />;
}
