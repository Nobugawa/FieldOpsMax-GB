import type { Metadata } from "next";
import { ScheduleBoard } from "@/components/schedule/schedule-board";

export const metadata: Metadata = { title: "Today" };

export default function SchedulePage() {
  return <ScheduleBoard />;
}
