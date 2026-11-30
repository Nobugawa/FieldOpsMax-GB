import type { Metadata } from "next";
import { Dashboard } from "@/components/dashboard/dashboard";

export const metadata: Metadata = { title: "Office book" };

export default function HomePage() {
  return <Dashboard />;
}
