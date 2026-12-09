# curricoolah · Projektregeln für Claude

@AGENTS.md

All-in-one-Jobsuche für eine Person (Ermir): passende Stellen finden, Anschreiben und Lebenslauf pro Stelle, Bewerbungen verfolgen, Interviews vorbereiten – dazu seine Website. Portfolio-Produkt Nr. 2 nach dem Spielfilmtyp Studio. Kontext: `docs/product-brief.md`, Plan: `docs/roadmap.md` + GitHub Issues (Meilensteine Jetzt / Danach / Später), Entscheidungen: `docs/decision-log.md`.

## Stack

Next.js 16 (App Router, Cache Components) · React 19 · Supabase (Postgres, Auth, Realtime, RLS) · Tailwind 4 · Claude API (`claude-opus-5-5`) · Vercel (Push auf `main` = Deploy). Gleiches Fundament wie `~/spielfilmtyp-studio` – Muster von dort übernehmen statt neu erfinden.

## Architektur

- Seiten unter `src/app/(app)/**/page.tsx` laden Daten mit `useTable` (`src/lib/useTable.ts`) und reichen sie an Ansichten in `src/components/views/*View.tsx`, die eine `TableApi` bekommen (später auch mit Beispieldaten für den Demo-Modus, E13).
- Daten direkt aus dem Browser, abgesichert durch Row Level Security (`user_id = auth.uid()` auf jeder Tabelle). Kein eigener API-Layer für CRUD.
- Server-Code nur, wo ein Geheimnis gebraucht wird (Anthropic-Key, später Gmail).
- **KI-Aufrufe** laufen über `src/app/api/ai/route.ts`: neuer `kind` + Prompt und JSON-Schema in `src/lib/ai/prompts.ts`, Aufruf aus dem Browser mit `runAi` (`src/lib/ai/client.ts`). Jeder Lauf landet in `ai_runs` (Tokens, Fehler, „übernommen“ via `markAccepted`).
- **Vorschau ohne Login:** `/vorschau/*` rendert Ansichten mit erfundenen Beispieldaten, nur lokal (`next dev`). Für die Sichtprüfung auf 390 px: Headless Chrome per DevTools-Protokoll (`Emulation.setDeviceMetricsOverride`, `mobile: true`) oder den iframe-Trick, `--window-size` geht nie unter 500 px.
- **Anlagen** (Zeugnisse, Zertifikate) liegen im privaten Storage-Bucket `anlagen` unter `{user_id}/…`, Metadaten in `documents` (`src/lib/documents.ts`). PDFs rendern/zählen nur über `src/lib/pdf.ts` (pdf.js, lädt erst bei Bedarf).
- Das **Profil** (`profiles`, eine Zeile) ist die einzige Quelle für Fakten über Ermir: Match-Score, Anschreiben, CV und Website lesen alle daraus.

## Fakten-Regel (wichtigste Regel)

Claude erfindet in Anschreiben, CV, Website oder Interview-Antworten **nie** Erfahrung, Zahlen, Erfolge oder Motivation. Nur was im Profil steht. Fehlt etwas: `✏️`-Platzhalter. Weiterbildung (`profiles.learning`) wird nie als abgeschlossene Erfahrung ausgegeben. Adresse und Telefonnummer erscheinen nie auf der öffentlichen Website.

## Datenbank-Änderungen

- Neue Datei `supabase/migrations/NNNN_name.sql`, wiederholbar (`if not exists`, `drop policy if exists`), neue Tabellen mit `user_id default auth.uid()`, Policy `owner`, ggf. Trigger `touch`.
- Vorher lokal in PGlite testen (alle Migrationen der Reihe nach, zweimal).
- Claude spielt Migrationen über den Supabase-MCP ein, sobald Ermir den Merge freigibt – nur nach erfolgreichem PGlite-Test.
- Typen in `src/lib/types.ts` mitziehen.

## Sprache und Ton

Oberfläche komplett Deutsch, kurz und direkt, kein Marketing-Ton. Bewerbungen auf Deutsch oder Englisch – je nach Sprache der Anzeige.

## Fertig heißt

`npx tsc --noEmit`, `npm run lint`, `npm run build` grün; neue Ansichten auf 390 px und 1440 px, hell und dunkel geprüft; Decision Log bei Produktentscheidungen ergänzt; Issue verlinkt oder geschlossen.

## Git

- Commit-Autor: `ermir-kastrati` (früher videokojima-jpg; noreply-Adresse lokal gesetzt) – die Gmail-Adresse gehört zu einem anderen GitHub-Konto, Vercel lehnt Deploys damit ab.
- Größere Arbeiten auf Branch + Pull Request; Ermir gibt den Merge frei.
- Keine Geheimnisse und keine persönlichen Daten ins Repo: `.env.local` ist ignoriert, Lebenslauf und Importe liegen nur in Supabase.
