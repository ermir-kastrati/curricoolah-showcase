"use client";

import { useEffect, useState } from "react";
import type { Application, CvTemplate, Doc, Job, Profile } from "@/lib/types";
import { CV_TEMPLATE } from "@/lib/types";
import { placeholders } from "@/lib/applications";
import { formatSize, MAPPE_LIMIT, selectedDocs } from "@/lib/documents";
import { renderPages, type RenderedPage } from "@/lib/pdf";
import { CvDoc, LetterDoc } from "@/components/PrintDocs";

export type DocParam = "letter" | "cv" | "mappe" | "anlagen";
type Quality = "normal" | "klein";
const QUALITY: Record<Quality, { dpi: number; quality: number }> = { normal: { dpi: 130, quality: 0.72 }, klein: { dpi: 100, quality: 0.6 } };
// Grobe Schätzung für die Textseiten (Anschreiben + Lebenslauf inkl. Schrift)
const TEXT_PAGES_BYTES = 150 * 1024;

export function parseDoc(param: string | null): DocParam {
  return param === "cv" || param === "mappe" || param === "anlagen" ? param : "letter";
}

/**
 * A4-Druckansicht: Anschreiben, Lebenslauf, Mappe (beides + Anlagen) oder nur Anlagen.
 * Anlagen werden als komprimierte Bilder gerendert, damit ein einziges, kleines PDF entsteht.
 */
export function PrintView({
  doc,
  data,
  load,
  onTemplate,
}: {
  doc: DocParam;
  data: { app: Application; job: Job; profile: Profile; docs: Doc[] };
  /** lädt die PDF-Bytes einer Anlage */
  load: (d: Doc) => Promise<ArrayBuffer>;
  /** Lebenslauf-Vorlage umschalten (speichert an der Bewerbung) */
  onTemplate?: (t: CvTemplate) => void;
}) {
  const withScans = doc === "mappe" || doc === "anlagen";
  const [error, setError] = useState<string | null>(null);
  const [quality, setQuality] = useState<Quality>("normal");
  const [scans, setScans] = useState<{ doc: Doc; pages: RenderedPage[] }[] | null>(null);
  const [progress, setProgress] = useState({ done: 0, total: 0 });

  // Anlagen laden und als komprimierte Bilder rendern
  useEffect(() => {
    if (!data || !withScans) return;
    let cancelled = false;
    const chosen = selectedDocs(data.app, data.docs);
    const urls: string[] = [];
    (async () => {
      setScans(null);
      setProgress({ done: 0, total: chosen.reduce((n, d) => n + (d.pages || 1), 0) });
      const out: { doc: Doc; pages: RenderedPage[] }[] = [];
      try {
        for (const d of chosen) {
          const pages = await renderPages(await load(d), QUALITY[quality], () => !cancelled && setProgress((p) => ({ ...p, done: p.done + 1 })));
          urls.push(...pages.map((p) => p.url));
          if (cancelled) return;
          out.push({ doc: d, pages });
        }
        setScans(out);
      } catch (e) {
        if (!cancelled) setError(e instanceof Error ? e.message : String(e));
      }
    })();
    return () => {
      cancelled = true;
      urls.forEach((u) => URL.revokeObjectURL(u));
    };
  }, [data, withScans, quality, load]);

  if (error) return <p style={{ padding: 24 }}>{error}</p>;

  const { app, job, profile } = data;
  const en = app.language === "en";
  const chosen = selectedDocs(app, data.docs);
  const open = doc === "letter" || doc === "mappe" ? placeholders(app.cover_letter) : 0;
  const label = { letter: en ? "Cover Letter" : "Anschreiben", cv: en ? "CV" : "Lebenslauf", mappe: en ? "Application" : "Bewerbung", anlagen: en ? "Enclosures" : "Anlagen" }[doc];
  const name = `${profile.full_name} – ${label} – ${job.company}`;
  const ready = !withScans || scans !== null;
  const bytes = (scans ?? []).reduce((n, s) => n + s.pages.reduce((m, p) => m + p.bytes, 0), 0) + (doc === "mappe" ? TEXT_PAGES_BYTES : 0);
  const enclosures = [en ? "CV" : "Lebenslauf", ...chosen.map((d) => d.title)];

  return (
    <div className="druck">
      <style>{`
        @page { size: A4; margin: 16mm 18mm; }
        @page scan { size: A4; margin: 0; }
        html, body { background: #e9e6e1 !important; }
        .druck .bar { position: sticky; top: 0; display: flex; flex-wrap: wrap; gap: 12px; align-items: center; justify-content: center; padding: 10px; background: #1a1a1a; color: #fff; font: 13px system-ui; z-index: 10; }
        .druck .bar button { background: #8a5a3b; color: #fff; border: 0; border-radius: 8px; padding: 6px 14px; font-weight: 600; cursor: pointer; }
        .druck .bar button:disabled { opacity: .5; cursor: default; }
        .druck .bar select { background: #333; color: #fff; border: 1px solid #555; border-radius: 6px; padding: 4px 6px; }
        .druck .bar a { color: #ddd; }
        .druck .page { width: 210mm; min-height: 297mm; margin: 16px auto; padding: 16mm 18mm; background: #fff; color: #111; font: 10pt/1.45 var(--font-geist-sans), system-ui, sans-serif; box-shadow: 0 2px 16px rgba(0,0,0,.15); }
        .druck .scan { page: scan; width: 210mm; height: 297mm; margin: 16px auto; background: #fff; box-shadow: 0 2px 16px rgba(0,0,0,.15); display: flex; align-items: center; justify-content: center; }
        .druck .fit-warn { margin: 0 0 4mm; padding: 8px 12px; background: #fee2e2; color: #991b1b; font: 600 13px system-ui; border-radius: 8px; }
        .druck .scan img { width: 100%; height: 100%; object-fit: contain; display: block; }
        @media print {
          html, body { background: #fff !important; }
          .druck .bar, .druck .fit-warn { display: none !important; }
          .druck .page { width: auto; min-height: 0; margin: 0; padding: 0; box-shadow: none; }
          .druck .page + .page { break-before: page; }
          .druck .scan { margin: 0; box-shadow: none; break-before: page; }
        }
      `}</style>
      <div className="bar">
        <button disabled={!ready} onClick={() => { document.title = name; window.print(); }}>
          {ready ? "Drucken / als PDF speichern" : `Anlagen werden vorbereitet (${progress.done}/${progress.total} Seiten) …`}
        </button>
        {withScans && ready && (
          <span style={{ color: bytes > MAPPE_LIMIT ? "#fca5a5" : "#bbf7d0" }}>
            ≈ {formatSize(bytes)}
            {bytes > MAPPE_LIMIT && quality === "normal" ? " – über 5 MB, „kleiner“ wählen" : ""}
          </span>
        )}
        {(doc === "cv" || doc === "mappe") && onTemplate && (
          <select value={app.cv_template} onChange={(e) => onTemplate(e.target.value as CvTemplate)} aria-label="Lebenslauf-Vorlage">
            {CV_TEMPLATE.map((t) => (
              <option key={t.value} value={t.value}>
                Lebenslauf: {t.label}
              </option>
            ))}
          </select>
        )}
        {withScans && (
          <select value={quality} onChange={(e) => setQuality(e.target.value as Quality)} aria-label="Bildqualität der Anlagen">
            <option value="normal">Anlagen: normal</option>
            <option value="klein">Anlagen: kleiner</option>
          </select>
        )}
        {(doc === "letter" || doc === "cv") && <a href={`?doc=${doc === "cv" ? "letter" : "cv"}`}>{doc === "cv" ? "→ Anschreiben" : "→ Lebenslauf"}</a>}
        {open > 0 && <span style={{ color: "#fde68a" }}>Achtung: noch {open} ✏️-Platzhalter</span>}
        {withScans && chosen.length === 0 && <span style={{ color: "#fde68a" }}>Keine Anlagen gewählt</span>}
      </div>

      {(doc === "letter" || doc === "mappe") && (
        <div className="page">
          <LetterDoc app={app} job={job} profile={profile} enclosures={doc === "mappe" ? enclosures : undefined} />
        </div>
      )}
      {(doc === "cv" || doc === "mappe") && (
        <div className="page">
          <CvDoc cv={app.cv ?? profile} lang={app.language} template={app.cv_template} />
        </div>
      )}
      {scans?.map((s) =>
        s.pages.map((p, i) => (
          <div className="scan" key={`${s.doc.id}-${i}`}>
            {/* eslint-disable-next-line @next/next/no-img-element -- lokale Blob-URLs, kein Next-Image nötig */}
            <img src={p.url} alt={`${s.doc.title}, Seite ${i + 1}`} />
          </div>
        )),
      )}
    </div>
  );
}
