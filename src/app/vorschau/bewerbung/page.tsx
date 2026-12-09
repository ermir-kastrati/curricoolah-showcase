"use client";

import { useState } from "react";
import { notFound } from "next/navigation";
import type { Application, Doc, Job, Profile } from "@/lib/types";
import { ApplicationView } from "@/components/views/ApplicationView";
import { CvDoc, LetterDoc } from "@/components/PrintDocs";
import { PrintView } from "@/components/PrintView";

// Nur lokal: Bewerbung + Druckansichten mit erfundenen Daten. ?doc=cv|letter|mappe|anlagen zeigt die Druckansicht.
const CV: Profile = {
  user_id: "demo",
  updated_at: "",
  full_name: "Alex Beispiel",
  headline: "Product Manager | KI-Workflows & Plattformprodukte",
  summary: "Product Manager mit vier Jahren Produktverantwortung für eine Plattform mit tausenden Kunden. Beispieltext für die Vorschau.",
  location: "Musterweg 3, 41061 Mönchengladbach",
  email: "alex@example.com",
  phone: "+49 170 0000000",
  links: [{ label: "Portfolio", url: "https://example.com" }],
  languages: [{ language: "Deutsch", level: "Muttersprache" }, { language: "Englisch", level: "verhandlungssicher" }],
  skills: [
    { group: "Produktmanagement", items: ["Jira", "Figma", "Miro"] },
    { group: "KI & Automatisierung", items: ["Claude Code", "Claude API", "n8n (in Weiterbildung)"] },
  ],
  soft_skills: ["Kommunikation", "Analytisches Denken", "Eigeninitiative"],
  hobbies: [],
  experience: [
    { title: "Product Manager", company: "Beispiel GmbH", location: "Köln", start: "10/2021", end: "09/2025", bullets: ["End-to-End-Produktverantwortung: Backlog, Roadmap, Go-to-Market", "Stakeholder-Management mit Vertrieb, Entwicklung und Design", "Einführung eines nutzungsbasierten Lizenzmodells"] },
    { title: "Junior Growth Engineer", company: "Muster AG", location: "Bonn", start: "08/2019", end: "09/2021", bullets: ["Automatisierung interner Sales-Workflows"] },
  ],
  education: [{ degree: "M.Sc. Wirtschaftsinformatik", school: "Beispiel-Universität", location: "Essen", start: "10/2017", end: "09/2019", details: ["Schwerpunkt agiles IT-Projektmanagement"] }],
  learning: [
    { title: "KI Advanced – No Code", provider: "Beispiel-Akademie", status: "in Arbeit", notes: "" },
    { title: "KI Manager & digitale Transformation", provider: "Beispiel-Akademie", status: "abgeschlossen", notes: "2026" },
  ],
  search: {},
};
const JOB = { id: "j1", title: "Product Owner KI (m/w/d)", company: "Beispiel Versicherung", location: "Köln", url: "https://example.com", match_score: 72 } as Job;
const APP: Application = {
  id: "a1",
  job_id: "j1",
  status: "entwurf",
  language: "de",
  cover_letter:
    "Bewerbung als Product Owner KI (m/w/d)\n\nSehr geehrte Damen und Herren,\n\nKI-Anwendungsfälle priorisieren und zwischen IT und Fachbereichen vermitteln: An genau dieser Schnittstelle habe ich in den letzten vier Jahren gearbeitet. ✏️ [Warum dich die Rolle persönlich reizt]\n\nBei der Beispiel GmbH hatte ich die End-to-End-Produktverantwortung für eine Plattform mit tausenden Kunden.\n\nIn einem Gespräch zeige ich Ihnen gern, wie ich KI-Produkte vom Use Case bis zum Release steuern würde.\n\nMit freundlichen Grüßen\nAlex Beispiel",
  cv: CV,
  variant: "v1",
  versions: {},
  recipient: "Beispiel Versicherung AG\nMusterstraße 1\n50667 Köln",
  sent_at: null,
  follow_up_at: null,
  notes: "Vor dem Absenden:\n• Ansprechperson recherchieren",
  attachments: null,
  cv_template: "ats",
  channel: "",
  contact: "",
  answer_at: null,
  created_at: "2026-11-16T10:00:00Z",
  updated_at: "2026-11-16T10:00:00Z",
};

const BASE_DOC = { storage_path: "", file_name: "beispiel-anlage.pdf", size_bytes: 300000, pages: 2, created_at: "", updated_at: "" };
const DOCS: Doc[] = [
  { ...BASE_DOC, id: "d1", title: "Arbeitszeugnis Beispiel GmbH", kind: "zeugnis", language: "", include_default: true, sort_order: 1000 },
  { ...BASE_DOC, id: "d2", title: "Masterzeugnis", kind: "abschluss", language: "de", include_default: true, sort_order: 2000 },
  { ...BASE_DOC, id: "d3", title: "Master degree certificate", kind: "abschluss", language: "en", include_default: true, sort_order: 2010 },
  { ...BASE_DOC, id: "d4", title: "Abiturzeugnis", kind: "abschluss", language: "", include_default: false, sort_order: 2020 },
];
// Synthetische Beispiel-Anlage (kein echtes Dokument)
const loadSample = () => fetch("/vorschau/beispiel-anlage.pdf").then((r) => r.arrayBuffer());

export default function VorschauBewerbung() {
  if (process.env.NODE_ENV === "production") notFound();
  const [app, setApp] = useState(APP);
  const params = typeof window !== "undefined" ? new URLSearchParams(window.location.search) : null;
  const doc = params?.get("doc") ?? null;
  const tpl = params?.get("tpl");
  // ?long=1: überlanges Anschreiben, um die Ein-Seiten-Regel zu prüfen
  if (params?.get("long") && app.cover_letter.length < 3000) setTimeout(() => setApp((x) => ({ ...x, cover_letter: x.cover_letter.replace(/\n\n(Bei der)/, (m) => "\n\n" + "Langer Absatz zum Testen der Seitenlänge mit vielen Wörtern, die nur dazu da sind, den Brief über eine Seite hinaus zu verlängern. ".repeat(14) + "\n\n" + m.trim()) })));
  if (doc === "mappe" || doc === "anlagen" || doc === "cv")
    return <PrintView doc={doc} data={{ app: tpl === "modern" ? { ...app, cv_template: "modern" } : app, job: JOB, profile: CV, docs: DOCS }} load={loadSample} onTemplate={(cv_template) => setApp((a) => ({ ...a, cv_template }))} />;
  if (doc)
    return (
      <div style={{ background: "#e9e6e1", padding: 16 }}>
        <div style={{ width: "210mm", minHeight: "297mm", margin: "0 auto", padding: "16mm 18mm", background: "#fff", color: "#111", font: "10pt/1.45 var(--font-geist-sans), system-ui" }}>
          {doc === "cv" ? <CvDoc cv={CV} lang="de" /> : <LetterDoc app={app} job={JOB} profile={CV} />}
        </div>
      </div>
    );
  return (
    <main className="mx-auto max-w-6xl p-4 md:p-8">
      <ApplicationView app={app} job={JOB} docs={DOCS} save={(p) => setApp((a) => ({ ...a, ...p }))} onRegenerate={async () => {}} onDelete={() => alert("Löschen (Vorschau)")} />
    </main>
  );
}
