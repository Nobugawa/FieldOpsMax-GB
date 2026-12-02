import type { Metadata } from "next";
import { TerminologyScreen } from "@/components/settings/terminology-screen";

export const metadata: Metadata = { title: "Words and labels" };

export default function TerminologyPage() {
  return <TerminologyScreen />;
}
