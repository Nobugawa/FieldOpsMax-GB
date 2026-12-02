import type { Metadata } from "next";
import { SecurityScreen } from "@/components/settings/security-screen";

export const metadata: Metadata = { title: "Sign-in and security" };

export default function SecurityPage() {
  return <SecurityScreen />;
}
