"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Check, CircleHelp, ExternalLink, Minus, RefreshCw, Send, Sparkles, Trash2, X } from "lucide-react";
import type { TableApi } from "@/lib/table";
import { JOB_STATUS, LINK_STATUS, type Job, type JobStatus, type MustHave } from "@/lib/types";
import { AiError, markAccepted } from "@/lib/ai/client";
import { analyzeJob, scoreTone, toJobPatch } from "@/lib/jobs/analyze";
import { createApplication } from "@/lib/applications";
import { supabase } from "@/lib/supabase/client";
import { PdfPick, type PickedPdf } from "@/components/PdfPick";
import { Button, Disclosure, EditableText, ErrorNote, Segmented, Select, Sheet, Spinner, cx } from "@/components/ui";

const MET: Record<MustHave["met"], { icon: typeof Check; cls: string; label: string }> = {
  ja: { icon: Check, cls: "text-posted", label: "erfüllt" },
  teilweise: { icon: Minus, cls: "text-accent", label: "teilweise" },
  nein: { icon: X, cls: "text-danger", label: "fehlt" },
  unklar: { icon: CircleHelp, cls: "text-faint", label: "unklar" },
};

const REMOTE: Record<string, string> = { remote: "Remote", hybrid: "Hybrid", vor_ort: "Vor Ort" };

export function JobSheet({ job, table, onClose }: { job: Job | null; table: TableApi<Job>; onClose: () => void }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [needText, setNeedText] = useState(false);
  const [paste, setPaste] = useState("");
  const [pdf, setPdf] = useState<PickedPdf | null>(null);
  const [showAd, setShowAd] = useState(false);
  const [appId, setAppId] = useState<string | null>(null);
  const [applying, setApplying] = useState(false);
  const [appLang, setAppLang] = useState<"de" | "en" | null>(null);
  const router = useRouter();
  const jobId = job?.id;

  // Gibt es zu dieser Stelle schon eine Bewerbung?
  useEffect(() => {
    if (!jobId) return;
    supabase()
      .from("applications")
      .select("id")
      .eq("job_id", jobId)
      .maybeSingle()
      .then(({ data }) => setAppId(data?.id ?? null));
  }, [jobId]);

  if (!job) return null;

  const apply = async () => {
    if (appId) return router.push(`/bewerbungen/${appId}`);
    setApplying(true);
    setError(null);
    try {
      const id = await createApplication(job, appLang ?? (job.language === "en" ? "en" : "de"));
      router.push(`/bewerbungen/${id}`);
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
      setApplying(false);
    }
  };
  const m = job.match;

  const score = async () => {
    setBusy(true);
    setError(null);
    try {
      // Gespeicherter Anzeigentext hat Vorrang (Seite kann inzwischen offline sein)
      const text = pdf ? "" : paste.trim() || job.description;
      const res = await analyzeJob({ url: text || pdf ? undefined : job.url, text: text || undefined, pdf: pdf?.data, jobId: job.id });
      await table.update(job.id, toJobPatch(res.result, res, job));
      markAccepted(res.runId);
      setNeedText(false);
      setPaste("");
      setPdf(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
      if (e instanceof AiError && e.data.needText) setNeedText(true);
    } finally {
      setBusy(false);
    }
  };

  const close = () => {
    setError(null);
    setNeedText(false);
    onClose();
  };

  return (
    <Sheet open onClose={close} wide title={<span className="line-clamp-2">{job.title || "Ohne Titel"}</span>}>
      <div className="flex flex-col gap-4">
        <div className="grid gap-1 sm:grid-cols-2">
          <EditableText multiline={false} value={job.title} onSave={(title) => table.update(job.id, { title: title.trim() })} placeholder="Jobtitel eintragen" className="text-body font-medium" />
          <EditableText multiline={false} value={job.company} onSave={(company) => table.update(job.id, { company: company.trim() })} placeholder="Firma eintragen" className="text-body" />
        </div>
        <div className="flex flex-wrap items-center gap-2 text-meta text-muted">
          <span>{[job.location, REMOTE[job.remote], job.industry, job.language.toUpperCase()].filter(Boolean).join(" · ")}</span>
          {job.url && (
            <a href={job.url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-accent hover:underline">
              Anzeige <ExternalLink size={12} aria-hidden />
            </a>
          )}
          <Select
            label="Link-Status"
            value={job.link_status}
            onChange={(v) => table.update(job.id, { link_status: v as Job["link_status"] })}
            options={Object.entries(LINK_STATUS).map(([value, label]) => ({ value, label }))}
          />
        </div>

        <div className="flex items-center gap-2">
          <Select label="Status" value={job.status} onChange={(v) => table.update(job.id, { status: v as JobStatus })} options={JOB_STATUS.map((s) => ({ value: s.value, label: s.label }))} />
          <div className="flex-1" />
          <Button variant={m ? "ghost" : "primary"} icon={busy ? undefined : m ? RefreshCw : Sparkles} onClick={score} disabled={busy || applying}>
            {busy ? <Spinner /> : m ? "Neu bewerten" : "Bewerten"}
          </Button>
          {!appId && job.description && (
            <Segmented<"de" | "en">
              size="sm"
              value={appLang ?? (job.language === "en" ? "en" : "de")}
              onChange={setAppLang}
              options={[
                { value: "de", label: "DE" },
                { value: "en", label: "EN" },
              ]}
            />
          )}
          {(appId || job.description) && (
            <Button variant={appId || !m ? "default" : "primary"} icon={applying ? undefined : Send} onClick={apply} disabled={busy || applying}>
              {applying ? <Spinner /> : appId ? "Zur Bewerbung" : "Bewerben"}
            </Button>
          )}
        </div>
        {applying && <p className="text-meta text-muted">Claude schreibt Anschreiben und Lebenslauf und sucht die Firmenadresse. Dauert 2–4 Minuten …</p>}

        <ErrorNote error={error} />
        {needText && (
          <div className="flex flex-col gap-2">
            <EditableText value={paste} onSave={setPaste} placeholder="Anzeigentext hier einfügen …" className="min-h-24 border border-border text-body" />
            <div className="flex flex-wrap items-center justify-between gap-2">
              <PdfPick value={pdf} onChange={setPdf} onError={setError} />
              <Button variant="primary" onClick={score} disabled={busy || (!pdf && paste.trim().length < 50)}>
                {pdf ? "PDF bewerten" : "Mit diesem Text bewerten"}
              </Button>
            </div>
          </div>
        )}

        {m && job.match_score !== null && (
          <section className="flex flex-col gap-3 rounded-card bg-surface-2 p-3">
            <div className="flex items-start gap-3">
              <span className={cx("rounded-full px-3 py-1 text-title font-semibold tabular-nums", scoreTone(job.match_score))}>{job.match_score}</span>
              <p className="pt-1 text-read">{m.summary}</p>
            </div>
            {m.reasons.length > 0 && (
              <div>
                <div className="mb-1 text-meta font-medium text-muted">Was passt</div>
                <ul className="flex flex-col gap-1 text-body">
                  {m.reasons.map((r, i) => (
                    <li key={i} className="flex gap-2">
                      <Check size={15} className="mt-0.5 shrink-0 text-posted" aria-hidden />
                      {r}
                    </li>
                  ))}
                </ul>
              </div>
            )}
            {m.gaps.length > 0 && (
              <div>
                <div className="mb-1 text-meta font-medium text-muted">Lücken</div>
                <ul className="flex flex-col gap-1 text-body">
                  {m.gaps.map((g, i) => (
                    <li key={i} className="flex gap-2">
                      <Minus size={15} className="mt-0.5 shrink-0 text-danger" aria-hidden />
                      {g}
                    </li>
                  ))}
                </ul>
              </div>
            )}
            {m.must_haves.length > 0 && (
              <div>
                <div className="mb-1 text-meta font-medium text-muted">Muss-Kriterien</div>
                <ul className="flex flex-col gap-1 text-body">
                  {m.must_haves.map((h, i) => {
                    const t = MET[h.met];
                    return (
                      <li key={i} className="flex gap-2">
                        <t.icon size={15} className={cx("mt-0.5 shrink-0", t.cls)} aria-label={t.label} />
                        {h.text}
                      </li>
                    );
                  })}
                </ul>
              </div>
            )}
            {(m.skills?.length ?? 0) > 0 && (
              <div>
                <div className="mb-1 text-meta font-medium text-muted">Geforderte Skills</div>
                <div className="flex flex-wrap gap-1.5">
                  {m.skills!.map((k) => (
                    <span
                      key={k.name}
                      title={`${k.required ? "Muss" : "Wunsch"} · im Profil: ${k.covered}`}
                      className={cx(
                        "rounded-full px-2 py-0.5 text-meta",
                        k.covered === "ja" ? "bg-posted-soft text-posted" : k.covered === "teilweise" ? "bg-accent-soft text-accent" : "bg-danger-soft text-danger",
                        !k.required && "opacity-70",
                      )}
                    >
                      {k.name}
                      {k.required ? "" : " ·"}
                    </span>
                  ))}
                </div>
                <p className="mt-1 text-meta text-faint">Grün: hast du · Braun: teilweise · Rot: fehlt · mit Punkt: nur Wunsch</p>
              </div>
            )}
            <p className="text-meta text-faint">Bewertet am {new Date(m.scored_at).toLocaleDateString("de-DE")} · nur Fakten aus deinem Profil</p>
          </section>
        )}
        {m && job.match_score === null && <p className="text-body text-muted">{m.summary}</p>}

        <div>
          <div className="mb-1 px-2 text-meta text-muted">Notizen</div>
          <EditableText value={job.notes} onSave={(notes) => table.update(job.id, { notes })} placeholder="Kontakt, Gehalt, Eindruck …" className="text-body" />
        </div>

        {!job.description && !needText && (
          <div>
            <div className="mb-1 px-2 text-meta text-muted">Anzeigentext</div>
            <EditableText value="" onSave={(description) => description.trim() && table.update(job.id, { description: description.trim() })} placeholder="Anzeigentext hier einfügen (auf der Anzeige ⌘+A, kopieren) – danach „Bewerten“" className="min-h-16 border border-border text-meta" />
          </div>
        )}
        {job.description && (
          <Disclosure title={<span className="text-meta font-medium text-muted">Anzeigentext</span>} open={showAd} onToggle={() => setShowAd(!showAd)}>
            <p className="max-h-80 overflow-y-auto whitespace-pre-line text-meta text-muted">{job.description}</p>
          </Disclosure>
        )}

        <Button
          variant="danger"
          size="sm"
          icon={Trash2}
          className="self-start"
          onClick={async () => {
            if (!confirm("Stelle löschen?")) return;
            await table.remove(job.id);
            close();
          }}
        >
          Stelle löschen
        </Button>
      </div>
    </Sheet>
  );
}
