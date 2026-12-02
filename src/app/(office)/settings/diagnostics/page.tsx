import type { Metadata } from "next";
import { DiagnosticsScreen } from "@/components/settings/diagnostics-screen";

export const metadata: Metadata = { title: "Diagnostics" };

export default function DiagnosticsPage() {
  return <DiagnosticsScreen />;
}
