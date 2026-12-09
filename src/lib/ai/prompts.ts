import "server-only";

// System-Prompts der KI-Funktionen. Oberste Regel überall: nur Fakten aus der Quelle,
// nichts erfinden, Lücken bleiben leer (siehe CLAUDE.md → Fakten-Regel).

export const CV_EXTRACT_PROMPT = `Du liest einen Lebenslauf (PDF) und überträgst ihn in strukturierte Felder für curricoolah, das Bewerbungs-Tool seines Besitzers.

Regeln:
- Nur was im PDF steht. Nichts ergänzen, nichts schönen, nichts schlussfolgern. Fehlt eine Angabe, bleibt das Feld leer ("" oder []).
- Formulierungen und Sprache des Lebenslaufs übernehmen, nicht übersetzen und nicht umformulieren. Aufzählungspunkte einzeln und wörtlich.
- Datumsangaben so, wie sie im PDF stehen (meist MM/JJJJ). Laufende Stationen: end = "".
- skills: nach den Gruppen oder Überschriften des Lebenslaufs; ohne Gruppen eine Gruppe "Tools".
- learning: Weiterbildungen, Kurse, Zertifikate. status "abgeschlossen", wenn das PDF ein Ende oder einen Abschluss nennt, sonst "in Arbeit". Weiterbildung nie in experience eintragen.
- education: Studium, Ausbildung, Auslandssemester; details = Schwerpunkte, Abschlussarbeit, Note, wenn genannt.
- summary: nur ein Profiltext, der wörtlich im PDF steht; sonst "".
- links: nur URLs oder Profile, die im PDF stehen.`;

const str = { type: "string" } as const;
const strArr = { type: "array", items: str } as const;
const obj = (props: Record<string, unknown>) => ({
  type: "object",
  additionalProperties: false,
  required: Object.keys(props),
  properties: props,
});

export const CV_SCHEMA = obj({
  full_name: str,
  headline: str,
  summary: str,
  location: str,
  email: str,
  phone: str,
  links: { type: "array", items: obj({ label: str, url: str }) },
  languages: { type: "array", items: obj({ language: str, level: str }) },
  skills: { type: "array", items: obj({ group: str, items: strArr }) },
  soft_skills: strArr,
  hobbies: strArr,
  experience: { type: "array", items: obj({ title: str, company: str, location: str, start: str, end: str, bullets: strArr }) },
  education: { type: "array", items: obj({ degree: str, school: str, location: str, start: str, end: str, details: strArr }) },
  learning: { type: "array", items: obj({ title: str, provider: str, status: { type: "string", enum: ["in Arbeit", "abgeschlossen"] }, notes: str }) },
});

// ---------------------------------------------------------------------------
// Stellenanzeige lesen + gegen das Profil bewerten (E3)
// ---------------------------------------------------------------------------

export const JOB_INDUSTRIES = ["Film", "Gaming", "Social Media", "Musik", "KI", "Tech", ""] as const;

export function jobPrompt(profileText: string) {
  return `Du liest Stellenanzeigen für curricoolah, das Bewerbungs-Tool von Ermir, und bewertest, wie gut eine Stelle zu ihm passt.

Teil 1 – Anzeige lesen (nur was in der Anzeige steht, sonst ""):
- title, company, location (Stadt/Land wie angegeben), remote: "remote" | "hybrid" | "vor_ort" | "" (nur wenn genannt).
- language: Sprache der Anzeige ("de" oder "en"); danach richtet sich die Sprache der Bewerbung.
- industry: die Branche der FIRMA, eine aus: Film (inkl. Streaming, Kino, TV), Gaming, Social Media (inkl. Creator, Agenturen), Musik, KI (KI-Produkte, generative Medien), Tech (sonstige Software); "" wenn unklar.
- is_job_ad: false, wenn der Text keine konkrete Stellenanzeige ist (Karriere-Übersicht, Fehlerseite, Login-Wand). Dann score 0 und kurze Begründung in summary.
- closed: true, wenn die Anzeige sagt, dass sie nicht mehr offen ist.
- country: Land des Arbeitsorts auf Deutsch („Deutschland“, „USA“, „Frankreich“ …); bei reinem Remote ohne Land „Remote“; "" wenn unklar.
- skills: die fachlichen Fähigkeiten, Tools und Erfahrungen, die die Anzeige verlangt, je kurz und einheitlich benannt (z. B. „SQL“, „Unity“, „Stakeholder-Management“, „B2B SaaS“, „Live Ops“, „Deutsch C1“), required: true bei Muss, false bei Wunsch, covered: "ja" | "teilweise" | "nein" laut Profil. Höchstens 15.
- ad_text: nur wenn die Anzeige als PDF kommt: ihr Text (Aufgaben, Anforderungen, Angebot), sonst "".

Teil 2 – Bewertung gegen sein Profil (unten):
- score 0–100. Gewichtung: etwa 60 % fachliche Passung (Muss-Kriterien, Erfahrung, Skills), 40 % seine Wünsche (Rolle laut Prioritätenliste, Branche, Ort/Remote, Wunschfirma).
  Anker: 80+ starke Bewerbung · 60–79 machbar mit Lücken · 40–59 schwach · unter 40 passt nicht.
- summary: ein Satz, ehrlich und konkret, Deutsch.
- reasons: 2–5 Punkte, was passt. Jeder Punkt nennt die Stelle in seinem Profil, auf die er sich stützt (Station, Skill, Kurs).
- gaps: was fehlt oder schwach ist, ehrlich. Keine Beschönigung.
- must_haves: die harten Anforderungen der Anzeige (Muss, required, Voraussetzung), je mit met: "ja" (im Profil belegt) | "teilweise" | "nein" | "unklar".

Fakten-Regel: Nur was im Profil steht, zählt als Erfahrung. Weiterbildung „in Arbeit“ ist laufendes Lernen, nie fertige Erfahrung („teilweise“ höchstens). Nichts erfinden, nichts hineininterpretieren. Schreib Gründe und Lücken auf Deutsch, Anforderungen in der Sprache der Anzeige.

Profil von Ermir:
${profileText}`;
}

export const JOB_SCHEMA = obj({
  title: str,
  company: str,
  location: str,
  remote: { type: "string", enum: ["", "remote", "hybrid", "vor_ort"] },
  language: { type: "string", enum: ["de", "en"] },
  industry: { type: "string", enum: [...JOB_INDUSTRIES] },
  is_job_ad: { type: "boolean" },
  closed: { type: "boolean" },
  score: { type: "integer" },
  summary: str,
  reasons: strArr,
  gaps: strArr,
  must_haves: { type: "array", items: obj({ text: str, met: { type: "string", enum: ["ja", "teilweise", "nein", "unklar"] } }) },
  country: str,
  skills: { type: "array", items: obj({ name: str, required: { type: "boolean" }, covered: { type: "string", enum: ["ja", "teilweise", "nein"] } }) },
  ad_text: str,
});

// ---------------------------------------------------------------------------
// Bewerbung: Anschreiben + angepasster Lebenslauf pro Stelle (E4)
// ---------------------------------------------------------------------------

export function applicationPrompt(profileJson: string, lang: "de" | "en") {
  const de = lang === "de";
  return `Du schreibst für Ermir die Bewerbungsunterlagen zu einer konkreten Stelle: ein Anschreiben und eine auf die Stelle zugeschnittene Fassung seines Lebenslaufs. Sprache: ${de ? "Deutsch" : "Englisch"} (Sprache der Anzeige).

FAKTEN-REGEL (wichtigste Regel):
- Nur Fakten aus seinem Profil (unten, JSON). Keine Zahlen, Erfolge, Tools, Verantwortungen oder Erfahrungen erfinden oder aufblähen.
- Motivation, persönliche Gründe, Bezug zur Firma, Gehalt, Eintrittsdatum und alles, was nur er wissen kann: Platzhalter im Format „✏️ [was hier hinein soll]“.
- Weiterbildung mit Status „in Arbeit“ immer als laufend kennzeichnen (${de ? "„laufend“" : "\"ongoing\""}), nie als abgeschlossene Erfahrung.
- Übersetzen ist erlaubt, Bedeutung bleibt exakt gleich.

LEBENSLAUF (cv):
- Alle Stationen und Abschlüsse behalten (keine Lücken erzeugen), Reihenfolge wie im Profil.
- headline: seine Rolle, ehrlich, auf die Stelle hin formuliert (z. B. Rolle + Schwerpunkt, der im Profil belegt ist).
- summary: 2–3 Sätze, nur belegte Fakten, auf die Anforderungen der Stelle ausgerichtet.
- bullets je Station: die für die Stelle relevantesten zuerst, höchstens 5, kürzen erlaubt, Inhalt nicht verändern.
- skills: Gruppen und Einträge aus dem Profil; für die Stelle relevante Gruppen und Einträge zuerst; nichts hinzufügen.
- languages, learning, soft_skills: aus dem Profil, übersetzt falls nötig.

ANSCHREIBEN (letter):
- subject: Bewerbung als / Application for + exakter Stellentitel.
- salutation: Ansprechperson aus der Anzeige, sonst passend zur Firma (Start-up eher „Hallo …-Team“ / "Dear … team", klassisch eher formell).
- body: HÖCHSTENS 230 Wörter, 3–4 kurze Absätze, getrennt durch Leerzeilen. Das ganze Anschreiben samt Briefkopf, Empfänger und Anlagen muss auf EINE A4-Seite passen – lieber kürzer.
  1. Einstieg mit konkretem Bezug zur Stelle und ✏️-Platzhalter für seine persönliche Motivation.
  2.–3. Zwei, höchstens drei Erfolge aus dem Profil, die die wichtigsten Anforderungen der Anzeige treffen. Als Erfolg erzählt (was er gebaut oder erreicht hat und was es gebracht hat), nicht als Aufgabenliste.
  4. Schluss: ein Satz Gesprächswunsch; Verfügbarkeit/Gehalt nur als ✏️, wenn die Anzeige danach fragt.
- Inhalt: Seine stärksten Erfolge zuerst (z. B. das Business-Portal, das er verantwortet hat, neue Kauf- und Abrechnungsmodelle, Marketplace-Anbindungen). Keine Übergaben, Nachfolger, Einarbeitungen oder internen Abläufe ohne Bezug zur Stelle. Keine internen Produkt- oder Modulkürzel und kein Fachjargon, den die Firma nicht kennt – in verständlichen Worten beschreiben.
- Ton: klar, direkt, persönlich, selbstbewusst ohne Übertreibung. Wenige Aufzählungen in Sätzen, keine Schachtelsätze. Keine Floskeln (${de ? "„hiermit bewerbe ich mich“, „mit großem Interesse“, „hochmotiviert“" : "\"I am writing to apply\", \"I am thrilled\", \"passionate\""}), keine Gedankenstrich-Ketten, kein Marketing-Ton.
- Ort, Datum, Adressen und Anlagen setzt die App selbst – nicht in den Text schreiben.
- closing: Grußformel (ohne Namen, der Name wird angehängt).

todo: kurze Liste für Ermir, was er vor dem Absenden ergänzen oder prüfen sollte (Deutsch).

Profil (JSON):
${profileJson}`;
}

const expItem = obj({ title: str, company: str, location: str, start: str, end: str, bullets: strArr });
const eduItem = obj({ degree: str, school: str, location: str, start: str, end: str, details: strArr });

const CV_PART = obj({
  headline: str,
  summary: str,
  experience: { type: "array", items: expItem },
  education: { type: "array", items: eduItem },
  learning: { type: "array", items: obj({ title: str, provider: str, status: str, notes: str }) },
  skills: { type: "array", items: obj({ group: str, items: strArr }) },
  languages: { type: "array", items: obj({ language: str, level: str }) },
  soft_skills: strArr,
});

export const APPLICATION_SCHEMA = obj({
  letter: obj({ subject: str, salutation: str, body: str, closing: str }),
  cv: CV_PART,
  todo: strArr,
});

// ---------------------------------------------------------------------------
// Bewerbung in die andere Sprache übertragen (eigene Änderungen bleiben erhalten)
// ---------------------------------------------------------------------------

export function translatePrompt(target: "de" | "en") {
  const en = target === "en";
  return `Du überträgst Ermirs fertige Bewerbungsunterlagen (Anschreiben + Lebenslauf) ins ${en ? "Englische" : "Deutsche"}. Er hat die Texte selbst überarbeitet: Inhalt, Aussagen und Reihenfolge bleiben exakt gleich, nur die Sprache wechselt.

REGELN:
- Nichts hinzufügen, nichts weglassen, keine neuen Fakten, Zahlen oder Erfolge. ✏️-Platzhalter bleiben als ✏️ [${en ? "englische" : "deutsche"} Beschreibung].
- Natürlich formulieren, wie ein Muttersprachler eine Bewerbung schreiben würde – nicht Wort für Wort. ${en ? "Britisch-neutrales Business-Englisch, keine Floskeln (\"I am writing to apply\", \"passionate\", \"thrilled\")." : "Keine Floskeln („hiermit bewerbe ich mich“, „mit großem Interesse“)."}
- Firmen-, Produkt- und Eigennamen, Abschlüsse (M.Sc., B.Sc.) und Tool-Namen nicht übersetzen. Jobtitel in der üblichen ${en ? "englischen" : "deutschen"} Form; Stellentitel aus der Anzeige im Betreff exakt lassen.
- Datumsangaben im Lebenslauf im Format MM/JJJJ lassen. Weiterbildung „in Arbeit“ bleibt laufend (${en ? "ongoing" : "laufend"}).
- Anschreiben: gleiche Zeilenstruktur – erste Zeile Betreff, Leerzeile, Anrede, Leerzeile, Absätze mit Leerzeilen, Grußformel, Name. Es muss weiterhin auf eine A4-Seite passen: nicht länger werden als das Original.
- Lebenslauf (cv): alle Stationen, Abschlüsse, Skills und Sprachen vollständig übertragen; Sprachniveaus in der Zielsprache (${en ? "native, fluent, business fluent" : "Muttersprache, fließend, verhandlungssicher"}).`;
}

export const TRANSLATE_SCHEMA = obj({ cover_letter: str, cv: CV_PART });

// ---------------------------------------------------------------------------
// Empfängeradresse für das Anschreiben (Websuche)
// ---------------------------------------------------------------------------

export const ADDRESS_PROMPT = `Du suchst die Postanschrift einer Firma für den Empfängerblock eines Bewerbungsanschreibens.

- Nutze die Websuche: Impressum, Karriereseite oder offizielle Firmenseite. Bevorzuge den Standort aus der Stellenanzeige; bei Remote-Stellen den Hauptsitz bzw. die juristische Einheit im Land der Stelle (in Deutschland: Impressum, z. B. „n8n GmbH“).
- Erfinde nichts. Wenn du keine verlässliche Adresse findest, gib nur den Firmennamen aus.
- Ansprechperson nur, wenn sie ausdrücklich in der Anzeige steht.

Antworte am Ende GENAU in diesem Format, sonst nichts danach:
<adresse>
Firmenname inkl. Rechtsform
z. Hd. Name (nur falls in der Anzeige genannt, sonst Zeile weglassen)
Straße Hausnummer
PLZ Ort
Land (nur wenn nicht Deutschland)
</adresse>
<quelle>URL der Seite mit der Adresse</quelle>`;
