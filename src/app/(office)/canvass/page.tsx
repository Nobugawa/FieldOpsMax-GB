import type { Metadata } from "next";
import { PipelineScreen } from "@/components/canvass/canvass-screens";

export const metadata: Metadata = { title: "Prospects" };

export default function CanvassPage() {
  return <PipelineScreen />;
}
