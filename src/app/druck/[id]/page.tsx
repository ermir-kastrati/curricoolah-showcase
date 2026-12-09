"use client";

import { Suspense, useEffect, useState } from "react";
import { useParams, useSearchParams } from "next/navigation";
import { supabase } from "@/lib/supabase/client";
import type { Application, CvTemplate, Doc, Job, Profile } from "@/lib/types";
import { downloadFile } from "@/lib/documents";
import { parseDoc, PrintView } from "@/components/PrintView";

function Druck() {
  const { id } = useParams<{ id: string }>();
  const doc = parseDoc(useSearchParams().get("doc"));
  const withScans = doc === "mappe" || doc === "anlagen";
  const [data, setData] = useState<{ app: Application; job: Job; profile: Profile; docs: Doc[] } | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    (async () => {
      const db = supabase();
      const { data: app } = await db.from("applications").select("*").eq("id", id).maybeSingle<Application>();
      if (!app) return setError("Bewerbung nicht gefunden");
      const [{ data: job }, { data: profile }, { data: docs }] = await Promise.all([
        db.from("jobs").select("*").eq("id", app.job_id).maybeSingle<Job>(),
        db.from("profiles").select("*").maybeSingle<Profile>(),
        withScans ? db.from("documents").select("*") : Promise.resolve({ data: [] as Doc[] }),
      ]);
      if (!job || !profile) return setError("Daten unvollständig");
      setData({ app, job, profile, docs: (docs ?? []) as Doc[] });
    })();
  }, [id, withScans]);

  if (error) return <p style={{ padding: 24 }}>{error}</p>;
  if (!data) return <p style={{ padding: 24 }}>Lädt …</p>;
  const setTemplate = (cv_template: CvTemplate) => {
    setData((d) => (d ? { ...d, app: { ...d.app, cv_template } } : d));
    supabase().from("applications").update({ cv_template }).eq("id", id).then(({ error }) => error && setError(`Nicht gespeichert: ${error.message}`));
  };
  return <PrintView doc={doc} data={data} load={downloadFile} onTemplate={setTemplate} />;
}

export default function DruckPage() {
  return (
    <Suspense>
      <Druck />
    </Suspense>
  );
}
