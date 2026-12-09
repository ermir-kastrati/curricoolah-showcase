# curricoolah – Product Brief

Stand 10.11.2026 · Quelle: Claude Doc „Jobsuche All-in-one – Product Brief“

## Worum es geht

Eine Web-App, die die ganze Jobsuche an einem Ort bündelt: passende Stellen finden, Anschreiben und Lebenslauf pro Stelle anpassen, den Stand jeder Bewerbung verfolgen und sich auf Interviews vorbereiten. Dazu kommt meine eigene Website als öffentliches Aushängeschild.

**Name:** curricoolah (von curriculum vitae), bestätigt am 10.11.2026.

**Problem:** Jobsuche ist heute verstreut – Jobbörsen in mehreren Tabs, Anschreiben in Word, Status im Kopf oder in einer Tabelle, Antworten im Postfach. Niemand sieht, welche Bewerbungen funktionieren und warum.

**Warum Portfolio-Produkt Nr. 2:** Nach dem Spielfilmtyp Studio zeigt es einen zweiten, ganz anderen Anwendungsfall für KI: Matching, Textgenerierung mit harten Fakten-Regeln und ein Funnel mit messbaren Quoten. Und ich nutze es selbst für die Suche nach einer Rolle als Forward Deployed AI Product Manager.

## Nutzer

Erster und wichtigster Nutzer bin ich selbst. Ein-Personen-Tool mit Login, keine öffentliche Plattform.

| Wer | Was er braucht |
| --- | --- |
| Ich (Bewerber) | Weniger Suchzeit, bessere Bewerbungen, Klarheit über den Stand jeder Bewerbung |
| Recruiter / Hiring Manager | Meine Website: wer ich bin, meine Projekte, Kontakt, CV-Download |
| Interviewer im PM-Gespräch | Demo-Modus mit Beispieldaten + Case Study: Problem, Entscheidungen, KI-Einsatz, Kennzahlen |

## Suche: Rollen, Branchen, Orte

Traumjob: Forward Deployed AI PM in der Entertainment-Branche (Film, Gaming).

| Kriterium | Priorität 1 | Priorität 2 | Priorität 3 |
| --- | --- | --- | --- |
| Rolle | Forward Deployed AI PM | AI PM | Produktmanager allgemein |
| Branche | Film und Gaming | Social Media und Content Creation (Agenturen, Creator-Firmen) | andere |
| Ort | Remote | Hamburg, Berlin, Köln, München – je näher, desto besser | International: Europa, Nordamerika, Asien |

Bewerbungen auf Deutsch oder Englisch, je nach Sprache der Anzeige.

**Quellen:** LinkedIn, XING, Indeed, StepStone (über Job-Alerts, siehe Decision 003). Zusätzlich zu prüfen: Hitmarker, Work With Indies, GamesIndustry.biz Jobs, Crew United, Wellfound, Remote OK. Dazu meine gespeicherten Stellen (Google Doc, Chrome-Lesezeichen).

## Kernfunktionen

1. **Profil (Fundament):** Lebenslauf als strukturierte Daten – Stationen, Skills, Sprachen, Weiterbildung, Suchprioritäten. Einmal gepflegt, überall genutzt.
2. **Jobs finden:** Stellen aus Quellen laden, dazu per Link oder Copy-Paste. Claude bewertet jede Stelle gegen das Profil: Match-Score, passende Punkte, Lücken, Muss-Kriterien. Sortieren in Gemerkt / Bewerben / Aussortiert.
3. **Bewerbung bearbeiten:** Pro Stelle Anschreiben + angepasste CV-Version (DE oder EN). Nur Fakten aus dem Profil, fehlt etwas → ✏️. Editor, PDF-Export, gesendete Version speichern.
4. **Meine Website:** Profil, Projekte (Studio + curricoolah als Case Studies), CV-Download, Kontakt – aus demselben Profil. Keine Adresse, keine Telefonnummer.

## Weitere Funktionen

- **Bewerbungs-Tracker:** Entwurf → Gesendet → Antwort → Interview → Angebot / Absage, jeder Wechsel mit Datum.
- **Antworten:** Mails aus dem Bewerbungs-Postfach der richtigen Bewerbung zuordnen; Claude erkennt Absage, Einladung, Rückfrage; ich bestätige.
- **Analytics / Quoten:** Antwortquote, Interviewquote, Zeit bis Antwort – nach Quelle, Rolle, Match-Score, Anschreiben-Variante.
- **Benachrichtigungen:** neue Top-Matches, Antworten, Nachfass-Erinnerung, Interview-Termine.
- **Interview-Vorbereitung:** Briefing pro Interview, Übungsmodus mit Feedback.

## Nicht-Ziele (Version 1)

- Kein Auto-Bewerben – jede Bewerbung schicke ich bewusst ab.
- Kein Scraping von LinkedIn, StepStone & Co.
- Keine Plattform für andere Bewerber.
- Nicht im Studio: eigenes Repo, eigene Datenbank, eigenes Backlog.
- Kein Website-Baukasten.

## Technik

Next.js 16 + Supabase + Vercel + Claude API, wie das Studio. Eigenes Bewerbungs-Postfach (neue Gmail-Adresse, App liest nur). Datenschutz: alle persönlichen Daten nur in meinem Supabase-Projekt, RLS auf jeder Tabelle; Demo-Modus nur mit erfundenen Daten.

## Erfolgskriterien

| Kriterium | Messung | Ziel |
| --- | --- | --- |
| Ich nutze es wirklich | Alle Bewerbungen laufen über die App | 100 % |
| Zeit pro Bewerbung | Minuten von „gefunden“ bis „gesendet“ | ✏️ |
| Antwortquote | Antworten ÷ gesendete Bewerbungen | ✏️ |
| Interviewquote | Interviews ÷ gesendete Bewerbungen | ✏️ |
| KI-Qualität | Entwürfe mit wenigen Änderungen übernommen; null erfundene Fakten | ✏️ / 0 |
| Pitchbar | Demo-Modus, Case Study und Website live | ja |
