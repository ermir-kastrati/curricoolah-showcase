# Roadmap

Drei Phasen ohne feste Termine: zuerst bewerbe ich mich mit der App selbst, dann läuft die Suche automatisch und messbar, am Ende wird alles pitchbar. Jedes Epic ist ein GitHub-Issue im Meilenstein seiner Phase.

**Jetzt** – selbst nutzbar, Profil bis Bewerbung
→ *Gate 1: erste echte Bewerbung komplett über die App gesendet*
**Danach** – automatisieren und messen
→ *Gate 2: Alerts, Antworten und Quoten laufen ohne Handarbeit*
**Später** – pitchbar: Demo, Case Study, Evals

| Epic | Phase | Inhalt | KI |
| --- | --- | --- | --- |
| E1 Grundgerüst + Login | Jetzt | Repo, Next.js 16, Supabase-Schema mit Owner-Regeln, Vercel, CLAUDE.md, Decision Log; Import gespeicherter Stellen | – |
| E2 Profil aus Lebenslauf | Jetzt | CV-PDF hochladen, Claude füllt das Profil, ich prüfe und bearbeite; Suchprioritäten; Weiterbildung „in Arbeit“ | Daten aus dem PDF ziehen |
| E3 Jobs + Match-Score | Jetzt | Stelle per Link oder Text; Lesezeichen-Import; Merken per Lesezeichen-Button / iPhone-Teilen-Menü; Gemerkt / Bewerben / Aussortiert | Score, Gründe, Lücken, Sprache der Anzeige |
| E4 Anschreiben + CV | Jetzt | Entwurf pro Stelle, Editor, PDF-Export, gesendete Version speichern | Entwurf DE/EN, nur Profil-Fakten, ✏️ |
| E5 Bewerbungs-Tracker | Jetzt | Status mit Datum, Nachfass-Datum, Notizen | – |
| E20 Aufgaben & Merkzettel | Jetzt | To-dos und Notizen wie im Studio, auf „Heute“ sichtbar | – |
| E21 Anlagen & Bewerbungsmappe | Jetzt | Zeugnisse/Zertifikate hochladen, pro Bewerbung wählen, Mappe als ein komprimiertes PDF | – |
| E22 Lebenslauf-Vorlagen (ATS) | Jetzt | ATS-Vorlage als Standard, Modern wählbar; später Stichwort-Abgleich und Varianten je Richtung | – |
| E23 Bewerbungsübersicht | Jetzt | Übersicht aller Bewerbungen (A4 quer, Kennzahlen, Bewerbungen, Weiterbildung), Bewerbungen nachtragen | – |
| E24 Plattform-Inbox | Jetzt | Nachrichten von LinkedIn, XING, Instaffo per Benachrichtigungs-Mail in curricoolah (#37) | E7 Gmail-Anbindung (#7) |
| E25 Fokus auf Heute | Jetzt | Wochenziel, nächster Schritt (beste Stelle), Warnung ab 5 aktuellen Stellen (#38) | – |
| E26 Stellen-Scout (Kursprojekt) | Jetzt | n8n: Job-Alert-Mails → KI-Extraktion + KI-Bewertung → Score ≥ 60 in curricoolah „Neu“; Präsentation 04.12. (#39) | Import-Endpunkt |
| E27 Standort-Aufträge | Danach | Wiederholbare Suche pro Ort (Wien, MG Nordpark, Thailand/Singapur) in denselben Kern (#40) | E26 |
| E28 Wunschfirmen-Check | Danach | Neue Stellen bei Wunschfirmen über öffentliche Job-Feeds (Ashby, Greenhouse, Lever …) (#41) | E26 |
| E29 Gamescom-Fotos | Danach | Firmennamen aus Messe-Fotos lesen, bestätigen, nach Stellen suchen (#42) | E26, E28 |
| E30 Recherche-Station | Danach | Stellen-Scout: Claude recherchiert Firma + Anzeige per Websuche, Steckbrief geht in die Bewertung (#44) | E26 |
| E6 Website v1 | Jetzt | Eine Seite aus dem Profil: über mich, Projekte, CV, Kontakt | – |
| E7 Postfach + Job-Alerts | Danach | Eigene Gmail-Adresse; Alerts von LinkedIn, XING, Indeed, StepStone; APIs Bundesagentur, Adzuna, Arbeitnow; Abholen und Weiterleiten per n8n (Ermirs Weiterbildung „KI Advanced – No Code“) | Stellen aus Alert-Mails auslesen |
| E8 Antworten zuordnen | Danach | Mail der richtigen Bewerbung zuordnen, Status-Vorschlag bestätigen | Absage / Einladung / Rückfrage erkennen |
| E9 Analytics + Quoten | Danach | Funnel; Quoten nach Quelle, Rolle, Score, Variante | Auswertung in Worten |
| E10 Benachrichtigungen | Danach | Top-Matches, Antworten, Nachfassen, Termine per Mail oder Push | – |
| E11 Interview-Vorbereitung | Danach | Briefing pro Interview, Übungsmodus mit Feedback | Fragen, Beispiele aus dem Profil, Feedback |
| E12 MCP für Claude Code | Danach | App aus Claude Code bedienen, wie beim Studio | – |
| E19 Jobportale anbinden | Danach | Offene APIs (BA, Adzuna, Arbeitnow, Remote-Feeds), Wunschfirmen-Watcher über ATS-Feeds, Datenexporte LinkedIn/XING, Alerts über das Postfach | Stellen aus Mails und Feeds lesen |
| E18 Ähnliche Stellen vorschlagen | Danach | Aus Stellen mit hohem Score verwandte Jobtitel, Firmen und Suchbegriffe ableiten, Treffer direkt bewerten | Muster erkennen, Suchbegriffe vorschlagen |
| E17 Job-Landkarte + Skill-Abgleich | Danach | Alle Stellen nach Rolle, Branche, Land, Remote; meistgefragte Skills × Abdeckung → Stärken und Lücken | Skills zusammenführen, Auswertung in Worten |
| E13 Demo-Modus | Später | Beispieldaten, öffentlich klickbar | – |
| E14 Case Study | Später | Problem, Entscheidungen, KI-Einsatz, Kennzahlen; auf der Website | – |
| E15 Eval-Set für KI-Qualität | Später | Match-Score gegen echte Antworten, Entwürfe auf erfundene Fakten prüfen | Bewertung |
| E16 Nischen-Börsen + Domain | Später | Hitmarker, Crew United & Co.; eigene Domain | – |
