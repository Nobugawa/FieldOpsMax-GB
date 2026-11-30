import { cn } from "cn";
import { JOB_STATUS_LABEL, type JobStatus } from "@/lib/data/types";

const TONE: Record<JobStatus, string> = {
  lead: "bg-stone-100 text-stone-800 ring-stone-300",
  estimate: "bg-amber-50 text-amber-950 ring-amber-300",
  approved: "bg-emerald-50 text-emerald-950 ring-emerald-300",
  scheduled: "bg-sky-50 text-sky-950 ring-sky-300",
  en_route: "bg-indigo-50 text-indigo-950 ring-indigo-300",
  arrived: "bg-violet-50 text-violet-950 ring-violet-300",
  in_progress: "bg-blue-50 text-blue-950 ring-blue-300",
  complete: "bg-green-50 text-green-950 ring-green-400",
  cancelled: "bg-rose-50 text-rose-950 ring-rose-300",
};

export function StatusChip({ status, className }: { status: JobStatus; className?: string }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-xs font-medium ring-1 ring-inset",
        TONE[status],
        className,
      )}
    >
      <span aria-hidden className="size-1.5 rounded-full bg-current" />
      {JOB_STATUS_LABEL[status]}
    </span>
  );
}
