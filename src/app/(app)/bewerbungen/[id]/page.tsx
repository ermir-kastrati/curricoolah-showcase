"use client";

import { Suspense, useCallback, useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase/client";
import type { Application, Doc, Job } from "@/lib/types";
import { useTable } from "@/lib/useTable";
import { confirmDelete, deleteApplication, regenerateLetter } from "@/lib/applications";
import { ApplicationView } from "@/components/views/ApplicationView";
import { ErrorNote, Skeleton } from "@/components/ui";

function Bewerbung() {
  const { id } = useParams<{ id: string }>();
  const [app, setApp] = useState<Application | null>(null);
  const [job, setJob] = useState<Job | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const docs = useTable<Doc>("documents", { order: [{ column: "sort_order" }], live: false });
  const router = useRouter();

  useEffect(() => {
    (async () => {
      const db = supabase();
      const { data, error } = await db.from("applications").select("*").eq("id", id).maybeSingle<Application>();
      if (error || !data) {
        setError(error?.message ?? "Bewerbung nicht gefunden");
        setLoading(false);
        return;
      }
      const { data: j } = await db.from("jobs").select("*").eq("id", data.job_id).maybeSingle<Job>();
      setApp(data);
      setJob(j);
      setLoading(false);
    })();
  }, [id]);

  const save = useCallback(
    async (patch: Partial<Application>) => {
      setApp((a) => (a ? { ...a, ...patch } : a));
      const { error } = await supabase().from("applications").update(patch).eq("id", id);
      setError(error ? `Nicht gespeichert: ${error.message}` : null);
    },
    [id],
  );

  if (loading) return <Skeleton rows={8} />;
  if (!app || !job) return <ErrorNote error={error ?? "Nicht gefunden"} />;
  return (
    <>
      <ErrorNote error={error} />
      <ApplicationView
        app={app}
        job={job}
        docs={docs.rows}
        save={save}
        onRegenerate={async () => save({ cover_letter: await regenerateLetter(job, app.language) })}
        onDelete={async () => {
          if (!confirmDelete(app, [job.company, job.title].filter(Boolean).join(" – "))) return;
          try {
            await deleteApplication(app);
            router.push("/bewerbungen");
          } catch (e) {
            setError(e instanceof Error ? e.message : String(e));
          }
        }}
      />
    </>
  );
}

export default function BewerbungPage() {
  return (
    <Suspense>
      <Bewerbung />
    </Suspense>
  );
}
