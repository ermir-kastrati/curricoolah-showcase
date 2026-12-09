"use client";

import { useState } from "react";
import { Sparkles } from "lucide-react";
import type { Job } from "@/lib/types";
import { AiError, markAccepted } from "@/lib/ai/client";
import { analyzeJob, fillEmpty, toJobPatch } from "@/lib/jobs/analyze";
import { PdfPick, type PickedPdf } from "@/components/PdfPick";
import { Button, ErrorNote, Input, Sheet, Spinner } from "@/components/ui";

/** Stelle per Link oder Anzeigentext: Claude liest Eckdaten und bewertet sofort. „Nur merken“ speichert Titel, Firma, Link und Text ohne KI. */
export function AddJob({
  open,
  onClose,
  rows,
  onAdd,
  onUpdate,
  onOpen,
}: {
  open: boolean;
  onClose: () => void;
  rows: Job[];
  onAdd: (v: Partial<Job>) => Promise<Job | null>;
  onUpdate: (id: string, v: Partial<Job>) => Promise<void> | void;
  onOpen: (id: string) => void;
}) {
  const [url, setUrl] = useState("");
  const [title, setTitle] = useState("");
  const [company, setCompany] = useState("");
  const [text, setText] = useState("");
  const [pdf, setPdf] = useState<PickedPdf | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [needText, setNeedText] = useState(false);

  const reset = () => {
    setUrl("");
    setTitle("");
    setCompany("");
    setText("");
    setPdf(null);
    setError(null);
    setNeedText(false);
  };
  const done = (id: string) => {
    reset();
    onClose();
    onOpen(id);
  };

  async function analyze() {
    setBusy(true);
    setError(null);
    const u = url.trim();
    const existing = u ? rows.find((r) => r.url === u) : undefined;
    try {
      const res = await analyzeJob({ url: u || undefined, text: text.trim() || undefined, pdf: pdf?.data, jobId: existing?.id });
      const patch = toJobPatch(res.result, res, existing);
      markAccepted(res.runId);
      // Eigene Eingaben (Titel, Firma) gehen vor
      if (title.trim()) patch.title = title.trim();
      if (company.trim()) patch.company = company.trim();
      if (existing) {
        await onUpdate(existing.id, patch);
        return done(existing.id);
      }
      const row = await onAdd({ ...patch, url: u, status: "gemerkt", source: pdf ? "pdf" : u ? "link" : "text", saved_at: new Date().toISOString() });
      if (row) done(row.id);
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
      if (e instanceof AiError && e.data.needText) setNeedText(true);
    } finally {
      setBusy(false);
    }
  }

  async function justSave() {
    const u = url.trim();
    const v: Partial<Job> = { title: title.trim(), company: company.trim(), description: text.trim() };
    const existing = u ? rows.find((r) => r.url === u) : undefined;
    if (existing) {
      // Bestehenden (evtl. leeren) Eintrag auffüllen statt nur zu öffnen
      const patch = fillEmpty(existing, v);
      if (Object.keys(patch).length) await onUpdate(existing.id, patch);
      return done(existing.id);
    }
    const row = await onAdd({ ...v, url: u, status: "gemerkt", source: "manuell", saved_at: new Date().toISOString() });
    if (row) done(row.id);
  }

  return (
    <Sheet
      open={open}
      onClose={() => {
        reset();
        onClose();
      }}
      title="Stelle hinzufügen"
      footer={
        <>
          <Button variant="ghost" onClick={justSave} disabled={busy || (!url.trim() && !title.trim())}>
            Nur merken
          </Button>
          <Button variant="primary" icon={busy ? undefined : Sparkles} onClick={analyze} disabled={busy || (!url.trim() && !pdf && text.trim().length < 50)}>
            {busy ? <Spinner /> : "Einlesen & bewerten"}
          </Button>
        </>
      }
    >
      <div className="flex flex-col gap-2">
        <Input placeholder="Link zur Anzeige" value={url} onChange={(e) => setUrl(e.target.value)} autoFocus inputMode="url" />
        <div className="flex gap-2">
          <Input placeholder="Jobtitel (optional)" value={title} onChange={(e) => setTitle(e.target.value)} />
          <Input placeholder="Firma (optional)" value={company} onChange={(e) => setCompany(e.target.value)} />
        </div>
        <textarea
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder={needText ? "Anzeigentext hier einfügen (Strg/⌘+A auf der Anzeige, kopieren)" : "Oder den Anzeigentext einfügen"}
          rows={needText ? 8 : 3}
          className="w-full resize-y rounded-control border border-border bg-surface px-3 py-2 text-body outline-none placeholder:text-faint focus:border-accent"
        />
        <div>
          <PdfPick value={pdf} onChange={setPdf} onError={setError} />
        </div>
        <ErrorNote error={error} />
        <p className="text-meta text-muted">„Einlesen & bewerten“: Claude liest Titel, Firma, Ort und Sprache und bewertet die Stelle gegen dein Profil (ca. 15 Sekunden). „Nur merken“ speichert Link, Titel, Firma und Text ohne Bewertung.</p>
      </div>
    </Sheet>
  );
}
