import type { Metadata } from "next";
import { TrashScreen } from "@/components/settings/settings-screens";

export const metadata: Metadata = { title: "Trash" };

export default function TrashPage() {
  return <TrashScreen />;
}
