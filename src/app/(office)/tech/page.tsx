import type { Metadata } from "next";
import { TechDay } from "@/components/tech/tech-day";

export const metadata: Metadata = { title: "Field" };

export default function TechPage() {
  return <TechDay />;
}
