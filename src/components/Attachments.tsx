"use client";

import { useState } from "react";
import { ArrowDown, ArrowUp, ExternalLink, FileText, Paperclip, Trash2, Upload } from "lucide-react";
import type { Doc, DocKind } from "@/lib/types";
import { DOC_KIND } from "@/lib/types";
import { orderBetween } from "@/lib/useTable";
import type { TableApi } from "@/lib/table";
import { formatSize, removeFile, signedUrl, sortDocs, uploadDocument } from "@/lib/documents";
import { Card, Empty, ErrorNote, IconButton, Input, SectionTitle, Select, Skeleton, Spinner, cx } from "@/components/ui";

const LANG = [
  { value: "", label: "DE + EN" },
  { value: "de", label: "nur DE" },
  { value: "en", label: "nur EN" },
];

/** Zeugnisse und Zertifikate, die in Bewerbungsmappen kommen. Liegen privat im Supabase Storage. */
export function Attachments({ table }: { table: TableApi<Doc> }) {
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [drag, setDrag] = useState(false);
  const docs = sortDocs(table.rows);

  const upload = async (files: FileList | File[]) => {
    setError(null);
    const list = Array.from(files);
    const added: Doc[] = [...docs];
    for (const [i, file] of list.entries()) {
      setBusy(`Lade hoch (${i + 1}/${list.length}): ${file.name}`);
      try {
        const row = await table.insert(await uploadDocument(file, added));
        if (row) added.push(row);
      } catch (e) {
        setError(e instanceof Error ? e.message : String(e));
      }
    }
    setBusy(null);
  };

  const move = (doc: Doc, dir: -1 | 1) => {
    const i = docs.findIndex((d) => d.id === doc.id);
    const j = i + dir;
    if (j < 0 || j >= docs.length) return;
    // zwischen den neuen Nachbarn einsortieren
    const before = dir === -1 ? docs[j - 1]?.sort_order : docs[j].sort_order;
    const after = dir === -1 ? docs[j].sort_order : docs[j + 1]?.sort_order;
    table.update(doc.id, { sort_order: orderBetween(before, after) });
  };

  const remove = async (doc: Doc) => {
    if (!confirm(`„${doc.title}“ löschen? Die Datei wird aus allen Bewerbungsmappen entfernt.`)) return;
    await removeFile(doc);
    table.remove(doc.id);
  };

  const open = async (doc: Doc) => {
    try {
      window.open(await signedUrl(doc), "_blank", "noopener");
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    }
  };

  const total = docs.filter((d) => d.include_default).length;

  return (
    <Card>
      <SectionTitle icon={Paperclip} count={docs.length}>
        Anlagen
      </SectionTitle>
      <p className="-mt-1 mb-3 text-meta text-muted">
        Zeugnisse und Zertifikate für deine Bewerbungsmappen. Privat gespeichert, nur du hast Zugriff. „Standard“ = kommt automatisch in jede Mappe ({total} gewählt); pro Bewerbung kannst du es noch ändern.
      </p>
      <ErrorNote error={error ?? table.error} />

      <label
        onDragOver={(e) => {
          e.preventDefault();
          setDrag(true);
        }}
        onDragLeave={() => setDrag(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDrag(false);
          if (!busy) upload(e.dataTransfer.files);
        }}
        className={cx(
          "mb-3 flex min-h-20 cursor-pointer flex-col items-center justify-center gap-1.5 rounded-card border border-dashed px-3 py-4 text-center text-body text-muted transition",
          drag ? "border-accent bg-accent-soft text-accent" : "border-border-strong hover:bg-surface-2",
        )}
      >
        {busy ? (
          <span className="inline-flex items-center gap-2">
            <Spinner /> {busy}
          </span>
        ) : (
          <>
            <Upload size={18} aria-hidden />
            <span>PDFs hierher ziehen oder klicken (mehrere gleichzeitig, max. 50 MB pro Datei)</span>
          </>
        )}
        <input
          type="file"
          accept="application/pdf"
          multiple
          className="sr-only"
          disabled={Boolean(busy)}
          onChange={(e) => {
            if (e.target.files) upload(e.target.files);
            e.target.value = "";
          }}
        />
      </label>

      {table.loading ? (
        <Skeleton rows={3} />
      ) : docs.length === 0 ? (
        <Empty icon={FileText} compact>
          Noch keine Anlagen. Arbeitszeugnis, Abschlüsse und Zertifikate hochladen.
        </Empty>
      ) : (
        <ul className="flex flex-col divide-y divide-border">
          {docs.map((d, i) => (
            <li key={d.id} className="flex flex-col gap-2 py-2.5 sm:flex-row sm:items-center">
              <div className="flex min-w-0 flex-1 items-center gap-2">
                <FileText size={16} className="shrink-0 text-muted" aria-hidden />
                <Input
                  defaultValue={d.title}
                  aria-label="Titel"
                  onBlur={(e) => e.target.value.trim() !== d.title && table.update(d.id, { title: e.target.value.trim() })}
                  className="h-8 min-w-0 flex-1"
                />
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <Select label="Art" value={d.kind} onChange={(v) => table.update(d.id, { kind: v as DocKind })} options={DOC_KIND.map((k) => ({ value: k.value, label: k.label }))} className="h-8" />
                <Select label="Sprache" value={d.language} onChange={(v) => table.update(d.id, { language: v as Doc["language"] })} options={LANG} className="h-8" />
                <label className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-control px-1.5 text-meta hover:bg-surface-2">
                  <input type="checkbox" checked={d.include_default} onChange={(e) => table.update(d.id, { include_default: e.target.checked })} className="accent-[var(--accent)]" />
                  Standard
                </label>
                <span className="w-24 text-meta tabular-nums text-muted">
                  {d.pages ? `${d.pages} S. · ` : ""}
                  {formatSize(d.size_bytes)}
                </span>
                <div className="flex items-center">
                  <IconButton icon={ArrowUp} label="Nach oben" size="sm" onClick={() => move(d, -1)} disabled={i === 0} />
                  <IconButton icon={ArrowDown} label="Nach unten" size="sm" onClick={() => move(d, 1)} disabled={i === docs.length - 1} />
                  <IconButton icon={ExternalLink} label="Öffnen" size="sm" onClick={() => open(d)} />
                  <IconButton icon={Trash2} label="Löschen" size="sm" tone="danger" onClick={() => remove(d)} />
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}
