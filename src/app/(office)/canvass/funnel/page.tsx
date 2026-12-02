import type { Metadata } from "next";
import { FunnelScreen } from "@/components/canvass/canvass-screens";

export const metadata: Metadata = { title: "Funnel" };

export default function FunnelPage() {
  return <FunnelScreen />;
}
