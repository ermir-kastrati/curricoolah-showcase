import { createHash } from "node:crypto";
import { createClient } from "@supabase/supabase-js";
import { z } from "zod";

// Tür für Automationen (Stellen-Scout in n8n, E26). Kein Login, sondern ein eigenes Token:
//   POST /api/import/jobs
//   Authorization: Bearer <token>
//   { "jobs": [ { title, company, score, … } ] }
// Die Datenbank-Funktion import_jobs prüft das Token (nur der Hash ist gespeichert),
// erkennt Dubletten und legt neue Stellen als "neu" an. Mehr darf diese Tür nicht.

const MustHave = z.object({ text: z.string().max(300), met: z.enum(["ja", "teilweise", "nein", "unklar"]) });
const Job = z.object({
  title: z.string().trim().min(1).max(200),
  company: z.string().trim().min(1).max(200),
  location: z.string().trim().max(200).default(""),
  url: z.union([z.literal(""), z.url({ protocol: /^https?$/ })]).default(""),
  /** woher die Stelle kommt: linkedin, xing, instaffo, standort, … */
  source: z.string().trim().max(40).default(""),
  industry: z.string().trim().max(60).default(""),
  /** Anzeigentext, falls vorhanden (für spätere Bewerbungen) */
  description: z.string().max(40_000).default(""),
  score: z.number().int().min(0).max(100),
  summary: z.string().max(1000).default(""),
  reasons: z.array(z.string().max(500)).max(10).default([]),
  gaps: z.array(z.string().max(500)).max(10).default([]),
  must_haves: z.array(MustHave).max(15).default([]),
});
const ImportBody = z.object({ jobs: z.array(Job).min(1).max(25) });

const json = (body: unknown, status: number) => Response.json(body, { status });

export async function POST(req: Request) {
  const token = (req.headers.get("authorization") ?? "").replace(/^Bearer\s+/i, "").trim();
  if (!token) return json({ error: "missing_token", message: "Authorization: Bearer <token> fehlt." }, 401);

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return json({ error: "invalid_json", message: "Body ist kein gültiges JSON." }, 400);
  }
  const parsed = ImportBody.safeParse(body);
  if (!parsed.success) {
    return json({ error: "invalid_payload", message: "Daten passen nicht zum Vertrag.", issues: z.flattenError(parsed.error) }, 400);
  }

  const db = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!, { auth: { persistSession: false } });
  const { data, error } = await db.rpc("import_jobs", {
    p_token_sha256: createHash("sha256").update(token).digest("hex"),
    p_jobs: parsed.data.jobs,
  });
  if (error) {
    if (error.message.includes("invalid_token")) return json({ error: "invalid_token", message: "Token unbekannt oder gesperrt." }, 401);
    return json({ error: "database_error", message: error.message }, 502);
  }
  return json(data, 200);
}

/** Lebenszeichen für den Error-Wächter / Generalprobe. */
export async function GET() {
  return json({ ok: true, endpoint: "POST /api/import/jobs", max_jobs: 25 }, 200);
}
