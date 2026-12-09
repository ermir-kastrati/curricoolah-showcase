"use client";

import { notFound } from "next/navigation";
import type { Application, Job, Profile } from "@/lib/types";
import { useLocalTable } from "@/lib/table";
import { NachweisView } from "@/components/views/NachweisView";
import { NachweisDoc } from "@/components/NachweisDoc";
import { nachweisRows } from "@/lib/nachweis";

// Nur lokal: Nachweis-Übersicht mit erfundenen Beispieldaten (Sichtprüfung 390/1440 px, hell/dunkel). ?doc=1 = nur das Druckdokument.
const PROFILE = {
  full_name: "Alex Beispiel",
  location: "Köln",
  email: "alex@example.com",
  learning: [
    { title: "KI Advanced – No Code", provider: "Beispiel-Akademie", status: "in Arbeit", notes: "Schwerpunkt n8n" },
    { title: "Videoproduktion und Videojournalismus", provider: "Beispiel-Akademie", status: "abgeschlossen", notes: "" },
  ],
} as unknown as Profile;

const J = (id: string, company: string, title: string, location: string, url = ""): Job => ({ id, company, title, location, url } as Job);
const JOBS: Job[] = [
  J("j1", "Beispiel Games GmbH", "Senior Product Manager LiveOps", "Berlin", "https://jobs.example.com/live-ops-pm"),
  J("j2", "Muster Media AG", "AI Product Manager (m/w/d)", "Köln / hybrid"),
  J("j3", "Demo Software SE", "Product Owner KI", "remote", "https://career.example.org/po-ki?ref=x"),
  J("j4", "Studio Nord", "Producer Games", "Hamburg"),
];
const A = (id: string, job_id: string, status: Application["status"], sent: string | null, channel: Application["channel"], contact = "", answer_at: string | null = null): Application =>
  ({ id, job_id, status, sent_at: sent ? `${sent}T12:00:00Z` : null, channel, contact, answer_at, created_at: "2026-11-01T10:00:00Z" } as Application);
const APPS: Application[] = [
  A("a1", "j1", "absage", "2026-12-02", "portal", "", "2026-12-15"),
  A("a2", "j2", "interview", "2026-12-09", "email", "Frau Muster (HR)", "2026-12-20"),
  A("a3", "j3", "gesendet", "2027-01-12", ""),
  A("a4", "j4", "entwurf", null, ""),
];

export default function VorschauNachweis() {
  if (process.env.NODE_ENV === "production") notFound();
  const apps = useLocalTable<Application>(APPS);
  const jobs = useLocalTable<Job>(JOBS);
  if (typeof window !== "undefined" && new URLSearchParams(window.location.search).get("doc"))
    return (
      <>
        <style>{`@page { size: A4 landscape; margin: 12mm 14mm; } html, body { background: #fff !important; }`}</style>
        <NachweisDoc rows={nachweisRows(APPS, JOBS, "2026-12-01", "2027-01-31")} profile={PROFILE} from="2026-12-01" to="2027-01-31" showLearning />
      </>
    );
  return (
    <main className="mx-auto max-w-6xl p-4 md:p-8">
      <NachweisView apps={apps} jobs={jobs} profile={PROFILE} />
    </main>
  );
}
