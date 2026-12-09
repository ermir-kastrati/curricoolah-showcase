import "server-only";

// Liest eine Stellenanzeige serverseitig: erst schema.org-JobPosting (sauberste Quelle,
// liefern Greenhouse, Lever, Personio, LinkedIn-Gastansicht u. a.), sonst sichtbarer Text.
// Seiten, die nur per JavaScript rendern (Apple, TikTok), liefern zu wenig → Text einfügen.

const UA = "Mozilla/5.0 (Macintosh; Intel Mac OS X 14_0) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130 Safari/537.36";
const MAX_TEXT = 40_000;

export type PageResult = {
  ok: boolean;
  status: number;
  finalUrl: string;
  text: string;
  /** Hinweis, dass die Stelle offenbar nicht mehr offen ist */
  closedHint: string;
  /** schema.org-JobPosting gefunden (verlässliches Zeichen für eine echte, offene Anzeige) */
  structured: boolean;
  /** <title> der Seite, z. B. „404“ bei Ubisoft */
  title: string;
  /** PDF statt Webseite */
  pdf: boolean;
  /** das PDF selbst (Base64, max. 3 MB), damit Claude es lesen kann */
  pdfBase64?: string;
};

/** Link-Status aus dem Abruf: tot nur bei klaren Zeichen, sonst lieber „ungeprüft“. */
export function linkStatus(p: PageResult): "ok" | "tot" | "ungeprueft" {
  if ([404, 410].includes(p.status) || p.closedHint.startsWith("Seite meldet")) return "tot";
  if (/^\s*(404|not found|page not found|seite nicht gefunden)\b/i.test(p.title)) return "tot";
  if (p.pdf) return p.ok && p.pdfBase64 ? "ok" : "ungeprueft";
  if (!p.ok) return "ungeprueft";
  // Ein „abgelaufen“-Hinweis neben einer Anzeige: lieber von Hand prüfen als raten
  if (p.closedHint) return "ungeprueft";
  if (p.structured) return "ok";
  if (p.text.length > 1500) return "ok";
  return "ungeprueft";
}

function decode(s: string) {
  return s
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&#x27;|&apos;/g, "'")
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)))
    .replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16)));
}

export function htmlToText(html: string) {
  return decode(
    html
      .replace(/<(script|style|noscript|svg|template)[\s\S]*?<\/\1>/gi, " ")
      .replace(/<br\s*\/?>|<\/(p|div|li|h[1-6]|tr|section|article)>/gi, "\n")
      .replace(/<li[^>]*>/gi, "\n• ")
      .replace(/<[^>]+>/g, " "),
  )
    .replace(/[ \t ]+/g, " ")
    .replace(/^\s*•\s*$/gm, "")
    .replace(/\n\s*\n\s*/g, "\n\n")
    .trim();
}

function jobPosting(html: string): string {
  for (const m of html.matchAll(/<script[^>]*application\/ld\+json[^>]*>([\s\S]*?)<\/script>/gi)) {
    try {
      const data = JSON.parse(m[1]);
      const items = [data, ...(Array.isArray(data) ? data : []), ...(data["@graph"] ?? [])];
      const jp = items.find((x) => x && (x["@type"] === "JobPosting" || (Array.isArray(x["@type"]) && x["@type"].includes("JobPosting"))));
      if (!jp) continue;
      const org = jp.hiringOrganization?.name ?? "";
      const loc = [jp.jobLocation].flat().map((l) => l?.address && [l.address.addressLocality, l.address.addressCountry?.name ?? l.address.addressCountry].filter(Boolean).join(", ")).filter(Boolean).join(" | ");
      return [
        jp.title && `Titel: ${jp.title}`,
        org && `Firma: ${org}`,
        loc && `Ort: ${loc}`,
        jp.jobLocationType && `Arbeitsort-Typ: ${jp.jobLocationType}`,
        jp.employmentType && `Anstellung: ${[jp.employmentType].flat().join(", ")}`,
        jp.validThrough && `Gültig bis: ${jp.validThrough}`,
        "",
        htmlToText(String(jp.description ?? "")),
      ]
        .filter((x) => x !== false && x !== undefined)
        .join("\n");
    } catch {
      // kaputtes JSON-LD ignorieren
    }
  }
  return "";
}

function blocked(url: URL) {
  const h = url.hostname;
  return (
    !/^https?:$/.test(url.protocol) ||
    h === "localhost" ||
    h.endsWith(".local") ||
    h.endsWith(".internal") ||
    /^(127\.|10\.|192\.168\.|169\.254\.|172\.(1[6-9]|2\d|3[01])\.|0\.)/.test(h) ||
    h.startsWith("[")
  );
}

const CLOSED = /no longer (available|accepting)|position has been filled|this job is no longer|job (is )?closed|nicht mehr verfügbar|stelle ist nicht mehr|bereits besetzt|expired_jd|abgelaufen|"expired"|>\s*expired\s*</i;

export async function fetchJobPage(raw: string): Promise<PageResult> {
  let url: URL;
  try {
    url = new URL(raw.trim());
  } catch {
    return { ok: false, status: 0, finalUrl: raw, text: "", closedHint: "", structured: false, title: "", pdf: false };
  }
  if (blocked(url)) return { ok: false, status: 0, finalUrl: raw, text: "", closedHint: "", structured: false, title: "", pdf: false };
  try {
    const res = await fetch(url, {
      redirect: "follow",
      headers: { "user-agent": UA, "accept-language": "de,en;q=0.8", accept: "text/html,application/xhtml+xml" },
      signal: AbortSignal.timeout(15_000),
      cache: "no-store",
    });
    const finalUrl = res.url || url.toString();
    if ((res.headers.get("content-type") ?? "").includes("pdf")) {
      const buf = Buffer.from(await res.arrayBuffer());
      const pdfBase64 = res.ok && buf.length <= 3 * 1024 * 1024 ? buf.toString("base64") : undefined;
      return { ok: res.ok, status: res.status, finalUrl, text: "", closedHint: "", structured: false, title: "", pdf: true, pdfBase64 };
    }
    const html = (await res.text()).slice(0, 2_000_000);
    const title = decode((html.match(/<title[^>]*>([^<]*)/i) ?? [])[1] ?? "").trim();
    const jp = jobPosting(html);
    const text = (jp || htmlToText(html)).slice(0, MAX_TEXT);
    const closed = [404, 410].includes(res.status) || /error=true|expired/.test(new URL(finalUrl).search) ? "Seite meldet: nicht mehr verfügbar" : (html.match(CLOSED)?.[0] ?? "");
    return { ok: res.ok, status: res.status, finalUrl, text, closedHint: closed, structured: Boolean(jp), title, pdf: false };
  } catch {
    return { ok: false, status: 0, finalUrl: raw, text: "", closedHint: "", structured: false, title: "", pdf: false };
  }
}
