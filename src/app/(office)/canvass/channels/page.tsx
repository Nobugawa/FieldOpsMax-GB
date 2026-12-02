import type { Metadata } from "next";
import { ChannelScreen } from "@/components/canvass/canvass-screens";

export const metadata: Metadata = { title: "Channels" };

export default function ChannelsPage() {
  return <ChannelScreen />;
}
