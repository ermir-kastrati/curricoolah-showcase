"use client";

import { useState } from "react";
import Link from "next/link";
import { BookOpen, ExternalLink, FileText, Languages, MapPin, Paperclip, Printer, RefreshCw, Trash2, UserRound } from "lucide-react";
import type { Application, ApplicationStatus, Doc, Job } from "@/lib/types";
import { APPLICATION_CHANNEL, APPLICATION_STATUS, CV_TEMPLATE } from "@/lib/types";
import type { ApplicationChannel } from "@/lib/types";
import type { CvTemplate } from "@/lib/types";
import { findRecipient, LETTER_MAX_WORDS, letterWords, placeholders, switchLanguage, translateApplication } from "@/lib/applications";
import { selectedDocs, sortDocs } from "@/lib/documents";
import { ProfileView } from "@/components/views/ProfileView";
import { Button, Card, EditableText, ErrorNote, IconButton, Input, PageHeader, SectionTitle, Segmented, Select, Spinner, Tabs, cx } from "@/components/ui";

type Tab = "anschreiben" | "lebenslauf";

export function ApplicationView({
  app,
  job,
  docs,
  save,
  onRegenerate,
  onDelete,
}: {
  app: Application;
  job: Job;
  /** alle hochgeladenen Anlagen (Profil) */
  docs: Doc[];
  save: (patch: Partial<Application>) => void;
  onRegenerate: () => Promise<void>;
  /** Bewerbung löschen (fragt vorher nach) */
  onDelete?: () => void;
}) {
  const [tab, setTab] = useState<Tab>("anschreiben");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const open = placeholders(app.cover_letter);
  const words = letterWords(app.cover_letter);
  const other = app.language === "de" ? "en" : "de";
  const hasOther = Boolean(app.versions?.[other]);
  const [langBusy, setLangBusy] = useState(false);
  const [addrBusy, setAddrBusy] = useState(false);

  /** Sprache wechseln; fehlt die Fassung, überträgt Claude die aktuelle (mit deinen Änderungen). */
  const changeLanguage = async (target: "de" | "en") => {
    if (target === app.language) return;
    const swap = switchLanguage(app, target);
    if (swap) return save(swap);
    setLangBusy(true);
    setError(null);
    try {
      save(await translateApplication(app, target));
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setLangBusy(false);
    }
  };

  const searchAddress = async () => {
    setAddrBusy(true);
    save({ recipient: await findRecipient(job) });
    setAddrBusy(false);
  };

  const setStatus = (status: ApplicationStatus) => {
    const patch: Partial<Application> = { status };
    if (status === "gesendet" && !app.sent_at) {
      patch.sent_at = new Date().toISOString();
      // Nachfassen nach 10 Tagen vormerken, falls noch nichts gesetzt ist
      if (!app.follow_up_at) patch.follow_up_at = new Date(Date.now() + 10 * 864e5).toISOString().slice(0, 10);
    }
    // Rückmeldung erhalten: Datum für den Nachweis vormerken
    if (["antwort", "interview", "angebot", "absage"].includes(status) && !app.answer_at) patch.answer_at = new Date().toISOString().slice(0, 10);
    save(patch);
  };

  const regenerate = async () => {
    if (!confirm("Anschreiben neu schreiben lassen? Deine Änderungen am Anschreiben gehen verloren (der Lebenslauf bleibt).")) return;
    setBusy(true);
    setError(null);
    try {
      await onRegenerate();
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <PageHeader
        title={job.title || "Bewerbung"}
        sub={
          <span className="inline-flex flex-wrap items-center gap-x-2">
            {[job.company, job.location].filter(Boolean).join(" · ")}
            {job.url && (
              <a href={job.url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-accent hover:underline">
                Anzeige <ExternalLink size={12} aria-hidden />
              </a>
            )}
          </span>
        }
        actions={
          <div className="flex items-center gap-2">
            <Select label="Status" value={app.status} onChange={(v) => setStatus(v as ApplicationStatus)} options={APPLICATION_STATUS.map((s) => ({ value: s.value, label: s.label }))} />
            <Button icon={Printer} onClick={() => window.open(`/druck/${app.id}?doc=${tab === "anschreiben" ? "letter" : "cv"}`, "_blank")}>
              PDF
            </Button>
            {onDelete && <IconButton icon={Trash2} label={app.status === "entwurf" ? "Entwurf löschen" : "Bewerbung löschen"} tone="danger" onClick={onDelete} />}
          </div>
        }
      />
      <ErrorNote error={error} />

      <div className="mb-4 flex flex-wrap items-center gap-2">
        <Languages size={16} className="text-muted" aria-hidden />
        <Segmented<"de" | "en">
          size="sm"
          value={app.language}
          onChange={changeLanguage}
          options={[
            { value: "de", label: "Deutsch" },
            { value: "en", label: "English" },
          ]}
        />
        <span className="text-meta text-muted">
          {langBusy
            ? `Claude überträgt Anschreiben und Lebenslauf ins ${other === "en" ? "Englische" : "Deutsche"} … (ca. 1–2 Minuten)`
            : hasOther
              ? "Beide Fassungen gespeichert – Umschalten zeigt und druckt die gewählte."
              : `Noch keine ${other === "en" ? "englische" : "deutsche"} Fassung – Umschalten lässt Claude die aktuelle Fassung übertragen.`}
        </span>
        {langBusy && <Spinner />}
      </div>

      <div className="grid gap-4 lg:grid-cols-[1fr_280px]">
        <div className="min-w-0">
          <Tabs<Tab>
            value={tab}
            onChange={setTab}
            tabs={[
              { value: "anschreiben", label: "Anschreiben", icon: FileText },
              { value: "lebenslauf", label: "Lebenslauf", icon: UserRound },
            ]}
          />
          <div className="mt-4">
            {tab === "anschreiben" ? (
              <Card>
                <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                  <span className={cx("rounded-full px-2 py-0.5 text-meta", open ? "bg-accent-soft text-accent" : "bg-posted-soft text-posted")}>
                    {open ? `${open} ✏️ noch auszufüllen` : "Keine Platzhalter mehr"}
                  </span>
                  <Button size="sm" variant="ghost" icon={busy ? undefined : RefreshCw} onClick={regenerate} disabled={busy}>
                    {busy ? <Spinner /> : "Neu schreiben"}
                  </Button>
                </div>
                <div className="mb-3 rounded-control bg-surface-2 p-2">
                  <div className="mb-1 flex items-center justify-between gap-2 px-2">
                    <span className="text-meta text-muted">Empfänger</span>
                    <Button size="sm" variant="ghost" icon={addrBusy ? undefined : MapPin} onClick={searchAddress} disabled={addrBusy}>
                      {addrBusy ? <Spinner /> : app.recipient ? "Neu suchen" : "Adresse suchen"}
                    </Button>
                  </div>
                  <EditableText value={app.recipient} onSave={(recipient) => save({ recipient })} placeholder={"Firma GmbH\nStraße Nr.\nPLZ Ort"} className="text-body" />
                  {!app.recipient.trim() && <p className="px-2 text-meta text-danger">Ohne Empfängeradresse wirkt das Anschreiben unfertig – „Adresse suchen“ oder eintragen.</p>}
                </div>
                <p className="mb-2 px-2 text-meta text-muted">
                  Erste Zeile = Betreff. Alles direkt bearbeiten, gespeichert wird automatisch.{" "}
                  <span className={words > LETTER_MAX_WORDS ? "font-medium text-danger" : ""}>
                    {words} Wörter{words > LETTER_MAX_WORDS ? " – zu lang für eine Seite, bitte kürzen" : ""}
                  </span>
                </p>
                <EditableText value={app.cover_letter} onSave={(cover_letter) => save({ cover_letter })} className="min-h-96 text-read leading-relaxed" />
              </Card>
            ) : app.cv ? (
              <>
                <div className="mb-3 flex flex-wrap items-center gap-2">
                  <span className="text-meta text-muted">Vorlage fürs PDF</span>
                  <Segmented<CvTemplate> size="sm" value={app.cv_template} onChange={(cv_template) => save({ cv_template })} options={CV_TEMPLATE.map((t) => ({ value: t.value, label: t.label }))} />
                  <span className="text-meta text-muted">{app.cv_template === "ats" ? "eine Spalte, Standard-Überschriften – liest jedes Bewerbermanagementsystem" : "mit Farbe, zum Mailen oder Ausdrucken"}</span>
                </div>
                <ProfileView mode="cv" profile={app.cv} save={(patch) => save({ cv: { ...app.cv!, ...patch } })} />
              </>
            ) : (
              <Card>Kein Lebenslauf gespeichert.</Card>
            )}
          </div>
        </div>

        <div className="flex flex-col gap-4">
          <AttachmentPicker app={app} docs={docs} save={save} />
          <Card>
            <SectionTitle>Verlauf</SectionTitle>
            <div className="flex flex-col gap-3 text-body">
              <div>
                <span className="text-meta text-muted">Angelegt</span>
                <div>{new Date(app.created_at).toLocaleDateString("de-DE")}</div>
              </div>
              <DateField label="Gesendet am" value={app.sent_at ? app.sent_at.slice(0, 10) : null} onChange={(d) => save({ sent_at: d ? new Date(`${d}T12:00:00`).toISOString() : null })} />
              <label className="block">
                <span className="text-meta text-muted">Art der Bewerbung</span>
                <Select label="Art der Bewerbung" value={app.channel} onChange={(v) => save({ channel: v as ApplicationChannel })} options={APPLICATION_CHANNEL.map((c) => ({ value: c.value, label: c.label }))} className="mt-1 w-full" />
              </label>
              <label className="block">
                <span className="text-meta text-muted">Ansprechperson</span>
                <Input defaultValue={app.contact} onBlur={(e) => e.target.value.trim() !== app.contact && save({ contact: e.target.value.trim() })} placeholder="Name, Rolle" className="mt-1" />
              </label>
              <DateField label="Antwort am" value={app.answer_at} onChange={(answer_at) => save({ answer_at })} />
              <DateField label="Nachfassen am" value={app.follow_up_at} onChange={(follow_up_at) => save({ follow_up_at })} />
            </div>
          </Card>
          <Card>
            <SectionTitle>Notizen</SectionTitle>
            <EditableText value={app.notes} onSave={(notes) => save({ notes })} placeholder="Ansprechperson, Gehalt, Eindruck …" className="text-body" />
          </Card>
        </div>
      </div>
    </>
  );
}


/** Welche Anlagen in diese Bewerbung kommen + Mappe als ein PDF. */
function AttachmentPicker({ app, docs, save }: { app: Application; docs: Doc[]; save: (patch: Partial<Application>) => void }) {
  const chosen = selectedDocs(app, docs);
  const ids = new Set(chosen.map((d) => d.id));
  const pages = chosen.reduce((n, d) => n + d.pages, 0);
  const toggle = (id: string) => {
    const next = new Set(ids);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    save({ attachments: sortDocs(docs).filter((d) => next.has(d.id)).map((d) => d.id) });
  };

  return (
    <Card>
      <SectionTitle icon={Paperclip} count={chosen.length} right={app.attachments && <button className="text-meta text-accent hover:underline" onClick={() => save({ attachments: null })}>Standard</button>}>
        Anlagen
      </SectionTitle>
      {docs.length === 0 ? (
        <p className="text-body text-muted">
          Noch keine Anlagen.{" "}
          <Link href="/profil#anlagen" className="text-accent hover:underline">
            Im Profil hochladen
          </Link>
        </p>
      ) : (
        <>
          <ul className="flex flex-col gap-0.5">
            {sortDocs(docs).map((d) => (
              <li key={d.id}>
                <label className="flex cursor-pointer items-start gap-2 rounded-control px-1 py-1 text-body hover:bg-surface-2">
                  <input type="checkbox" checked={ids.has(d.id)} onChange={() => toggle(d.id)} className="mt-1 accent-[var(--accent)]" />
                  <span className="min-w-0">
                    <span className="block truncate">{d.title}</span>
                    {d.language && d.language !== app.language && <span className="text-meta text-muted">{d.language === "en" ? "englisch" : "deutsch"}</span>}
                  </span>
                </label>
              </li>
            ))}
          </ul>
          <p className="mt-2 text-meta text-muted">
            {app.attachments ? "Eigene Auswahl" : "Standardauswahl"} · {pages} Seiten Anlagen
          </p>
        </>
      )}
      <div className="mt-3 flex flex-col gap-2">
        <Button variant="primary" icon={BookOpen} onClick={() => window.open(`/druck/${app.id}?doc=mappe`, "_blank")}>
          Bewerbungsmappe (PDF)
        </Button>
        {chosen.length > 0 && (
          <Button size="sm" variant="ghost" icon={Paperclip} onClick={() => window.open(`/druck/${app.id}?doc=anlagen`, "_blank")}>
            Nur Anlagen als ein PDF
          </Button>
        )}
      </div>
    </Card>
  );
}

function DateField({ label, value, onChange }: { label: string; value: string | null; onChange: (v: string | null) => void }) {
  return (
    <label className="block">
      <span className="text-meta text-muted">{label}</span>
      <input
        type="date"
        value={value ?? ""}
        onChange={(e) => onChange(e.target.value || null)}
        className="mt-1 h-9 w-full rounded-control border border-border bg-surface px-2 text-body"
      />
    </label>
  );
}
