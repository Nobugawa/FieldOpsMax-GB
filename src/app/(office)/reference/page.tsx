import type { Metadata } from "next";
import { LibraryScreen } from "@/components/reference/library-screen";

export const metadata: Metadata = { title: "Reference / Tutorials" };

export default function ReferencePage() {
  return <LibraryScreen />;
}
