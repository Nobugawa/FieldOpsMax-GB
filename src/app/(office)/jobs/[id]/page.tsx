import type { Metadata } from "next";
import { JobDetail } from "@/components/jobs/job-book";
import { SEEDED_JOB_IDS } from "@/lib/data/seed";

export const metadata: Metadata = { title: "Job" };

export function generateStaticParams() {
  return SEEDED_JOB_IDS.map((id) => ({ id }));
}

export default async function JobPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <JobDetail id={id} />;
}
