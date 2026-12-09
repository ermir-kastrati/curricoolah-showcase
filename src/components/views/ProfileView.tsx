"use client";

import type { ReactNode } from "react";
import { FileUp, Plus, Trash2 } from "lucide-react";
import type { Education, Experience, Learning, Profile, SearchPrefs } from "@/lib/types";
import { LEARNING_STATUS } from "@/lib/types";
import { ChipList } from "@/components/ChipList";
import { Button, Card, EditableText, IconButton, PageHeader, SectionTitle, Select, cx } from "@/components/ui";

type Save = (patch: Partial<Profile>) => void;

const EMPTY_EXPERIENCE: Experience = { title: "", company: "", location: "", start: "", end: "", bullets: [] };
const EMPTY_EDUCATION: Education = { degree: "", school: "", location: "", start: "", end: "", details: [] };
const EMPTY_LEARNING: Learning = { title: "", provider: "", status: "in Arbeit", notes: "" };

const lines = (v: string) =>
  v
    .split("\n")
    .map((l) => l.replace(/^[-•·*]\s*/, "").trim())
    .filter(Boolean);

/** Kleines Feld mit Beschriftung, direkt bearbeitbar. */
function Field({ label, value, onSave, placeholder, className }: { label: string; value: string; onSave: (v: string) => void; placeholder?: string; className?: string }) {
  return (
    <label className={cx("block min-w-0", className)}>
      <span className="px-2 text-meta text-muted">{label}</span>
      <EditableText multiline={false} value={value} onSave={onSave} placeholder={placeholder ?? "—"} className="text-body" />
    </label>
  );
}

/** Liste gleichartiger Einträge (Stationen, Abschlüsse, Kurse) mit Hinzufügen und Löschen. */
function EntryList<T>({
  title,
  items,
  onChange,
  empty,
  addLabel,
  hint,
  render,
}: {
  title: string;
  items: T[];
  onChange: (items: T[]) => void;
  empty: T;
  addLabel: string;
  hint?: ReactNode;
  render: (item: T, set: (patch: Partial<T>) => void) => ReactNode;
}) {
  const set = (i: number) => (patch: Partial<T>) => onChange(items.map((it, k) => (k === i ? { ...it, ...patch } : it)));
  return (
    <Card>
      <SectionTitle count={items.length} right={<Button size="sm" variant="ghost" icon={Plus} onClick={() => onChange([...items, { ...empty }])}>{addLabel}</Button>}>
        {title}
      </SectionTitle>
      {hint && <p className="mb-3 px-2 text-meta text-muted">{hint}</p>}
      <ol className="flex flex-col divide-y divide-border">
        {items.map((item, i) => (
          <li key={i} className="flex gap-1 py-3 first:pt-0 last:pb-0">
            <div className="min-w-0 flex-1">{render(item, set(i))}</div>
            <IconButton
              icon={Trash2}
              label="Eintrag löschen"
              size="sm"
              onClick={() => confirm("Eintrag löschen?") && onChange(items.filter((_, k) => k !== i))}
            />
          </li>
        ))}
      </ol>
      {items.length === 0 && <p className="px-2 text-body text-faint">Noch nichts eingetragen.</p>}
    </Card>
  );
}

function Dates({ start, end, set }: { start: string; end: string; set: (p: { start?: string; end?: string }) => void }) {
  return (
    <div className="grid grid-cols-2 gap-2">
      <Field label="Von" value={start} onSave={(v) => set({ start: v })} placeholder="MM/JJJJ" />
      <Field label="Bis" value={end} onSave={(v) => set({ end: v })} placeholder="heute" />
    </div>
  );
}

/**
 * mode „profile“: das Profil selbst. mode „cv“: die Lebenslauf-Fassung einer Bewerbung
 * (gleiche Felder, ohne Kopfzeile, Suche und Import).
 */
export function ProfileView({ profile, save, onImport, mode = "profile" }: { profile: Profile; save: Save; onImport?: () => void; mode?: "profile" | "cv" }) {
  const cv = mode === "cv";
  const search = profile.search ?? {};
  const setSearch = (patch: SearchPrefs) => save({ search: { ...search, ...patch } });

  return (
    <>
      {!cv && (
        <PageHeader
          title="Profil"
          sub="Die Fakten über dich. Daraus entstehen Match-Score, Anschreiben, Lebenslauf und Website. Alles anklicken und bearbeiten."
          actions={
            <Button icon={FileUp} onClick={onImport}>
              Lebenslauf einlesen
            </Button>
          }
        />
      )}
      <div className="grid gap-4 lg:grid-cols-[2fr_1fr]">
        <div className="flex min-w-0 flex-col gap-4">
          <Card>
            <EditableText multiline={false} value={profile.full_name} onSave={(v) => save({ full_name: v })} placeholder="Name" className="text-title font-semibold" />
            <div className="grid gap-x-2 sm:grid-cols-2">
              <Field label="Titel / Headline" value={profile.headline} onSave={(v) => save({ headline: v })} />
              <Field label="Ort" value={profile.location} onSave={(v) => save({ location: v })} />
            </div>
            <div className="mt-1">
              <span className="px-2 text-meta text-muted">Profiltext</span>
              <EditableText value={profile.summary} onSave={(v) => save({ summary: v })} placeholder="Kurzer Text über dich – nur, was stimmt." className="text-read" />
            </div>
          </Card>

          <EntryList
            title="Berufserfahrung"
            items={profile.experience}
            onChange={(experience) => save({ experience })}
            empty={EMPTY_EXPERIENCE}
            addLabel="Station"
            render={(e, set) => (
              <>
                <EditableText multiline={false} value={e.title} onSave={(v) => set({ title: v })} placeholder="Rolle" className="text-body font-medium" />
                <div className="grid gap-x-2 sm:grid-cols-2">
                  <Field label="Firma" value={e.company} onSave={(v) => set({ company: v })} />
                  <Field label="Ort" value={e.location} onSave={(v) => set({ location: v })} />
                </div>
                <Dates start={e.start} end={e.end} set={set} />
                <span className="px-2 text-meta text-muted">Aufgaben und Ergebnisse (eine Zeile pro Punkt)</span>
                <EditableText value={e.bullets.map((b) => `• ${b}`).join("\n")} onSave={(v) => set({ bullets: lines(v) })} placeholder="• Was du gemacht und erreicht hast" className="text-body" />
              </>
            )}
          />

          <EntryList
            title="Studium & Ausbildung"
            items={profile.education}
            onChange={(education) => save({ education })}
            empty={EMPTY_EDUCATION}
            addLabel="Abschluss"
            render={(e, set) => (
              <>
                <EditableText multiline={false} value={e.degree} onSave={(v) => set({ degree: v })} placeholder="Abschluss" className="text-body font-medium" />
                <div className="grid gap-x-2 sm:grid-cols-2">
                  <Field label="Hochschule / Schule" value={e.school} onSave={(v) => set({ school: v })} />
                  <Field label="Ort" value={e.location} onSave={(v) => set({ location: v })} />
                </div>
                <Dates start={e.start} end={e.end} set={set} />
                <span className="px-2 text-meta text-muted">Schwerpunkte, Abschlussarbeit (eine Zeile pro Punkt)</span>
                <EditableText value={e.details.join("\n")} onSave={(v) => set({ details: lines(v) })} placeholder="—" className="text-body" />
              </>
            )}
          />

          <EntryList
            title="Weiterbildung"
            items={profile.learning}
            onChange={(learning) => save({ learning })}
            empty={EMPTY_LEARNING}
            addLabel="Kurs"
            hint="Kurse „in Arbeit“ tauchen in Bewerbungen nur als laufende Weiterbildung auf, nie als fertige Erfahrung."
            render={(l, set) => (
              <>
                <div className="flex flex-wrap items-start gap-2">
                  <div className="min-w-48 flex-1">
                    <EditableText multiline={false} value={l.title} onSave={(v) => set({ title: v })} placeholder="Kurs" className="text-body font-medium" />
                  </div>
                  <Select
                    value={l.status}
                    onChange={(v) => set({ status: v })}
                    options={LEARNING_STATUS.map((s) => ({ value: s, label: s }))}
                  />
                </div>
                <div className="grid gap-x-2 sm:grid-cols-2">
                  <Field label="Anbieter" value={l.provider} onSave={(v) => set({ provider: v })} />
                  <Field label="Notiz (Zeitraum, Inhalte)" value={l.notes} onSave={(v) => set({ notes: v })} />
                </div>
              </>
            )}
          />
        </div>

        <div className="flex min-w-0 flex-col gap-4">
          {!cv && (
            <Card>
              <SectionTitle>Suche</SectionTitle>
              <div className="flex flex-col gap-3">
                {(
                  [
                    ["roles", "Rollen (wichtigste zuerst)"],
                    ["industries", "Branchen"],
                    ["locations", "Orte"],
                    ["target_companies", "Wunschfirmen"],
                  ] as const
                ).map(([key, label]) => (
                  <div key={key}>
                    <div className="mb-1 text-meta text-muted">{label}</div>
                    <ChipList items={search[key] ?? []} onChange={(v) => setSearch({ [key]: v })} />
                  </div>
                ))}
              </div>
            </Card>
          )}

          <Card>
            <SectionTitle
              count={profile.skills.length}
              right={
                <Button size="sm" variant="ghost" icon={Plus} onClick={() => save({ skills: [...profile.skills, { group: "Neue Gruppe", items: [] }] })}>
                  Gruppe
                </Button>
              }
            >
              Skills & Tools
            </SectionTitle>
            <div className="flex flex-col gap-3">
              {profile.skills.map((g, i) => {
                const setGroup = (patch: Partial<typeof g>) => save({ skills: profile.skills.map((x, k) => (k === i ? { ...x, ...patch } : x)) });
                return (
                  <div key={i}>
                    <div className="flex items-center">
                      <EditableText multiline={false} value={g.group} onSave={(v) => setGroup({ group: v })} className="text-meta font-medium text-muted" />
                      <IconButton
                        icon={Trash2}
                        label="Gruppe löschen"
                        size="sm"
                        onClick={() => confirm(`Gruppe „${g.group}“ löschen?`) && save({ skills: profile.skills.filter((_, k) => k !== i) })}
                      />
                    </div>
                    <ChipList items={g.items} onChange={(items) => setGroup({ items })} />
                  </div>
                );
              })}
            </div>
          </Card>

          <Card>
            <SectionTitle>Sprachen</SectionTitle>
            <ChipList
              items={profile.languages.map((l) => (l.level ? `${l.language} (${l.level})` : l.language))}
              onChange={(v) =>
                save({
                  languages: v.map((s) => {
                    const m = s.match(/^(.*?)\s*\((.*)\)\s*$/);
                    return m ? { language: m[1], level: m[2] } : { language: s, level: "" };
                  }),
                })
              }
              placeholder="z. B. Spanisch (B1)"
            />
          </Card>

          <Card>
            <SectionTitle>Soft Skills</SectionTitle>
            <ChipList items={profile.soft_skills} onChange={(soft_skills) => save({ soft_skills })} />
            <div className="mb-1 mt-3 text-meta text-muted">Hobbys</div>
            <ChipList items={profile.hobbies} onChange={(hobbies) => save({ hobbies })} />
          </Card>

          <Card>
            <SectionTitle>Kontakt & Links</SectionTitle>
            <p className="mb-2 px-2 text-meta text-muted">E-Mail und Telefon gehen nur in Bewerbungen, nie auf die Website.</p>
            <Field label="E-Mail" value={profile.email} onSave={(v) => save({ email: v })} />
            <Field label="Telefon" value={profile.phone} onSave={(v) => save({ phone: v })} />
            <div className="mt-2 flex flex-col">
              {profile.links.map((l, i) => {
                const setLink = (patch: Partial<typeof l>) => save({ links: profile.links.map((x, k) => (k === i ? { ...x, ...patch } : x)) });
                return (
                  <div key={i} className="flex items-end gap-1">
                    <Field label="Bezeichnung" value={l.label} onSave={(v) => setLink({ label: v })} className="w-28 shrink-0" />
                    <Field label="URL" value={l.url} onSave={(v) => setLink({ url: v })} className="flex-1" />
                    <IconButton icon={Trash2} label="Link löschen" size="sm" onClick={() => save({ links: profile.links.filter((_, k) => k !== i) })} />
                  </div>
                );
              })}
              <Button size="sm" variant="ghost" icon={Plus} className="mt-1 self-start" onClick={() => save({ links: [...profile.links, { label: "", url: "" }] })}>
                Link
              </Button>
            </div>
          </Card>
        </div>
      </div>
    </>
  );
}
