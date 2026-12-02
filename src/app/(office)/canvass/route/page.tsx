import type { Metadata } from "next";
import { RouteScreen } from "@/components/canvass/canvass-screens";

export const metadata: Metadata = { title: "Route" };

export default function RoutePage() {
  return <RouteScreen />;
}
