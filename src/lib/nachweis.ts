import type { Application, ApplicationStatus, Job } from "@/lib/types";
import { APPLICATION_CHANNEL } from "@/lib/types";

// Bewerbungsübersicht: nur verschickte Bewerbungen, nach Datum.

export const STATUS_NACHWEIS: Record<ApplicationStatus, string> = {
  entwurf: "Entwurf",
  gesendet: "Offen",
  antwort: "Rückmeldung erhalten",
  interview: "Vorstellungsgespräch",
  angebot: "Angebot",
  absage: "Absage",
  zurueckgezogen: "Zurückgezogen",
};

export const channelLabel = (c: Application["channel"]) => (c ? (APPLICATION_CHANNEL.find((x) => x.value === c)?.label ?? c) : "");

export type NachweisRow = { app: Application; job: Job | undefined };

const day = (iso: string) => iso.slice(0, 10);

/** Verschickte Bewerbungen im Zeitraum (YYYY-MM-DD, beide inklusive), älteste zuerst. */
export function nachweisRows(apps: Application[], jobs: Job[], from: string, to: string): NachweisRow[] {
  const byId = new Map(jobs.map((j) => [j.id, j]));
  return apps
    .filter((a) => a.status !== "entwurf" && a.sent_at && day(a.sent_at) >= from && day(a.sent_at) <= to)
    .sort((a, b) => (a.sent_at! < b.sent_at! ? -1 : 1))
    .map((app) => ({ app, job: byId.get(app.job_id) }));
}

export function nachweisStats(rows: NachweisRow[]) {
  const s = (list: ApplicationStatus[]) => rows.filter((r) => list.includes(r.app.status)).length;
  return {
    total: rows.length,
    replies: s(["antwort", "interview", "angebot", "absage"]),
    interviews: s(["interview", "angebot"]),
    rejections: s(["absage"]),
    open: s(["gesendet"]),
  };
}

/** Standard-Zeitraum: ab der ersten verschickten Bewerbung (sonst 3 Monate zurück) bis heute. */
export function defaultRange(apps: Application[]) {
  const today = new Date().toISOString().slice(0, 10);
  const sent = apps.filter((a) => a.status !== "entwurf" && a.sent_at).map((a) => day(a.sent_at!));
  sent.sort();
  const from = sent.length ? sent[0] : new Date(Date.now() - 90 * 864e5).toISOString().slice(0, 10);
  // bis heute – oder bis zur letzten Bewerbung, falls ein Datum in der Zukunft eingetragen ist
  const last = sent[sent.length - 1];
  return { from, to: last && last > today ? last : today };
}

export const formatDay = (d: string | null | undefined) => (d ? new Date(`${d.slice(0, 10)}T12:00:00`).toLocaleDateString("de-DE", { day: "2-digit", month: "2-digit", year: "numeric" }) : "");
