"use client";

import { Suspense, useEffect, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Check } from "lucide-react";
import { supabase } from "@/lib/supabase/client";
import type { Job } from "@/lib/types";
import { AiError, markAccepted } from "@/lib/ai/client";
import { analyzeJob, fillEmpty, scoreTone, splitPageTitle, toJobPatch } from "@/lib/jobs/analyze";
import { Button, Card, ErrorNote, PageHeader, Spinner, cx } from "@/components/ui";

/** Wartet kurz auf den Seitentext vom Lesezeichen-Knopf (postMessage aus dem Tab mit der Anzeige). */
function textFromOpener(): Promise<string> {
  return new Promise((resolve) => {
    if (!window.opener) return resolve("");
    const done = (t: string) => {
      window.removeEventListener("message", onMsg);
      resolve(t);
    };
    const onMsg = (e: MessageEvent) => {
      if (e.data?.type === "curricoolah-job" && typeof e.data.text === "string") done(e.data.text);
    };
    window.addEventListener("message", onMsg);
    window.opener.postMessage("curricoolah-ready", "*");
    setTimeout(() => done(""), 3000);
  });
}

function Merken() {
  const params = useSearchParams();
  const router = useRouter();
  const url = (params.get("url") ?? "").trim();
  const pageTitle = params.get("title") ?? "";
  const [phase, setPhase] = useState<"busy" | "done" | "saved">("busy");
  const [step, setStep] = useState("Lese die Anzeige …");
  const [job, setJob] = useState<Job | null>(null);
  const [error, setError] = useState<string | null>(null);
  const started = useRef(false);

  useEffect(() => {
    if (started.current || !url) return;
    started.current = true;
    (async () => {
      const db = supabase();
      const text = await textFromOpener();
      const { data: existing } = await db.from("jobs").select("*").eq("url", url).maybeSingle<Job>();
      try {
        setStep("Claude liest und bewertet die Stelle …");
        const res = await analyzeJob({ url, text: text || undefined, jobId: existing?.id });
        const patch = toJobPatch(res.result, res, existing ?? undefined);
        markAccepted(res.runId);
        const { data, error } = existing
          ? await db.from("jobs").update(patch).eq("id", existing.id).select("*").single<Job>()
          : await db.from("jobs").insert({ ...patch, url, status: "gemerkt", source: "merken", saved_at: new Date().toISOString() }).select("*").single<Job>();
        if (error) throw new Error(error.message);
        setJob(data);
        setPhase("done");
      } catch (e) {
        // Nicht lesbar oder Bewertung fehlgeschlagen: trotzdem merken – mit Titel/Firma aus dem Seitentitel und dem mitgeschickten Text
        if (!(e instanceof AiError && e.data.needText)) setError(`Bewertung fehlgeschlagen (${e instanceof Error ? e.message : String(e)}) – die Stelle ist trotzdem gespeichert.`);
        const v: Partial<Job> = { ...splitPageTitle(pageTitle), description: text.slice(0, 40000) };
        let data: Job | null = existing ?? null;
        if (existing) {
          const patch = fillEmpty(existing, v);
          if (Object.keys(patch).length) ({ data } = await db.from("jobs").update(patch).eq("id", existing.id).select("*").single<Job>());
        } else {
          ({ data } = await db.from("jobs").insert({ ...v, url, status: "gemerkt", source: "merken", saved_at: new Date().toISOString() }).select("*").single<Job>());
        }
        setJob(data);
        setPhase("saved");
      }
    })();
  }, [url, pageTitle]);

  if (!url) return <ErrorNote error="Kein Link übergeben. Nutze den Merken-Knopf auf einer Anzeige." />;

  return (
    <Card>
      {phase === "busy" && (
        <div className="flex items-center gap-3 text-body text-muted">
          <Spinner /> {step}
        </div>
      )}
      <ErrorNote error={error} />
      {job && (
        <div className="flex flex-col gap-3">
          <div className="flex items-start gap-3">
            {job.match_score !== null ? (
              <span className={cx("rounded-full px-3 py-1 text-title font-semibold tabular-nums", scoreTone(job.match_score))}>{job.match_score}</span>
            ) : (
              <Check className="mt-1 text-posted" aria-hidden />
            )}
            <div className="min-w-0">
              <div className="text-body font-medium">{job.title || pageTitle || url}</div>
              <div className="text-meta text-muted">{[job.company, job.location].filter(Boolean).join(" · ")}</div>
            </div>
          </div>
          {phase === "done" && job.match?.summary && <p className="text-read">{job.match.summary}</p>}
          {phase === "saved" && <p className="text-body text-muted">Gemerkt mit Link, Titel und Text. Bewertet wird sie, sobald du in der Stelle auf „Bewerten“ drückst (fehlt der Text, füg ihn dort ein).</p>}
          <div className="flex gap-2">
            <Button variant="primary" onClick={() => router.push(`/jobs?job=${job.id}`)}>
              Stelle öffnen
            </Button>
            {window.opener && (
              <Button variant="ghost" onClick={() => window.close()}>
                Fenster schließen
              </Button>
            )}
          </div>
        </div>
      )}
    </Card>
  );
}

export default function MerkenPage() {
  return (
    <>
      <PageHeader title="Stelle merken" />
      <Suspense>
        <Merken />
      </Suspense>
    </>
  );
}
