import type { Metadata } from "next";
import { ChecklistLibrary } from "@/components/checklists/checklist-library";

export const metadata: Metadata = { title: "Checklists" };

export default function ChecklistsPage() {
  return <ChecklistLibrary />;
}
