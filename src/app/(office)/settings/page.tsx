import type { Metadata } from "next";
import { SettingsHome } from "@/components/settings/settings-screens";

export const metadata: Metadata = { title: "Settings" };

export default function SettingsPage() {
  return <SettingsHome />;
}
