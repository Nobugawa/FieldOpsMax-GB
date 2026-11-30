import { OfficeFrame } from "@/components/shell/office-frame";

export default function OfficeLayout({ children }: { children: React.ReactNode }) {
  return <OfficeFrame>{children}</OfficeFrame>;
}
