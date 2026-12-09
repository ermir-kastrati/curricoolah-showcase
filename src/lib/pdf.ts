"use client";

// pdf.js nur im Browser und erst bei Bedarf laden (≈1 MB)
type PdfJs = typeof import("pdfjs-dist");
let lib: Promise<PdfJs> | null = null;

function pdfjs() {
  if (!lib) {
    lib = import("pdfjs-dist").then((m) => {
      m.GlobalWorkerOptions.workerSrc = new URL("pdfjs-dist/build/pdf.worker.min.mjs", import.meta.url).toString();
      return m;
    });
  }
  return lib;
}

export async function pageCount(data: ArrayBuffer) {
  const { getDocument } = await pdfjs();
  const doc = await getDocument({ data: new Uint8Array(data.slice(0)) }).promise;
  const n = doc.numPages;
  await doc.destroy();
  return n;
}

export type RenderedPage = { url: string; bytes: number; landscape: boolean };

/**
 * Rendert jede Seite als JPEG. Scans von 1–2 MB pro Seite werden so zu ~100–200 KB,
 * damit die Bewerbungsmappe unter den Upload-Grenzen der Portale bleibt.
 */
export async function renderPages(data: ArrayBuffer, { dpi = 130, quality = 0.72 } = {}, onPage?: () => void): Promise<RenderedPage[]> {
  const { getDocument } = await pdfjs();
  const doc = await getDocument({ data: new Uint8Array(data) }).promise;
  const out: RenderedPage[] = [];
  for (let i = 1; i <= doc.numPages; i++) {
    const page = await doc.getPage(i);
    const viewport = page.getViewport({ scale: dpi / 72 });
    const canvas = document.createElement("canvas");
    canvas.width = Math.ceil(viewport.width);
    canvas.height = Math.ceil(viewport.height);
    const ctx = canvas.getContext("2d")!;
    ctx.fillStyle = "#fff";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    await page.render({ canvasContext: ctx, viewport }).promise;
    const blob = await new Promise<Blob>((resolve, reject) => canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("Seite konnte nicht gerendert werden"))), "image/jpeg", quality));
    out.push({ url: URL.createObjectURL(blob), bytes: blob.size, landscape: viewport.width > viewport.height });
    page.cleanup();
    onPage?.();
  }
  await doc.destroy();
  return out;
}
