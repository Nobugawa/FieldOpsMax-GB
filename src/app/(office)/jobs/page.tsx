import type { Metadata } from "next";
import { Suspense } from "react";
import { JobList } from "@/components/jobs/job-book";
import { LoadingOffice } from "@/components/states";

export const metadata: Metadata = { title: "Jobs" };

export default function JobsPage() {
  return (
    <Suspense fallback={<LoadingOffice />}>
      <JobList />
    </Suspense>
  );
}
