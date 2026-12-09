"use client";

import { useState } from "react";
import Link from "next/link";
import { AlertTriangle, Plus, Printer } from "lucide-react";
import type { Application, ApplicationChannel, ApplicationStatus, Job, Profile } from "@/lib/types";
import { APPLICATION_CHANNEL } from "@/lib/types";
import type { TableApi } from "@/lib/table";
import { defaultRange, nachweisRows, STATUS_NACHWEIS } from "@/lib/nachweis";
import { NachweisDoc } from "@/components/NachweisDoc";
import { Button, Card, ErrorNote, Input, PageHeader, Select, Sheet } from "@/components/ui";

const SENT_STATUS: ApplicationStatus[] = ["gesendet", "antwort", "interview", "angebot", "absage", "zurueckgezogen"];
const today = () => new Date().toISOString().slice(0, 10);

export function NachweisView({ apps, jobs, profile }: { apps: TableApi<Application>; jobs: TableApi<Job>; profile: Profile }) {
  const initial = defaultRange(apps.rows);
  const [from, setFrom] = useState<string | null>(null);
  const [to, setTo] = useState<string | null>(null);
  const [learning, setLearning] = useState(true);
  const [adding, setAdding] = useState(false);
  const von = from ?? initial.from;
  const bis = to ?? initial.to;
  const rows = nachweisRows(apps.rows, jobs.rows, von, bis);

  const drafts = apps.rows.filter((a) => a.status === "entwurf").length;
  const noDate = apps.rows.filter((a) => a.status !== "entwurf" && !a.sent_at);
  const noChannel = rows.filter((r) => !r.app.channel);
  const jobTitle = (a: Application) => {
    const j = jobs.rows.find((x) => x.id === a.job_id);
    return [j?.company, j?.title].filter(Boolean).join(" – ") || "Bewerbung";
  };
  const print = () => window.open(`/druck/nachweis?von=${von}&bis=${bis}&wb=${learning ? 1 : 0}`, "_blank");

  return (
    <>
      <PageHeader
        title="Bewerbungsübersicht"
        sub="Alle verschickten Bewerbungen im Zeitraum, mit Ergebnis – zum Ausdrucken oder als PDF."
        actions={
          <div className="flex flex-wrap gap-2">
            <Button icon={Plus} onClick={() => setAdding(true)}>
              Bewerbung nachtragen
            </Button>
            <Button variant="primary" icon={Printer} onClick={print}>
              Drucken / PDF
            </Button>
          </div>
        }
      />
      <ErrorNote error={apps.error ?? jobs.error} />

      <Card className="mb-4">
        <div className="flex flex-wrap items-end gap-3">
          <label className="block">
            <span className="text-meta text-muted">Von</span>
            <input type="date" value={von} onChange={(e) => setFrom(e.target.value || null)} className="mt-1 block h-9 rounded-control border border-border bg-surface px-2 text-body" />
          </label>
          <label className="block">
            <span className="text-meta text-muted">Bis</span>
            <input type="date" value={bis} onChange={(e) => setTo(e.target.value || null)} className="mt-1 block h-9 rounded-control border border-border bg-surface px-2 text-body" />
          </label>
          <label className="inline-flex h-9 cursor-pointer items-center gap-2 text-body">
            <input type="checkbox" checked={learning} onChange={(e) => setLearning(e.target.checked)} className="accent-[var(--accent)]" />
            Weiterbildung mit aufführen
          </label>
        </div>
        {(drafts > 0 || noDate.length > 0 || noChannel.length > 0) && (
          <ul className="mt-3 flex flex-col gap-1 border-t border-border pt-3 text-meta text-muted">
            {drafts > 0 && <li>{drafts === 1 ? "1 Entwurf ist noch nicht verschickt und erscheint" : `${drafts} Entwürfe sind noch nicht verschickt und erscheinen`} nicht in der Übersicht.</li>}
            {noDate.map((a) => (
              <li key={a.id} className="flex items-center gap-1.5 text-danger">
                <AlertTriangle size={13} aria-hidden /> Datum fehlt:{" "}
                <Link href={`/bewerbungen/${a.id}`} className="underline">
                  {jobTitle(a)}
                </Link>
              </li>
            ))}
            {noChannel.map(({ app }) => (
              <li key={app.id} className="flex items-center gap-1.5">
                <AlertTriangle size={13} aria-hidden /> Art der Bewerbung fehlt:{" "}
                <Link href={`/bewerbungen/${app.id}`} className="underline">
                  {jobTitle(app)}
                </Link>
              </li>
            ))}
          </ul>
        )}
      </Card>

      <div className="overflow-x-auto rounded-card border border-border bg-[#e9e6e1] p-3 md:p-6">
        <div className="mx-auto w-full min-w-[880px] max-w-[297mm] bg-white p-[10mm] shadow-sm">
          <NachweisDoc rows={rows} profile={profile} from={von} to={bis} showLearning={learning} />
        </div>
      </div>

      <AddSheet open={adding} onClose={() => setAdding(false)} apps={apps} jobs={jobs} />
    </>
  );
}

/** Bewerbung erfassen, die außerhalb von curricoolah verschickt wurde (Portal, LinkedIn Easy Apply …). */
function AddSheet({ open, onClose, apps, jobs }: { open: boolean; onClose: () => void; apps: TableApi<Application>; jobs: TableApi<Job> }) {
  const empty = { company: "", title: "", location: "", url: "", date: today(), channel: "portal" as ApplicationChannel, status: "gesendet" as ApplicationStatus, contact: "" };
  const [f, setF] = useState(empty);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const set = <K extends keyof typeof f>(k: K, v: (typeof f)[K]) => setF((x) => ({ ...x, [k]: v }));

  const submit = async () => {
    if (!f.company.trim() || !f.title.trim()) return setError("Unternehmen und Stelle angeben.");
    setBusy(true);
    setError(null);
    const job = await jobs.insert({ company: f.company.trim(), title: f.title.trim(), location: f.location.trim(), url: f.url.trim(), status: "bewerben", source: "manuell" });
    if (!job) {
      setBusy(false);
      return setError("Stelle konnte nicht gespeichert werden.");
    }
    const app = await apps.insert({
      job_id: job.id,
      status: f.status,
      sent_at: new Date(`${f.date}T12:00:00`).toISOString(),
      channel: f.channel,
      contact: f.contact.trim(),
      answer_at: ["antwort", "interview", "angebot", "absage"].includes(f.status) ? today() : null,
    });
    setBusy(false);
    if (!app) return setError("Bewerbung konnte nicht gespeichert werden.");
    setF(empty);
    onClose();
  };

  return (
    <Sheet
      open={open}
      onClose={onClose}
      title="Bewerbung nachtragen"
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            Abbrechen
          </Button>
          <Button variant="primary" onClick={submit} disabled={busy}>
            {busy ? "Speichert …" : "Speichern"}
          </Button>
        </>
      }
    >
      <p className="mb-3 text-body text-muted">Für Bewerbungen, die du außerhalb von curricoolah verschickt hast. Sie landen in der Bewerbungsliste und in der Übersicht.</p>
      <ErrorNote error={error} />
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Unternehmen *">
          <Input value={f.company} onChange={(e) => set("company", e.target.value)} />
        </Field>
        <Field label="Stelle *">
          <Input value={f.title} onChange={(e) => set("title", e.target.value)} />
        </Field>
        <Field label="Ort">
          <Input value={f.location} onChange={(e) => set("location", e.target.value)} placeholder="z. B. Köln, remote" />
        </Field>
        <Field label="Gesendet am">
          <Input type="date" value={f.date} onChange={(e) => set("date", e.target.value || today())} />
        </Field>
        <Field label="Art der Bewerbung">
          <Select label="Art der Bewerbung" value={f.channel} onChange={(v) => set("channel", v as ApplicationChannel)} options={APPLICATION_CHANNEL.filter((c) => c.value).map((c) => ({ value: c.value, label: c.label }))} className="w-full" />
        </Field>
        <Field label="Stand">
          <Select label="Stand" value={f.status} onChange={(v) => set("status", v as ApplicationStatus)} options={SENT_STATUS.map((s) => ({ value: s, label: STATUS_NACHWEIS[s] }))} className="w-full" />
        </Field>
        <Field label="Ansprechperson">
          <Input value={f.contact} onChange={(e) => set("contact", e.target.value)} />
        </Field>
        <Field label="Link zur Anzeige">
          <Input value={f.url} onChange={(e) => set("url", e.target.value)} placeholder="https://…" />
        </Field>
      </div>
    </Sheet>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1 block text-meta text-muted">{label}</span>
      {children}
    </label>
  );
}
