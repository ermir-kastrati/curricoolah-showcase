"use client";

import { supabase } from "@/lib/supabase/client";
import { markAccepted, runAi } from "@/lib/ai/client";
import type { Application, AppVersion, Job, Profile } from "@/lib/types";

type Draft = {
  letter: { subject: string; salutation: string; body: string; closing: string };
  cv: Pick<Profile, "headline" | "summary" | "experience" | "education" | "learning" | "skills" | "languages" | "soft_skills">;
  todo: string[];
};

/** Erste Zeile = Betreff, Rest = Brieftext. So bleibt das Anschreiben ein einziges, frei bearbeitbares Textfeld. */
export function composeLetter(d: Draft["letter"], name: string) {
  return [d.subject, "", d.salutation, "", d.body.trim(), "", d.closing, name].join("\n");
}

export function splitLetter(text: string) {
  const [subject, ...rest] = text.split("\n");
  return { subject: subject ?? "", body: rest.join("\n").replace(/^\n+/, "") };
}

export const placeholders = (text: string) => (text.match(/✏️/g) ?? []).length;

/** Empfängeradresse per Websuche; bei Fehlern nur der Firmenname (Bewerbung soll daran nie scheitern). */
export async function findRecipient(job: Pick<Job, "id" | "company">): Promise<string> {
  try {
    const res = await runAi<{ recipient: string; source: string }>("company_address", { jobId: job.id });
    markAccepted(res.runId);
    return res.result.recipient;
  } catch {
    return job.company;
  }
}

/**
 * „Bewerben“: Claude schreibt Anschreiben + angepassten Lebenslauf in der gewählten Sprache
 * (Standard: Sprache der Anzeige) und sucht parallel die Empfängeradresse. Die App legt die
 * Bewerbung als Entwurf an und setzt die Stelle auf „Bewerben“. Gibt die id der Bewerbung zurück.
 */
export async function createApplication(job: Job, lang?: "de" | "en"): Promise<string> {
  const db = supabase();
  const { data: existing } = await db.from("applications").select("id").eq("job_id", job.id).maybeSingle();
  if (existing) return existing.id;

  const [{ data: profile }, res, recipient] = await Promise.all([
    db.from("profiles").select("*").maybeSingle<Profile>(),
    runAi<Draft, { language: "de" | "en" }>("application_draft", { jobId: job.id, lang }),
    findRecipient(job),
  ]);
  if (!profile) throw new Error("Kein Profil gefunden");
  const { result, runId, language } = res;

  // Kontaktdaten kommen aus dem Profil, nie von Claude
  const cv: Profile = { ...profile, ...result.cv };
  const { data, error } = await db
    .from("applications")
    .insert({
      job_id: job.id,
      language,
      cover_letter: composeLetter(result.letter, profile.full_name),
      cv,
      recipient,
      variant: "v1",
      notes: result.todo.length ? `Vor dem Absenden:\n${result.todo.map((t) => `• ${t}`).join("\n")}` : "",
    })
    .select("id")
    .single<Pick<Application, "id">>();
  if (error || !data) throw new Error(error?.message ?? "Bewerbung konnte nicht angelegt werden");
  await db.from("jobs").update({ status: "bewerben" }).eq("id", job.id);
  markAccepted(runId);
  return data.id;
}

type Bilingual = Pick<Application, "language" | "cover_letter" | "cv" | "versions">;

/** Patch, der die aktive Sprache tauscht: aktive Fassung wandert in versions, Zielfassung nach vorn. */
function swapPatch(app: Bilingual, target: "de" | "en", next: AppVersion): Partial<Application> {
  const versions = { ...app.versions, [app.language]: { cover_letter: app.cover_letter, cv: app.cv } };
  delete versions[target];
  return { language: target, cover_letter: next.cover_letter, cv: next.cv, versions };
}

/** Zur anderen Sprachfassung wechseln (falls vorhanden). */
export function switchLanguage(app: Bilingual, target: "de" | "en"): Partial<Application> | null {
  const next = app.versions?.[target];
  return next ? swapPatch(app, target, next) : null;
}

/** Aktuelle Fassung (inkl. eigener Änderungen) in die andere Sprache übertragen und dorthin wechseln. */
export async function translateApplication(app: Bilingual & Pick<Application, "id">, target: "de" | "en"): Promise<Partial<Application>> {
  const res = await runAi<{ cover_letter: string; cv: Partial<Profile> }>("application_translate", { appId: app.id, lang: target });
  markAccepted(res.runId);
  const cv = app.cv ? ({ ...app.cv, ...res.result.cv } as Profile) : null;
  return swapPatch(app, target, { cover_letter: res.result.cover_letter, cv });
}

/** Grobe Längenprüfung im Editor: Brieftext (ohne Betreff) in Wörtern. */
export const letterWords = (text: string) => splitLetter(text).body.split(/\s+/).filter(Boolean).length;
/** Ab hier wird es auf einer A4-Seite mit Briefkopf, Empfänger und Anlagen eng. */
export const LETTER_MAX_WORDS = 300;

/** Nur das Anschreiben neu schreiben lassen (Lebenslauf bleibt, eigene Änderungen daran auch). */
export async function regenerateLetter(job: Job, lang: "de" | "en"): Promise<string> {
  const db = supabase();
  const [{ data: profile }, res] = await Promise.all([
    db.from("profiles").select("full_name").maybeSingle<Pick<Profile, "full_name">>(),
    runAi<Draft>("application_draft", { jobId: job.id, lang }),
  ]);
  markAccepted(res.runId);
  return composeLetter(res.result.letter, profile?.full_name ?? "");
}

/** Rückfrage vor dem Löschen; verschickte Bewerbungen stehen im Nachweis, deshalb deutlicher. */
export function confirmDelete(app: Pick<Application, "status">, label: string) {
  return confirm(
    app.status === "entwurf"
      ? `Entwurf „${label}“ löschen? Anschreiben und Lebenslauf-Fassung gehen verloren, die Stelle bleibt gespeichert.`
      : `„${label}“ ist bereits verschickt und erscheint in der Bewerbungsübersicht. Wirklich löschen?`,
  );
}

/** Bewerbung löschen; steht die Stelle noch auf „Bewerben“, geht sie zurück auf „Gemerkt“. */
export async function deleteApplication(app: Pick<Application, "id" | "job_id">) {
  const db = supabase();
  const { error } = await db.from("applications").delete().eq("id", app.id);
  if (error) throw new Error(error.message);
  await db.from("jobs").update({ status: "gemerkt" }).eq("id", app.job_id).eq("status", "bewerben");
}
