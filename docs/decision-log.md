# Decision Log

Jede Produkt- oder Technik-Entscheidung mit Grund. Neueste unten. Nächste Nummer: 011.

## 001 · Eigenes Produkt, nicht Teil des Studios (10.11.2026)
**Entscheidung:** curricoolah bekommt eigenes Repo, eigene Datenbank, eigenes Backlog.
**Warum:** Zweite Case Study fürs Portfolio mit eigenem Problem; das Studio bleibt fokussiert.

## 002 · Gleicher Stack wie das Studio (10.11.2026)
**Entscheidung:** Next.js 16 + Supabase + Vercel + Claude API, Muster aus dem Studio übernommen.
**Warum:** Gelerntes direkt weiternutzen; Zeit fließt in Produkt statt Setup.

## 003 · Jobbörsen über Job-Alert-Mails statt Scraping (10.11.2026)
**Entscheidung:** LinkedIn, XING, Indeed und StepStone schicken Job-Alerts in ein eigenes Bewerbungs-Postfach; die App liest dieses Postfach. Dazu offizielle APIs (Bundesagentur, Adzuna, Arbeitnow) und manuelles Einfügen.
**Warum:** Die großen Börsen bieten keine offene Such-Schnittstelle, Scraping verstößt gegen ihre Bedingungen. Das Postfach sammelt außerdem die Antworten (E8) – eine Quelle für beides.

## 004 · Profil als einzige Faktenquelle (10.11.2026)
**Entscheidung:** Ein strukturiertes Profil (aus dem Lebenslauf) speist Matching, Anschreiben, CV und Website. Claude erfindet nichts, Lücken werden ✏️.
**Warum:** Glaubwürdigkeit der Bewerbungen; CV und Website laufen nie auseinander.

## 005 · Kein Auto-Bewerben (10.11.2026)
**Entscheidung:** Die App sendet nie selbst. Jede Bewerbung schickt Ermir bewusst ab.
**Warum:** Qualität vor Masse; Kontrolle über jede Bewerbung.

## 006 · Alte Stellen importieren, tote Links markieren statt löschen (10.11.2026)
**Entscheidung:** Die 35 Stellen aus dem Google Doc „Jobsuche“ kommen als „Gemerkt“ in die App, mit Link-Status (16 tot, 1 ok, 18 ungeprüft). Chrome-Lesezeichen folgen per HTML-Export.
**Warum:** Auch abgelaufene Stellen zeigen, welche Firmen und Rollen Ermir anziehen – Signal für Match-Score und Wunschfirmen.

## 007 · Chrome-Lesezeichen: Stellen in die App, Quellen und Weiterbildung in die Einstellungen (12.11.2026)
**Entscheidung:** Aus den Ordnern „jobsuche“ und „job+weiterbildung“ kommen 81 neue Stellen als „Gemerkt“ (12 ok, 14 ungeprüft, 55 tot; 23 Dubletten zum Google Doc übersprungen). Karriereseiten ohne konkrete Stelle werden Wunschfirmen. Jobquellen (Games-Job-Sheets, game.de, 8Bit, BA-Vormerkungen, Portale), die Canva-CV-Vorlage und die Weiterbildungs-Lesezeichen liegen in `settings.data.bookmarks_import`, damit E2, E4 und E7 sie nutzen können.
**Warum:** Die Lesezeichen zeigen, wonach Ermir monatelang gesucht hat (KI-Kreativtools, Games-Produktion und -Daten, Musik, Film). Weiterbildung wird erst in E2 mit ihm bestätigt, nicht automatisch ins Profil geschrieben (Fakten-Regel).

## 008 · Lebenslauf einlesen: Vorschlag pro Bereich, nichts ohne Auswahl (12.11.2026)
**Entscheidung:** Claude liest das CV-PDF (strukturierte Ausgabe, nur Fakten aus dem PDF) und schlägt pro Bereich vor. Ermir hakt an, was übernommen wird. Kopf, Kontakt, Berufserfahrung und Studium **ersetzen**; Weiterbildung, Skills, Sprachen, Soft Skills und Hobbys **ergänzen** nur Neues. Leere Bereiche sind vorausgewählt. Jeder Lauf wird in `ai_runs` mit „übernommen ja/nein“ protokolliert.
**Warum:** Das Profil enthält inzwischen Angaben, die in keinem PDF stehen (n8n, Claude Code, MCP, cimdata-Kurse). Ein blindes Überschreiben würde sie löschen. Die Annahmequote ist später eine Kennzahl für die KI-Qualität (E15).

## 009 · Match-Score: ein Aufruf liest und bewertet, ehrlich statt freundlich (12.11.2026)
**Entscheidung:** Claude liest die Anzeige und bewertet sie im selben Aufruf (Score 0–100: etwa 60 % fachliche Passung, 40 % Wünsche wie Rolle, Branche, Ort, Wunschfirma; Gründe, Lücken, Muss-Kriterien mit ja/teilweise/nein/unklar). Jeder Grund nennt die Stelle im Profil, auf die er sich stützt; Weiterbildung „in Arbeit“ zählt höchstens als „teilweise“. Das Profil steht gecacht im System-Prompt (ca. 5 Cent pro Stelle). Der Server liest Anzeigen zuerst über schema.org-JobPosting, sonst den Seitentext; ist die Seite nicht lesbar (Login, JavaScript), fügt Ermir den Text ein. Der Merken-Knopf schickt dafür den Text der offenen Seite per postMessage mit.
**Warum:** Ein geschönter Score führt zu Massenbewerbungen auf unpassende Stellen (gegen Decision 005). Ein Aufruf statt zwei spart Zeit und Geld; der gespeicherte Anzeigentext erlaubt Neubewerten, auch wenn die Anzeige offline ist.

## 010 · Bewerben: ein Klick erzeugt Entwurf, nichts geht ohne Ermir raus (16.11.2026)
**Entscheidung:** „Bewerben“ an einer Stelle lässt Claude (Opus, effort high, ca. 60 s, ca. 17 Cent) Anschreiben und zugeschnittenen Lebenslauf in der Sprache der Anzeige schreiben und legt die Bewerbung als Entwurf an. Kontaktdaten setzt die App aus dem Profil, Claude bekommt sie nicht. Motivation, Firmenbezug, Gehalt, Eintritt bleiben ✏️-Platzhalter; im PDF gelb markiert, damit keiner mitgeschickt wird. Die Bewerbung speichert ihre eigene CV-Fassung (Profil bleibt unverändert). PDF über die Druckansicht des Browsers (A4), kein PDF-Server.
**Warum:** Geschwindigkeit ohne Qualitätsverlust: der Entwurf nimmt die Fleißarbeit ab, die persönlichen Teile schreibt Ermir selbst (Decision 004/005). Browserdruck statt PDF-Bibliothek hält die App schlank und funktioniert am Handy.

## 011 · Anlagen: privat im Storage, Mappe als ein PDF über den Browserdruck (19.11.2026)
**Entscheidung:** Zeugnisse und Zertifikate lädt Ermir im Profil hoch (Supabase Storage, privater Bucket `anlagen`, Ordner pro Nutzer, RLS; Metadaten in `documents`). Pro Anlage: Art, Sprache (DE+EN / nur DE / nur EN) und „Standard“. Jede Bewerbung nimmt die Standardauswahl in ihrer Sprache oder eine eigene Auswahl (`applications.attachments`). „Bewerbungsmappe“ druckt Anschreiben (mit Anlagenliste), Lebenslauf und Anlagen als ein PDF; die Scans rendert pdf.js im Browser als JPEG (130 dpi, wahlweise „kleiner“ mit 100 dpi), die geschätzte Dateigröße steht vor dem Drucken da, Warnung über 5 MB. Vorschläge beim Hochladen kommen aus dem Dateinamen (Abitur, Bildungsgutschein, Leistungsübersicht inkl. nicht bestandener Prüfungen sind nie Standard).
**Warum:** Viele Portale nehmen nur 5–10 MB, Ermirs Scans haben zusammen 40 MB (ein Masterzeugnis allein 17 MB). Browserdruck statt PDF-Server bleibt bei Decision 010; pdf.js wird nur auf der Druckseite und beim Hochladen geladen.

## 012 · Lebenslauf-Vorlagen: ATS als Standard, Modern wählbar (19.11.2026)
**Entscheidung:** Jede Bewerbung hat eine Lebenslauf-Vorlage (`applications.cv_template`, Standard `ats`). ATS folgt „Jake's Resume“: eine Spalte, keine Farben oder Tabellen, Standard-Überschriften (Berufserfahrung/Professional Experience, Ausbildung/Education, Weiterbildung/Training, Kenntnisse/Skills), pro Station „Titel | Datum“, darunter „Firma | Ort“, dann Stichpunkte; Sprachen und Stärken als Zeilen unter Kenntnisse. Echter Text im PDF, Lesereihenfolge geprüft. „Modern“ ist das bisherige Layout. Umschalten in der Bewerbung (Tab Lebenslauf) und in der Druckansicht; die Mappe nimmt die gewählte Vorlage. Kein eigener Projekte-Bereich: Ermirs Projekte stehen unter Berufserfahrung.
**Warum:** Viele Arbeitgeber lassen Lebensläufe zuerst von Bewerbermanagementsystemen (Workday, Greenhouse, SuccessFactors, Personio) auslesen; zweispaltige oder farbige Layouts werden dort oft falsch zerlegt.

## 013 · Bewerbungsübersicht zum Ausdrucken (30.11.2026)
**Entscheidung:** Unter Bewerbungen → „Bewerbungsübersicht“ entsteht eine A4-Übersicht (quer): Kennzahlen (verschickt, Rückmeldungen, Vorstellungsgespräche, Absagen, offen), Tabelle aller verschickten Bewerbungen im Zeitraum (Datum, Unternehmen, Stelle, Ort, Art, Ansprechperson, Ergebnis mit Datum) und optional die Weiterbildung aus dem Profil. Entwürfe zählen nicht. Bewerbungen bekommen dafür Art (Portal, E-Mail, LinkedIn, XING, initiativ, Post, persönlich, Empfehlung), Ansprechperson und „Antwort am“; das Sendedatum ist editierbar. Bewerbungen außerhalb von curricoolah lassen sich nachtragen (legt Stelle + Bewerbung an). Hinweise zeigen fehlende Angaben.
**Warum:** Ein Überblick über alle Bewerbungen eines Zeitraums wird immer wieder gebraucht (Beratung, Rückblick, eigene Auswertung). Die Daten stehen ohnehin in curricoolah – ein Klick statt Excel.

## 014 · Stellen-Scout: n8n schreibt über eine eigene Tür, nicht direkt in die Datenbank (02.12.2026)
**Entscheidung:** Der Stellen-Scout (E26, cimdata-Abschlussprojekt) läuft in der Kurs-n8n und legt Stellen über `POST /api/import/jobs` an. Zugang per eigenem Token (in der Datenbank nur als SHA-256-Hash in `import_tokens`, sperrbar). Die Datenbankfunktion `import_jobs` (security definer) prüft das Token, erkennt Dubletten (Link ohne Parameter oder Firma + Titel, auch aussortierte) und legt nur neue Stellen als „neu“ mit KI-Bewertung an (`source = scout:<plattform>`, Hinweis „Von KI bewertet (Stellen-Scout, n8n)“). Vertrag: höchstens 25 Stellen pro Aufruf, Pflicht Titel, Firma, Score 0–100.
**Warum:** Kein Datenbank-Generalschlüssel in einer fremden (Kurs-)n8n. Die Tür kann genau eine Sache, ist im Systembild als Naht mit Vertrag erklärbar und bleibt nach dem Kurs die Basis für E24/E27–E29.

## 015 · Bewerbung zweisprachig, Anschreiben hart auf eine Seite, Empfänger per Websuche (07.12.2026)
**Entscheidung:** Eine Bewerbung hat bis zu zwei Fassungen (Deutsch, Englisch). Die aktive Sprache steht wie bisher in `language` / `cover_letter` / `cv`, die andere in `applications.versions` – Umschalten tauscht beide, so bleiben PDF, Mappe und Nachweis unverändert. Fehlt die andere Fassung, überträgt Claude die aktuelle (inkl. eigener Änderungen) statt neu zu schreiben (`application_translate`). Beim „Bewerben“ wählt Ermir DE/EN (Standard: Sprache der Anzeige). Der Empfängerblock (`applications.recipient`) wird beim Erstellen per Websuche (Impressum/Karriereseite, Sonnet + `web_search`) gefüllt und ist editierbar. Im Brief steht „Ort, Datum“ mit der Stadt aus dem Profil, nie der Straße. Das Anschreiben inkl. Anlagen hat genau eine Seite: Prompt höchstens 230 Wörter, Editor warnt ab 300 Wörtern, die Druckansicht verkleinert Schrift/Zeilenabstand in zwei kleinen Stufen und warnt sichtbar, wenn es trotzdem nicht passt.
**Warum:** Die erste echte Bewerbung (n8n) brauchte beide Sprachen; die englische Fassung lief über eine Seite, im Brief stand die Straße statt der Stadt und die Firmenadresse fehlte – so wird keine Bewerbung ernst genommen. Ermirs Regeln: Anschreiben nie länger als eine Seite, Erfolge statt Aufzählungen, kein interner Fachjargon.
