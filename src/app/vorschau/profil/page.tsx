"use client";

import { useState } from "react";
import { notFound } from "next/navigation";
import type { Doc, Profile } from "@/lib/types";
import { useLocalTable } from "@/lib/table";
import { Attachments } from "@/components/Attachments";
import { ProfileView } from "@/components/views/ProfileView";

// Nur lokal: Profil-Ansicht mit erfundenen Beispieldaten, ohne Login (Sichtprüfung 390/1440 px, hell/dunkel).
const SAMPLE: Profile = {
  user_id: "demo",
  updated_at: "",
  full_name: "Alex Beispiel",
  headline: "Product Manager",
  summary: "Beispieltext für die Vorschau.",
  location: "Köln",
  email: "alex@example.com",
  phone: "",
  links: [{ label: "Portfolio", url: "https://example.com" }],
  languages: [{ language: "Deutsch", level: "Muttersprache" }, { language: "Englisch", level: "C1" }],
  skills: [
    { group: "Produktmanagement", items: ["Jira", "Figma", "Miro"] },
    { group: "KI & Automatisierung", items: ["Claude Code", "n8n (aktuell in Weiterbildung)"] },
  ],
  soft_skills: ["Kommunikation", "Analytisches Denken"],
  hobbies: ["Film", "Gaming"],
  experience: [
    { title: "Product Manager", company: "Beispiel GmbH", location: "Köln", start: "01/2022", end: "", bullets: ["Erster Punkt", "Zweiter Punkt mit etwas längerem Text, damit man den Umbruch sieht"] },
    { title: "Werkstudent", company: "Muster AG", location: "Düsseldorf", start: "03/2019", end: "12/2021", bullets: ["Ein Punkt"] },
  ],
  education: [{ degree: "M.Sc. Wirtschaftsinformatik", school: "Beispiel-Uni", location: "Essen", start: "10/2017", end: "09/2019", details: ["Schwerpunkt Daten"] }],
  learning: [
    { title: "KI Advanced – No Code", provider: "Beispiel-Akademie", status: "in Arbeit", notes: "Schwerpunkt n8n" },
    { title: "DaVinci Resolve", provider: "Beispiel-Akademie", status: "abgeschlossen", notes: "" },
  ],
  search: { roles: ["Forward Deployed AI PM", "AI PM"], industries: ["Film", "Gaming"], locations: ["Remote", "Köln"], target_companies: ["A24", "Magnific"] },
};

const D = { storage_path: "", file_name: "", created_at: "", updated_at: "" };
const DOCS: Doc[] = [
  { ...D, id: "d1", title: "Arbeitszeugnis Beispiel GmbH", kind: "zeugnis", language: "", include_default: true, size_bytes: 1_054_782, pages: 4, sort_order: 1000 },
  { ...D, id: "d2", title: "Masterzeugnis Deutsch", kind: "abschluss", language: "de", include_default: true, size_bytes: 3_973_650, pages: 12, sort_order: 2000 },
  { ...D, id: "d3", title: "Master degree certificate", kind: "abschluss", language: "en", include_default: true, size_bytes: 17_181_225, pages: 16, sort_order: 2010 },
  { ...D, id: "d4", title: "Abiturzeugnis", kind: "abschluss", language: "", include_default: false, size_bytes: 1_531_858, pages: 4, sort_order: 2020 },
  { ...D, id: "d5", title: "Product-Led Growth Certificate", kind: "zertifikat", language: "", include_default: true, size_bytes: 47_917, pages: 1, sort_order: 3000 },
];

export default function VorschauProfil() {
  if (process.env.NODE_ENV === "production") notFound();
  const [p, setP] = useState(SAMPLE);
  const docs = useLocalTable<Doc>(DOCS);
  return (
    <main className="mx-auto max-w-6xl p-4 md:p-8">
      <ProfileView profile={p} save={(patch) => setP((x) => ({ ...x, ...patch }))} onImport={() => alert("Import")} />
      <div className="mt-4">
        <Attachments table={docs} />
      </div>
    </main>
  );
}
