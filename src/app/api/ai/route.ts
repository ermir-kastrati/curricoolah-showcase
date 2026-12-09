import Anthropic from "@anthropic-ai/sdk";
import { supabaseServer } from "@/lib/supabase/server";
import {
  ADDRESS_PROMPT,
  APPLICATION_SCHEMA,
  applicationPrompt,
  TRANSLATE_SCHEMA,
  translatePrompt,
  CV_EXTRACT_PROMPT,
  CV_SCHEMA,
  JOB_SCHEMA,
  jobPrompt,
} from "@/lib/ai/prompts";
import { fetchJobPage, linkStatus } from "@/lib/jobs/page";
import { profileText } from "@/lib/profileText";
import type { Application, Job, Profile } from "@/lib/types";

export const maxDuration = 300;

const MODEL = "claude-opus-5-5";
/** Adresssuche braucht kein Opus: Websuche + Abschreiben */
const ADDRESS_MODEL = "claude-sonnet-5-5";
const client = new Anthropic();
// Vercel nimmt höchstens ~4,5 MB pro Request; Base64 macht das PDF ein Drittel größer.
const MAX_PDF_BASE64 = 4_000_000;
// Unter dieser Länge ist es keine lesbare Anzeige (Login-Wand, JavaScript-Seite)
const MIN_AD_TEXT = 400;

/** Claude kennt das heutige Datum nicht – sonst hält es aktuelle Angaben für Tippfehler. */
const today = () => new Date().toLocaleDateString("de-DE", { day: "numeric", month: "long", year: "numeric", timeZone: "Europe/Berlin" });

type Kind = "profile_from_cv" | "job_analyze" | "application_draft" | "application_translate" | "company_address";
type Body = {
  kind: Kind;
  /** application_draft: gewünschte Sprache (sonst Sprache der Anzeige); application_translate: Zielsprache */
  lang?: "de" | "en";
  /** application_translate */
  appId?: string;
  pdf?: string;
  url?: string;
  text?: string;
  jobId?: string;
};

export async function POST(req: Request) {
  const db = await supabaseServer();
  const { data: auth } = await db.auth.getUser();
  if (!auth.user)
    return Response.json({ error: "Nicht eingeloggt" }, { status: 401 });
  if (!process.env.ANTHROPIC_API_KEY)
    return Response.json({ error: "ANTHROPIC_API_KEY fehlt" }, { status: 500 });

  const body = (await req.json()) as Body;

  let system: Anthropic.Beta.BetaTextBlockParam[];
  let content: Anthropic.Beta.BetaContentBlockParam[];
  let schema: Record<string, unknown>;
  let effort: "low" | "medium" | "high" = "medium";
  let extra: Record<string, unknown> = {};

  switch (body.kind) {
    case "profile_from_cv": {
      const pdf = (body.pdf ?? "")
        .replace(/^data:application\/pdf;base64,/, "")
        .replace(/\s/g, "");
      if (!pdf) return Response.json({ error: "Kein PDF" }, { status: 400 });
      if (pdf.length > MAX_PDF_BASE64)
        return Response.json(
          { error: "PDF ist zu groß (max. 3 MB)" },
          { status: 413 },
        );
      system = [{ type: "text", text: CV_EXTRACT_PROMPT }];
      content = [
        {
          type: "document",
          source: { type: "base64", media_type: "application/pdf", data: pdf },
        },
        { type: "text", text: "Übertrage diesen Lebenslauf in die Felder." },
      ];
      schema = CV_SCHEMA;
      break;
    }
    case "job_analyze": {
      const { data: profile } = await db
        .from("profiles")
        .select("*")
        .maybeSingle<Profile>();
      if (!profile)
        return Response.json(
          {
            error:
              "Erst ein Profil anlegen, sonst gibt es nichts zu vergleichen.",
          },
          { status: 400 },
        );
      const url = (body.url ?? "").trim();
      let text = (body.text ?? "").trim();
      let hint = "";
      // Anzeige als PDF: hochgeladen oder vom Link geladen → Claude liest das Dokument selbst
      let pdf = (body.pdf ?? "")
        .replace(/^data:application\/pdf;base64,/, "")
        .replace(/\s/g, "");
      if (pdf.length > MAX_PDF_BASE64)
        return Response.json(
          { error: "PDF ist zu groß (max. 3 MB)" },
          { status: 413 },
        );
      if (url) {
        const page = pdf ? null : await fetchJobPage(url);
        if (!page) {
          extra = { link_status: "ok" };
        } else {
          extra = { link_status: linkStatus(page), final_url: page.finalUrl };
          hint = page.closedHint;
          if (text.length < MIN_AD_TEXT && page.text.length >= MIN_AD_TEXT)
            text = page.text;
          // Tote Anzeige ohne eigenen Text: gar nicht erst an Claude schicken (kostet nichts)
          if (extra.link_status === "tot" && !(body.text ?? "").trim()) {
            return Response.json(
              { error: "Die Anzeige ist nicht mehr online.", ...extra },
              { status: 410 },
            );
          }
          // Seite nicht sicher als Anzeige erkennbar (JavaScript-Seite, Login-Wand): Text einfügen statt raten
          if (extra.link_status === "ungeprueft" && !(body.text ?? "").trim())
            text = "";
          if (page.pdfBase64) pdf = page.pdfBase64;
        }
      }
      if (text.length < MIN_AD_TEXT && !pdf) {
        return Response.json(
          {
            error:
              "Die Anzeige lässt sich nicht automatisch lesen (z. B. LinkedIn mit Login, Apple, TikTok). Kopier den Anzeigentext ins Textfeld oder lade die Anzeige als PDF hoch.",
            needText: true,
            ...extra,
          },
          { status: 422 },
        );
      }
      text = text.slice(0, 40_000);
      extra = { ...extra, description: text };
      // Profil im System-Prompt mit Cache-Marke: mehrere Bewertungen hintereinander lesen es aus dem Cache
      system = [
        {
          type: "text",
          text: jobPrompt(profileText(profile)),
          cache_control: { type: "ephemeral" },
        },
      ];
      content = [
        ...(pdf
          ? [
              {
                type: "document" as const,
                source: {
                  type: "base64" as const,
                  media_type: "application/pdf" as const,
                  data: pdf,
                },
              },
            ]
          : []),
        {
          type: "text",
          text: [
            `Heute ist der ${today()}.`,
            url && `Link: ${url}`,
            hint && `Hinweis vom Abruf: ${hint}`,
            pdf ? "Die Anzeige ist das PDF oben." : "",
            text && "Anzeige:",
            text,
          ]
            .filter(Boolean)
            .join("\n"),
        },
      ];
      schema = JOB_SCHEMA;
      extra = { ...extra, profile_updated_at: profile.updated_at };
      break;
    }
    case "application_draft": {
      const [{ data: profile }, { data: job }] = await Promise.all([
        db.from("profiles").select("*").maybeSingle<Profile>(),
        db.from("jobs").select("*").eq("id", body.jobId ?? "").maybeSingle<Job>(),
      ]);
      if (!profile) return Response.json({ error: "Erst ein Profil anlegen." }, { status: 400 });
      if (!job) return Response.json({ error: "Stelle nicht gefunden" }, { status: 404 });
      if (job.description.length < 200) return Response.json({ error: "Zu dieser Stelle fehlt der Anzeigentext. Erst bewerten (oder Text einfügen), dann bewerben.", needText: true }, { status: 422 });
      const lang = body.lang ?? (job.language === "en" ? "en" : "de");
      // Telefon/Adresse brauchen die Texte nicht; Kontaktblock setzt die App selbst
      const facts = { ...profile, phone: undefined, email: undefined, user_id: undefined, updated_at: undefined, search: undefined };
      system = [{ type: "text", text: applicationPrompt(JSON.stringify(facts), lang), cache_control: { type: "ephemeral" } }];
      const m = job.match;
      content = [
        {
          type: "text",
          text: [
            `Heute ist der ${today()}.`,
            `Stelle: ${job.title} bei ${job.company}${job.location ? ` (${job.location})` : ""}`,
            m && `Bewertung: ${job.match_score} – ${m.summary}`,
            m?.reasons.length && `Was passt:\n${m.reasons.map((r) => `- ${r}`).join("\n")}`,
            m?.gaps.length && `Lücken (nicht verschweigen, aber nicht in den Mittelpunkt stellen):\n${m.gaps.map((r) => `- ${r}`).join("\n")}`,
            "Anzeige:",
            job.description.slice(0, 30_000),
          ]
            .filter(Boolean)
            .join("\n\n"),
        },
      ];
      schema = APPLICATION_SCHEMA;
      effort = "high";
      extra = { language: lang };
      break;
    }
    case "application_translate": {
      const { data: app } = await db.from("applications").select("*").eq("id", body.appId ?? "").maybeSingle<Application>();
      if (!app || !app.cv) return Response.json({ error: "Bewerbung nicht gefunden" }, { status: 404 });
      const target = body.lang === "en" ? "en" : "de";
      if (target === app.language) return Response.json({ error: "Die Bewerbung ist schon in dieser Sprache." }, { status: 400 });
      const { phone: _p, email: _e, ...cv } = app.cv;
      void _p;
      void _e;
      system = [{ type: "text", text: translatePrompt(target) }];
      content = [{ type: "text", text: `ANSCHREIBEN:\n${app.cover_letter}\n\nLEBENSLAUF (JSON):\n${JSON.stringify(cv)}` }];
      schema = TRANSLATE_SCHEMA;
      effort = "low";
      extra = { language: target };
      body.jobId = app.job_id;
      break;
    }
    case "company_address":
      return companyAddress(db, body.jobId ?? "");
    default:
      return Response.json({ error: "Unbekannte Aktion" }, { status: 400 });
  }

  try {
    const response = await client.beta.messages.create({
      model: MODEL,
      max_tokens: 16000,
      betas: ["server-side-fallback-2026-07-01"],
      fallbacks: "default",
      system,
      messages: [{ role: "user", content }],
      output_config: { effort, format: { type: "json_schema", schema } },
    });
    if (response.stop_reason === "refusal") {
      return Response.json(
        { error: "Claude hat diese Anfrage abgelehnt." },
        { status: 422 },
      );
    }
    if (response.stop_reason === "max_tokens")
      throw new Error("Antwort abgeschnitten (max_tokens)");
    const text = response.content
      .filter((b): b is Anthropic.Beta.BetaTextBlock => b.type === "text")
      .map((b) => b.text)
      .join("");
    const result = JSON.parse(text);
    if (body.kind === "job_analyze")
      result.score = Math.max(0, Math.min(100, Math.round(result.score)));
    const { data: run } = await db
      .from("ai_runs")
      .insert({
        kind: body.kind,
        model: response.model,
        ref_id: body.jobId ?? null,
        output: result,
        input_tokens:
          response.usage.input_tokens +
          (response.usage.cache_read_input_tokens ?? 0) +
          (response.usage.cache_creation_input_tokens ?? 0),
        output_tokens: response.usage.output_tokens,
      })
      .select("id")
      .single();
    return Response.json({ result, runId: run?.id ?? null, ...extra });
  } catch (err) {
    // Fehlgeschlagene Läufe mitprotokollieren (Fehlerquote gehört zur KI-Qualität)
    await db
      .from("ai_runs")
      .insert({
        kind: body.kind,
        model: MODEL,
        ref_id: body.jobId ?? null,
        error: err instanceof Error ? err.message : String(err),
      });
    if (err instanceof Anthropic.AuthenticationError)
      return Response.json({ error: "API-Key ungültig" }, { status: 500 });
    if (err instanceof Anthropic.RateLimitError)
      return Response.json(
        { error: "Rate Limit, gleich nochmal versuchen" },
        { status: 429 },
      );
    if (err instanceof Anthropic.APIError)
      return Response.json(
        { error: `Claude API ${err.status}: ${err.message}` },
        { status: 502 },
      );
    return Response.json(
      { error: err instanceof Error ? err.message : "Unbekannter Fehler" },
      { status: 500 },
    );
  }
}

/** Markiert, ob ein KI-Ergebnis übernommen wurde (Akzeptanzrate = Qualitätsmetrik, E15). */
export async function PATCH(req: Request) {
  const db = await supabaseServer();
  const { runId, accepted } = (await req.json()) as {
    runId: string;
    accepted: boolean;
  };
  await db.from("ai_runs").update({ accepted }).eq("id", runId);
  return Response.json({ ok: true });
}

/**
 * Empfängeradresse fürs Anschreiben: Claude sucht im Web (Impressum, Karriereseite).
 * Eigener Weg ohne JSON-Schema, weil Websuche-Antworten Zitate enthalten.
 */
async function companyAddress(db: Awaited<ReturnType<typeof supabaseServer>>, jobId: string) {
  const { data: job } = await db.from("jobs").select("title, company, location, url, description").eq("id", jobId).maybeSingle<Pick<Job, "title" | "company" | "location" | "url" | "description">>();
  if (!job) return Response.json({ error: "Stelle nicht gefunden" }, { status: 404 });
  try {
    const response = await client.beta.messages.create({
      model: ADDRESS_MODEL,
      max_tokens: 4000,
      system: ADDRESS_PROMPT,
      tools: [{ type: "web_search_20260209", name: "web_search", max_uses: 4 }],
      messages: [
        {
          role: "user",
          content: [`Firma: ${job.company}`, `Stelle: ${job.title}`, job.location && `Ort laut Anzeige: ${job.location}`, job.url && `Anzeige: ${job.url}`, `Anfang der Anzeige:\n${job.description.slice(0, 3000)}`].filter(Boolean).join("\n"),
        },
      ],
    });
    const text = response.content
      .filter((b): b is Anthropic.Beta.BetaTextBlock => b.type === "text")
      .map((b) => b.text)
      .join("");
    const recipient = (text.match(/<adresse>([\s\S]*?)<\/adresse>/)?.[1] ?? "")
      .split("\n")
      .map((l) => l.trim())
      .filter((l) => l && !/^z\. ?Hd\. Name/i.test(l))
      .join("\n");
    const source = text.match(/<quelle>\s*(\S+?)\s*<\/quelle>/)?.[1] ?? "";
    const { data: run } = await db
      .from("ai_runs")
      .insert({
        kind: "company_address",
        model: response.model,
        ref_id: jobId,
        output: { recipient, source },
        input_tokens: response.usage.input_tokens + (response.usage.cache_read_input_tokens ?? 0) + (response.usage.cache_creation_input_tokens ?? 0),
        output_tokens: response.usage.output_tokens,
      })
      .select("id")
      .single();
    return Response.json({ result: { recipient: recipient || job.company, source }, runId: run?.id ?? null });
  } catch (err) {
    await db.from("ai_runs").insert({ kind: "company_address", model: ADDRESS_MODEL, ref_id: jobId, error: err instanceof Error ? err.message : String(err) });
    return Response.json({ error: `Adresssuche fehlgeschlagen: ${err instanceof Error ? err.message : String(err)}` }, { status: 502 });
  }
}
