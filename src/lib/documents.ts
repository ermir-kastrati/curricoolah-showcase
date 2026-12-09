"use client";

import { supabase } from "@/lib/supabase/client";
import type { Application, Doc, DocKind } from "@/lib/types";
import { pageCount } from "@/lib/pdf";

export const BUCKET = "anlagen";
export const MAX_UPLOAD = 50 * 1024 * 1024;
/** Viele Bewerbungsportale nehmen nur bis 5–10 MB an */
export const MAPPE_LIMIT = 5 * 1024 * 1024;

const KIND_RANK: Record<DocKind, number> = { zeugnis: 1, abschluss: 2, zertifikat: 3, sonstiges: 4 };

export function sortDocs(docs: Doc[]) {
  return [...docs].sort((a, b) => a.sort_order - b.sort_order);
}

/** Vorschlag aus dem Dateinamen – alles danach in der Liste änderbar. */
export function guessMeta(fileName: string): Pick<Doc, "title" | "kind" | "language" | "include_default"> {
  const title = fileName.replace(/\.pdf$/i, "").replace(/[_]+/g, " ").replace(/\s+/g, " ").trim();
  const n = title.toLowerCase();
  const kind: DocKind = /abitur|bachelor|master|degree|transcript|diplom|studium/.test(n)
    ? "abschluss"
    : /zeugnis|referenz|reference/.test(n)
      ? "zeugnis"
      : /zertifikat|certificate|certification|nachweis/.test(n)
        ? "zertifikat"
        : "sonstiges";
  const language = /englisch|english|degree certificate/.test(n) ? "en" : /deutsch|bescheinigung|masterzeugnis/.test(n) ? "de" : "";
  // Abitur, Leistungsübersicht inkl. nicht bestandener Prüfungen, Behörden- und Uralt-Nachweise nicht automatisch beilegen
  const skip = /abitur|bildungsgutschein|alle leistungen|office|nachweis|arbeitsamt|agentur/.test(n);
  return { title, kind, language, include_default: kind !== "sonstiges" && !skip };
}

export async function uploadDocument(file: File, existing: Doc[]): Promise<Partial<Doc>> {
  if (file.type !== "application/pdf" && !/\.pdf$/i.test(file.name)) throw new Error(`${file.name}: nur PDF-Dateien`);
  if (file.size > MAX_UPLOAD) throw new Error(`${file.name}: größer als 50 MB`);
  const db = supabase();
  const { data: auth } = await db.auth.getUser();
  if (!auth.user) throw new Error("Nicht eingeloggt");
  const buf = await file.arrayBuffer();
  const pages = await pageCount(buf).catch(() => 0);
  const path = `${auth.user.id}/${crypto.randomUUID()}.pdf`;
  const { error } = await db.storage.from(BUCKET).upload(path, file, { contentType: "application/pdf", upsert: false });
  if (error) throw new Error(`${file.name}: ${error.message}`);
  const meta = guessMeta(file.name);
  const sameKind = existing.filter((d) => d.kind === meta.kind).length;
  return { ...meta, storage_path: path, file_name: file.name, size_bytes: file.size, pages, sort_order: KIND_RANK[meta.kind] * 1000 + sameKind * 10 };
}

export async function removeFile(doc: Doc) {
  await supabase().storage.from(BUCKET).remove([doc.storage_path]);
}

export async function signedUrl(doc: Doc, seconds = 300) {
  const { data, error } = await supabase().storage.from(BUCKET).createSignedUrl(doc.storage_path, seconds);
  if (error || !data) throw new Error(error?.message ?? "Link konnte nicht erstellt werden");
  return data.signedUrl;
}

export async function downloadFile(doc: Doc) {
  const { data, error } = await supabase().storage.from(BUCKET).download(doc.storage_path);
  if (error || !data) throw new Error(`${doc.title}: ${error?.message ?? "nicht gefunden"}`);
  return data.arrayBuffer();
}

/** Welche Anlagen in diese Bewerbung gehören: eigene Auswahl oder Standard (passend zur Sprache). */
export function selectedDocs(app: Pick<Application, "attachments" | "language">, docs: Doc[]) {
  const sorted = sortDocs(docs);
  if (app.attachments) {
    const set = new Set(app.attachments);
    return sorted.filter((d) => set.has(d.id));
  }
  return sorted.filter((d) => d.include_default && (d.language === "" || d.language === app.language));
}

export function formatSize(bytes: number) {
  return bytes >= 1024 * 1024 ? `${(bytes / 1024 / 1024).toFixed(1).replace(".", ",")} MB` : `${Math.max(1, Math.round(bytes / 1024))} KB`;
}
