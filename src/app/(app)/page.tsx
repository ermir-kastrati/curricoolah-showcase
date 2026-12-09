"use client";

import Link from "next/link";
import { Briefcase, Send } from "lucide-react";
import { useTable } from "@/lib/useTable";
import { Card, ErrorNote, PageHeader, SectionTitle, Skeleton } from "@/components/ui";
import { APPLICATION_STATUS, JOB_STATUS, type Application, type Job, type Task } from "@/lib/types";
import { TaskList } from "@/components/TaskList";

function Stat({ value, label, href }: { value: number; label: string; href: string }) {
  return (
    <Link href={href} className="rounded-control px-1 py-1 transition hover:bg-surface-2">
      <div className="text-display font-semibold tabular-nums">{value}</div>
      <div className="text-meta text-muted">{label}</div>
    </Link>
  );
}

export default function HeutePage() {
  const jobs = useTable<Job>("jobs");
  const apps = useTable<Application>("applications");
  const tasks = useTable<Task>("tasks", { order: [{ column: "sort_order", ascending: true }] });
  const loading = jobs.loading || apps.loading;

  const jobCount = (s: string) => jobs.rows.filter((j) => j.status === s).length;
  const appCount = (s: string) => apps.rows.filter((a) => a.status === s).length;
  const sent = apps.rows.filter((a) => a.sent_at).length;
  const answered = apps.rows.filter((a) => ["antwort", "interview", "angebot", "absage"].includes(a.status)).length;

  return (
    <>
      <PageHeader title="Heute" sub="Was in deiner Jobsuche gerade ansteht." />
      <div className="mb-4 grid gap-4 md:grid-cols-2">
        <TaskList table={tasks} kind="todo" title="To-dos" />
        <TaskList table={tasks} kind="merken" title="Merken" />
      </div>
      <ErrorNote error={jobs.error ?? apps.error} />
      {loading ? (
        <Skeleton rows={4} />
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          <Card>
            <SectionTitle icon={Briefcase} count={jobs.rows.length}>
              Jobs
            </SectionTitle>
            <div className="grid grid-cols-4 gap-2">
              {JOB_STATUS.map((s) => (
                <Stat key={s.value} value={jobCount(s.value)} label={s.label} href={`/jobs?status=${s.value}`} />
              ))}
            </div>
          </Card>
          <Card>
            <SectionTitle icon={Send} count={apps.rows.length}>
              Bewerbungen
            </SectionTitle>
            <div className="grid grid-cols-4 gap-2">
              {APPLICATION_STATUS.filter((s) => ["entwurf", "gesendet", "interview", "absage"].includes(s.value)).map((s) => (
                <Stat key={s.value} value={appCount(s.value)} label={s.label} href="/bewerbungen" />
              ))}
            </div>
            <p className="mt-3 text-meta text-muted">
              Antwortquote: {sent ? `${Math.round((answered / sent) * 100)} %` : "noch keine Bewerbung gesendet"}
            </p>
          </Card>
        </div>
      )}
    </>
  );
}
