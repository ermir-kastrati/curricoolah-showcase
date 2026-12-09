"use client";

import { FileUp, X } from "lucide-react";
import { readPdf } from "@/lib/jobs/analyze";
import { IconButton } from "@/components/ui";

export type PickedPdf = { name: string; data: string };

/** Kleiner Knopf „PDF hochladen“ für Anzeigen, die nur als PDF existieren. */
export function PdfPick({ value, onChange, onError }: { value: PickedPdf | null; onChange: (v: PickedPdf | null) => void; onError: (msg: string) => void }) {
  if (value)
    return (
      <span className="inline-flex h-8 max-w-full items-center gap-1 rounded-full bg-accent-soft pl-3 text-meta text-accent">
        <span className="truncate">{value.name}</span>
        <IconButton icon={X} label="PDF entfernen" size="sm" onClick={() => onChange(null)} />
      </span>
    );
  return (
    <label className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-full border border-border px-3 text-meta text-muted transition hover:border-border-strong hover:text-text">
      <FileUp size={14} aria-hidden />
      Anzeige als PDF
      <input
        type="file"
        accept="application/pdf"
        className="sr-only"
        onChange={async (e) => {
          const file = e.target.files?.[0];
          e.target.value = "";
          if (!file) return;
          try {
            onChange({ name: file.name, data: await readPdf(file) });
          } catch (err) {
            onError(err instanceof Error ? err.message : String(err));
          }
        }}
      />
    </label>
  );
}
