"use client";

import { useSearchParams } from "next/navigation";
import { LiveCustomerDetail } from "@/components/customers/live-customers";

export function RecordScreen() {
  const id = useSearchParams().get("id") ?? "";
  if (!id) return <p className="text-sm">Pick a customer from the list.</p>;
  return <LiveCustomerDetail id={id} />;
}
