"use client";

import { useState } from "react";
import { notFound } from "next/navigation";
import type { Job } from "@/lib/types";
import { useLocalTable } from "@/lib/table";
import { JobsView } from "@/components/views/JobsView";

// Nur lokal: Jobs-Ansicht mit erfundenen Beispieldaten (Sichtprüfung). ?job=1 öffnet die Detailansicht.
const base: Omit<Job, "id" | "title" | "company"> = {
  location: "Berlin",
  remote: "hybrid",
  industry: "Gaming",
  url: "https://example.com/job",
  source: "link",
  language: "en",
  description: "Beispiel-Anzeigentext.\n\nRequirements:\n• 3+ years product management",
  status: "gemerkt",
  link_status: "ok",
  match_score: null,
  match: null,
  notes: "",
  saved_at: null,
  created_at: "2026-11-12T10:00:00Z",
  updated_at: "2026-11-12T10:00:00Z",
};
const SAMPLE: Job[] = [
  {
    ...base,
    id: "1",
    title: "Product Manager, AI Tools",
    company: "Beispiel Games",
    match_score: 78,
    match: {
      summary: "Gute fachliche Passung über PM-Erfahrung; Gaming-Branche passt zu den Wünschen.",
      reasons: ["4 Jahre Produktmanagement (Station Beispiel GmbH)", "Claude Code und API-Integrationen (Skills)"],
      gaps: ["Keine belegte Erfahrung mit Free-to-Play-Monetarisierung"],
      must_haves: [
        { text: "3+ years product management", met: "ja" },
        { text: "Experience with LLM products", met: "teilweise" },
        { text: "German C1", met: "ja" },
        { text: "Unity experience", met: "nein" },
      ],
      scored_at: "2026-11-12T10:00:00Z",
    },
  },
  { ...base, id: "2", title: "Senior Producer", company: "Studio Muster", industry: "Film", match_score: 52, match: { summary: "Machbar mit Lücken.", reasons: [], gaps: [], must_haves: [], scored_at: "2026-11-12T10:00:00Z" } },
  { ...base, id: "3", title: "Data Analyst", company: "Muster AG", industry: "Tech", link_status: "tot" },
  { ...base, id: "5", title: "Alte Stelle (aussortiert)", company: "Früher GmbH", industry: "Tech", status: "aussortiert" },
  { ...base, id: "4", title: "Creative Producer (AI)", company: "Beispiel Media", industry: "KI", link_status: "ungeprueft", match_score: 85, match: { summary: "Sehr gute Passung.", reasons: [], gaps: [], must_haves: [], scored_at: "2026-11-12T10:00:00Z" } },
];

export default function VorschauJobs() {
  if (process.env.NODE_ENV === "production") notFound();
  const table = useLocalTable(SAMPLE);
  const [openId, setOpenId] = useState<string | null>(typeof window !== "undefined" ? new URLSearchParams(window.location.search).get("job") : null);
  return (
    <main className="mx-auto max-w-6xl p-4 md:p-8">
      <JobsView table={table} openId={openId} onOpen={setOpenId} />
    </main>
  );
}
