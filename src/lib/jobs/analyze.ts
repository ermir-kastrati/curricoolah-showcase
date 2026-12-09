"use client";

import { runAi } from "@/lib/ai/client";
import type { Job, JobAnalysis } from "@/lib/types";

type Extra = { description?: string; link_status?: Job["link_status"]; final_url?: string; profile_updated_at?: string };

/** Anzeige lesen + bewerten. Wirft AiError mit data.needText, wenn der Link nicht lesbar ist. */
export async function analyzeJob(input: { url?: string; text?: string; pdf?: string; jobId?: string }) {
  return runAi<JobAnalysis, Extra>("job_analyze", input);
}

/**
 * Ergebnis → Felder der Stelle. Bei einer neuen Stelle alles übernehmen; bei einer
 * bestehenden nur leere Felder füllen, damit eigene Korrekturen erhalten bleiben.
 */
export function toJobPatch(a: JobAnalysis, extra: Extra, existing?: Job): Partial<Job> {
  const keep = <K extends keyof Job>(k: K, v: Job[K]) => (existing && existing[k] ? existing[k] : v);
  return {
    title: keep("title", a.title),
    company: keep("company", a.company),
    location: keep("location", a.location),
    remote: keep("remote", a.remote),
    industry: keep("industry", a.industry),
    language: a.language,
    description: a.ad_text || extra.description || existing?.description || "",
    match_score: a.is_job_ad ? a.score : null,
    match: {
      summary: a.summary,
      reasons: a.reasons,
      gaps: a.gaps,
      must_haves: a.must_haves,
      country: a.country,
      skills: a.skills,
      scored_at: new Date().toISOString(),
      profile_updated_at: extra.profile_updated_at,
    },
    link_status: a.closed ? "tot" : (extra.link_status ?? existing?.link_status ?? "ungeprueft"),
  };
}

/** Farbe des Score-Pills: grün ab 80, Akzent ab 60, sonst gedämpft. */
export function scoreTone(score: number) {
  return score >= 80 ? "bg-posted-soft text-posted" : score >= 60 ? "bg-accent-soft text-accent" : "bg-surface-2 text-muted";
}

/** PDF-Datei → Base64 (ohne data:-Präfix). Max. 3 MB, wegen des Request-Limits bei Vercel. */
export function readPdf(file: File): Promise<string> {
  if (file.type !== "application/pdf") return Promise.reject(new Error("Bitte ein PDF wählen."));
  if (file.size > 3 * 1024 * 1024) return Promise.reject(new Error("Das PDF ist größer als 3 MB."));
  return new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(String(r.result).split(",")[1] ?? "");
    r.onerror = () => reject(new Error("Datei konnte nicht gelesen werden"));
    r.readAsDataURL(file);
  });
}

/**
 * Seitentitel → Titel + Firma, z. B. „Product Manager, WoW | Irvine, CA | Blizzard Entertainment | LinkedIn“
 * oder „(3) Senior PM – Firma | XING“. Ohne Trenner bleibt alles Titel.
 */
export function splitPageTitle(raw: string): { title: string; company: string } {
  const parts = raw
    .replace(/^\(\d+\)\s*/, "")
    .split(/\s+[|·]\s+/)
    .map((p) => p.trim())
    .filter((p) => p && !/^(linkedin|xing|stepstone|indeed|instaffo|jobs?)$/i.test(p));
  if (parts.length === 0) return { title: "", company: "" };
  if (parts.length === 1) return { title: parts[0].slice(0, 200), company: "" };
  return { title: parts[0].slice(0, 200), company: parts[parts.length - 1].slice(0, 200) };
}

/** Nur leere Felder einer bestehenden Stelle füllen (eigene Eingaben bleiben). */
export function fillEmpty(existing: Job, v: Partial<Job>): Partial<Job> {
  const out: Partial<Job> = {};
  for (const [k, val] of Object.entries(v) as [keyof Job, Job[keyof Job]][]) {
    if (val && !existing[k]) (out as Record<string, unknown>)[k] = val;
  }
  return out;
}
