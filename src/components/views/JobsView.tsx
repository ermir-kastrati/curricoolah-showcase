"use client";

import { useMemo, useRef, useState } from "react";
import { Briefcase, ExternalLink, Link2, MoreHorizontal, Plus, Sparkles } from "lucide-react";
import type { TableApi } from "@/lib/table";
import { JOB_STATUS, LINK_STATUS, type Job, type JobStatus } from "@/lib/types";
import { AiError, markAccepted } from "@/lib/ai/client";
import { analyzeJob, scoreTone, toJobPatch } from "@/lib/jobs/analyze";
import { AddJob } from "@/components/AddJob";
import { JobSheet } from "@/components/JobSheet";
import { MerkenSetup } from "@/components/MerkenSetup";
import { Button, Card, Chip, cx, Empty, ErrorNote, IconButton, PageHeader, Popover, Segmented, Select, Sheet, Skeleton } from "@/components/ui";

type Filter = JobStatus | "alle";

const LINK_TONE: Record<Job["link_status"], string> = {
  ok: "bg-posted-soft text-posted",
  tot: "bg-danger-soft text-danger",
  ungeprueft: "bg-surface-2 text-muted",
};

export function JobsView({
  table,
  initialStatus = "alle",
  openId,
  onOpen,
}: {
  table: TableApi<Job>;
  initialStatus?: Filter;
  /** geöffnete Stelle (aus ?job=…) */
  openId: string | null;
  onOpen: (id: string | null) => void;
}) {
  const [status, setStatus] = useState<Filter>(initialStatus);
  const [industry, setIndustry] = useState<string | null>(null);
  // Tote Links bleiben als Referenz gespeichert, sind aber standardmäßig ausgeblendet
  const [hideDead, setHideDead] = useState(true);
  const [byScore, setByScore] = useState(false);
  const [adding, setAdding] = useState(false);
  const [setup, setSetup] = useState(false);
  const [progress, setProgress] = useState<string | null>(null);
  const [bulkError, setBulkError] = useState<string | null>(null);
  const [done, setDone] = useState<string | null>(null);

  // Immer die aktuellen Zeilen, auch mitten in einem Sammellauf
  const rowsRef = useRef(table.rows);
  rowsRef.current = table.rows;

  const industries = useMemo(() => [...new Set(table.rows.map((j) => j.industry).filter(Boolean))].sort(), [table.rows]);
  const sortedOut = table.rows.filter((j) => j.status === "aussortiert").length;
  // tote Links nur unter den aktuellen Stellen zählen
  const dead = table.rows.filter((j) => j.link_status === "tot" && (status === "aussortiert" || j.status !== "aussortiert")).length;
  const shown = useMemo(() => {
    const list = table.rows.filter(
      // "alle" = Aktuell: alles außer Aussortiertem; Aussortiertes nur über den eigenen Filter
      (j) => (status === "alle" ? j.status !== "aussortiert" : j.status === status) && (!industry || j.industry === industry) && (!hideDead || j.link_status !== "tot"),
    );
    return byScore ? [...list].sort((a, b) => (b.match_score ?? -1) - (a.match_score ?? -1)) : list;
  }, [table.rows, status, industry, hideDead, byScore]);

  // Offene Stellen ohne Bewertung: Link nicht tot, nicht aussortiert
  const isUnscored = (j: Job) => j.match_score === null && !j.match && j.link_status !== "tot" && j.status !== "aussortiert" && Boolean(j.url || j.description);
  // Auch tote Links mitprüfen: manche Anzeigen sind wieder online (Prüfen kostet nichts)
  const isCheckable = (j: Job) => Boolean(j.url);
  const unscored = table.rows.filter(isUnscored);
  const checkable = table.rows.filter(isCheckable);
  const open = table.rows.find((j) => j.id === openId) ?? null;

  async function scoreAll() {
    setBulkError(null);
    setDone(null);
    const list = rowsRef.current.filter(isUnscored);
    let unreadable = 0;
    let gone = 0;
    let scored = 0;
    for (const [i, j] of list.entries()) {
      setProgress(`Bewerte ${i + 1} von ${list.length}: ${j.title || j.company}`);
      try {
        const res = await analyzeJob({ url: j.description ? undefined : j.url, text: j.description || undefined, jobId: j.id });
        await table.update(j.id, toJobPatch(res.result, res, j));
        markAccepted(res.runId);
        scored++;
      } catch (e) {
        if (e instanceof AiError && e.data.link_status === "tot") {
          await table.update(j.id, { link_status: "tot" });
          gone++;
        } else unreadable++;
      }
    }
    setProgress(null);
    const parts = [`${scored} bewertet`, gone && `${gone} offline (ausgeblendet)`, unreadable && `${unreadable} nicht lesbar (z. B. Apple, TikTok): öffnen und Anzeigentext einfügen`].filter(Boolean);
    setBulkError(unreadable ? parts.join(" · ") : null);
    if (!unreadable) setDone(parts.join(" · "));
  }

  async function checkAndScore() {
    setDone(null);
    await checkLinks();
    await scoreAll();
  }

  async function checkLinks() {
    setBulkError(null);
    const checkable = rowsRef.current.filter(isCheckable);
    for (let i = 0; i < checkable.length; i += 20) {
      setProgress(`Prüfe Links ${i + 1}–${Math.min(i + 20, checkable.length)} von ${checkable.length}`);
      const chunk = checkable.slice(i, i + 20);
      const res = await fetch("/api/jobs/check", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ urls: chunk.map((j) => j.url) }) });
      if (!res.ok) {
        setBulkError("Link-Prüfung fehlgeschlagen");
        break;
      }
      const { results } = (await res.json()) as { results: { url: string; link_status: Job["link_status"] }[] };
      for (const j of chunk) {
        const r = results.find((x) => x.url === j.url);
        // „ungeprüft“ überschreibt nichts: die Seite kann nur gerade nicht lesbar sein
        if (r && r.link_status !== j.link_status && r.link_status !== "ungeprueft") await table.update(j.id, { link_status: r.link_status });
      }
    }
    setProgress(null);
  }

  return (
    <>
      <PageHeader
        title="Jobs"
        sub={[`${table.rows.length - sortedOut} aktuelle Stellen`, sortedOut && `${sortedOut} aussortiert`, dead && `${dead} mit totem Link${hideDead ? " (ausgeblendet)" : ""}`].filter(Boolean).join(" · ")}
        actions={
          <div className="flex items-center gap-2">
            <Popover
              align="right"
              width="w-64"
              trigger={({ toggle }) => <IconButton icon={MoreHorizontal} label="Mehr" onClick={toggle} />}
            >
              {(close) => (
                <div className="flex flex-col">
                  <Button variant="ghost" icon={Sparkles} className="justify-start" disabled={!!progress || checkable.length === 0} onClick={() => (close(), checkAndScore())}>
                    Alles prüfen & bewerten
                  </Button>
                  <Button variant="ghost" icon={Sparkles} className="justify-start" disabled={!!progress || unscored.length === 0} onClick={() => (close(), scoreAll())}>
                    Offene bewerten ({unscored.length})
                  </Button>
                  <Button variant="ghost" icon={Link2} className="justify-start" disabled={!!progress || checkable.length === 0} onClick={() => (close(), checkLinks())}>
                    Links prüfen ({checkable.length})
                  </Button>
                  <Button variant="ghost" icon={Plus} className="justify-start" onClick={() => (close(), setSetup(true))}>
                    Merken-Knopf einrichten
                  </Button>
                </div>
              )}
            </Popover>
            <Button variant="primary" icon={Plus} onClick={() => setAdding(true)}>
              Stelle hinzufügen
            </Button>
          </div>
        }
      />
      <ErrorNote error={table.error ?? bulkError} />
      {done && !progress && <p className="mb-3 rounded-control bg-posted-soft px-3 py-2 text-meta text-posted">Fertig: {done}</p>}
      {progress && <p className="mb-3 rounded-control bg-accent-soft px-3 py-2 text-meta text-accent">{progress} … (Seite offen lassen)</p>}

      <div className="mb-4 flex flex-col gap-3">
        <Segmented<Filter>
          size="sm"
          className="max-w-xl"
          value={status}
          onChange={setStatus}
          options={[{ value: "alle", label: "Aktuell" }, ...JOB_STATUS.map((s) => ({ value: s.value as Filter, label: s.label }))]}
        />
        <div className="flex flex-wrap gap-1.5">
          <Chip active={byScore} onClick={() => setByScore(!byScore)}>
            Nach Score
          </Chip>
          {industries.map((i) => (
            <Chip key={i} active={industry === i} onClick={() => setIndustry(industry === i ? null : i)}>
              {i}
            </Chip>
          ))}
          {dead > 0 && (
            <Chip active={!hideDead} onClick={() => setHideDead(!hideDead)}>
              Tote Links zeigen ({dead})
            </Chip>
          )}
        </div>
      </div>

      {table.loading ? (
        <Skeleton rows={6} />
      ) : shown.length === 0 ? (
        <Empty icon={Briefcase}>
          {!table.rows.length
            ? "Noch keine Stellen. Füge die erste per Link hinzu."
            : status === "alle" && !industry && table.rows.length === sortedOut
              ? "Keine aktuellen Stellen. Füg über „Stelle hinzufügen“ neue hinzu – alles Aussortierte findest du unter „Aussortiert“."
              : "Keine Stelle passt zum Filter."}
        </Empty>
      ) : (
        <Card flush>
          <ul className="divide-y divide-border">
            {shown.map((j) => (
              <li key={j.id} className="flex flex-col gap-2 px-4 py-3 md:flex-row md:items-center md:gap-4">
                <button type="button" onClick={() => onOpen(j.id)} className="min-w-0 flex-1 text-left">
                  <div className={cx("truncate text-body font-medium hover:text-accent", j.link_status === "tot" && "text-muted line-through decoration-faint")}>{j.title || "Ohne Titel"}</div>
                  <div className="truncate text-meta text-muted">{[j.company, j.industry, j.location].filter(Boolean).join(" · ")}</div>
                </button>
                <div className="flex items-center gap-2">
                  {j.match_score !== null && <span className={cx("rounded-full px-2 py-0.5 text-meta font-medium tabular-nums", scoreTone(j.match_score))}>{j.match_score}</span>}
                  <span className={cx("whitespace-nowrap rounded-full px-2 py-0.5 text-meta", LINK_TONE[j.link_status])}>{LINK_STATUS[j.link_status]}</span>
                  {j.url && (
                    <a href={j.url} target="_blank" rel="noreferrer" className="text-muted hover:text-accent" aria-label="Anzeige öffnen" title="Anzeige öffnen">
                      <ExternalLink size={14} aria-hidden />
                    </a>
                  )}
                  <Select
                    label="Status"
                    value={j.status}
                    onChange={(v) => table.update(j.id, { status: v as JobStatus })}
                    options={JOB_STATUS.map((s) => ({ value: s.value, label: s.label }))}
                  />
                </div>
              </li>
            ))}
          </ul>
        </Card>
      )}

      <AddJob open={adding} onClose={() => setAdding(false)} rows={table.rows} onAdd={table.insert} onUpdate={table.update} onOpen={onOpen} />
      <JobSheet key={open?.id} job={open} table={table} onClose={() => onOpen(null)} />
      <Sheet open={setup} onClose={() => setSetup(false)} title="Merken-Knopf">
        <MerkenSetup />
      </Sheet>
    </>
  );
}
