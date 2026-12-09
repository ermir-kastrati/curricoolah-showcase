"use client";

import { Suspense } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useTable } from "@/lib/useTable";
import { JobsView } from "@/components/views/JobsView";
import type { Job, JobStatus } from "@/lib/types";

function Jobs() {
  const params = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const initial = (params.get("status") ?? "alle") as JobStatus | "alle";
  const table = useTable<Job>("jobs", { order: [{ column: "created_at", ascending: false }] });
  const onOpen = (id: string | null) => {
    const next = new URLSearchParams(params);
    if (id) next.set("job", id);
    else next.delete("job");
    router.replace(`${pathname}${next.size ? `?${next}` : ""}`, { scroll: false });
  };
  return <JobsView table={table} initialStatus={initial} openId={params.get("job")} onOpen={onOpen} />;
}

export default function JobsPage() {
  return (
    <Suspense>
      <Jobs />
    </Suspense>
  );
}
