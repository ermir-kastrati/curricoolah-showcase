"use client";

import { useLayoutEffect, useRef, type ReactNode } from "react";
import type { Application, CvTemplate, Job, Profile } from "@/lib/types";
import { splitLetter } from "@/lib/applications";

// A4-Dokumente zum Drucken / „Als PDF speichern“. Feste Farben statt Theme-Tokens:
// das Papier ist immer weiß, egal ob die App gerade dunkel ist.

const L = {
  de: { profile: "Profil", exp: "Berufserfahrung", edu: "Studium & Ausbildung", learn: "Weiterbildung", skills: "Kenntnisse", langs: "Sprachen", soft: "Stärken", today: "heute", ongoing: "laufend" },
  en: { profile: "Profile", exp: "Experience", edu: "Education", learn: "Training", skills: "Skills", langs: "Languages", soft: "Strengths", today: "present", ongoing: "ongoing" },
};

/** ✏️-Platzhalter gelb markieren, damit keiner versehentlich mitgeschickt wird. */
function Marked({ text }: { text: string }) {
  const parts = text.split(/(✏️\s*\[[^\]]*\]|✏️)/g);
  return (
    <>
      {parts.map((p, i) =>
        p.startsWith("✏️") ? (
          <mark key={i} style={{ background: "#fde68a", color: "#111" }}>
            {p}
          </mark>
        ) : (
          p
        ),
      )}
    </>
  );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section style={{ marginTop: "7mm", breakInside: "avoid-page" }}>
      <h2 style={{ fontSize: "9pt", letterSpacing: "0.12em", textTransform: "uppercase", color: "#8a5a3b", borderBottom: "0.4pt solid #d6c7ba", paddingBottom: "1.5mm", marginBottom: "3mm", fontWeight: 600 }}>{title}</h2>
      {children}
    </section>
  );
}

/** Lebenslauf in der gewählten Vorlage. */
export function CvDoc({ cv, lang, template = "ats" }: { cv: Profile; lang: "de" | "en"; template?: CvTemplate }) {
  return template === "modern" ? <ModernCvDoc cv={cv} lang={lang} /> : <AtsCvDoc cv={cv} lang={lang} />;
}

function ModernCvDoc({ cv, lang }: { cv: Profile; lang: "de" | "en" }) {
  const t = L[lang];
  const contact = [cv.location, cv.email, cv.phone, ...cv.links.map((l) => l.url.replace(/^https?:\/\//, ""))].filter(Boolean);
  return (
    <article>
      <header>
        <h1 style={{ fontSize: "22pt", fontWeight: 700, letterSpacing: "-0.01em", lineHeight: 1.1 }}>{cv.full_name}</h1>
        {cv.headline && <p style={{ fontSize: "11.5pt", color: "#8a5a3b", marginTop: "1.5mm" }}>{cv.headline}</p>}
        <p style={{ fontSize: "8.5pt", color: "#555", marginTop: "2mm" }}>{contact.join("  ·  ")}</p>
      </header>
      {cv.summary && (
        <Section title={t.profile}>
          <p>{cv.summary}</p>
        </Section>
      )}
      {cv.experience.length > 0 && (
        <Section title={t.exp}>
          {cv.experience.map((e, i) => (
            <div key={i} style={{ marginBottom: "4mm", breakInside: "avoid" }}>
              <div style={{ display: "flex", justifyContent: "space-between", gap: "4mm" }}>
                <strong>{e.title}</strong>
                <span style={{ color: "#555", whiteSpace: "nowrap", fontSize: "9pt" }}>
                  {e.start} – {e.end || t.today}
                </span>
              </div>
              <div style={{ color: "#555", fontSize: "9pt" }}>{[e.company, e.location].filter(Boolean).join(", ")}</div>
              {e.bullets.length > 0 && (
                <ul style={{ margin: "1.5mm 0 0 4.5mm", listStyle: "disc" }}>
                  {e.bullets.map((b, k) => (
                    <li key={k} style={{ marginBottom: "0.8mm" }}>
                      {b}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          ))}
        </Section>
      )}
      {cv.education.length > 0 && (
        <Section title={t.edu}>
          {cv.education.map((e, i) => (
            <div key={i} style={{ marginBottom: "3mm", breakInside: "avoid" }}>
              <div style={{ display: "flex", justifyContent: "space-between", gap: "4mm" }}>
                <strong>{e.degree}</strong>
                <span style={{ color: "#555", whiteSpace: "nowrap", fontSize: "9pt" }}>
                  {e.start} – {e.end}
                </span>
              </div>
              <div style={{ color: "#555", fontSize: "9pt" }}>{[e.school, e.location].filter(Boolean).join(", ")}</div>
              {e.details.length > 0 && <div style={{ fontSize: "9pt", marginTop: "0.8mm" }}>{e.details.join(" · ")}</div>}
            </div>
          ))}
        </Section>
      )}
      {cv.learning.length > 0 && (
        <Section title={t.learn}>
          {cv.learning.map((l, i) => (
            <div key={i} style={{ display: "flex", justifyContent: "space-between", gap: "4mm", marginBottom: "1.2mm" }}>
              <span>
                <strong style={{ fontWeight: 600 }}>{l.title}</strong>
                {l.provider && <span style={{ color: "#555" }}>, {l.provider}</span>}
              </span>
              <span style={{ color: "#555", fontSize: "9pt", whiteSpace: "nowrap" }}>{l.status === "in Arbeit" ? t.ongoing : l.notes}</span>
            </div>
          ))}
        </Section>
      )}
      {cv.skills.length > 0 && (
        <Section title={t.skills}>
          {cv.skills.map((g, i) => (
            <p key={i} style={{ marginBottom: "1.2mm" }}>
              <strong style={{ fontWeight: 600 }}>{g.group}:</strong> {g.items.join(", ")}
            </p>
          ))}
        </Section>
      )}
      {(cv.languages.length > 0 || cv.soft_skills.length > 0) && (
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "8mm" }}>
          {cv.languages.length > 0 && (
            <Section title={t.langs}>
              <p>{cv.languages.map((l) => `${l.language} (${l.level})`).join(", ")}</p>
            </Section>
          )}
          {cv.soft_skills.length > 0 && (
            <Section title={t.soft}>
              <p>{cv.soft_skills.join(", ")}</p>
            </Section>
          )}
        </div>
      )}
    </article>
  );
}

/* ------------------------------------------------------------------------ */
/* ATS (klassisch): eine Spalte, Standard-Überschriften, keine Farben.      */
/* Bewerbermanagementsysteme lesen den Text der Reihe nach – jede Station   */
/* ist Titel | Datum, dann Firma | Ort, dann Stichpunkte.                   */
/* ------------------------------------------------------------------------ */

const ATS_L = {
  de: { profile: "Profil", exp: "Berufserfahrung", edu: "Ausbildung", learn: "Weiterbildung", skills: "Kenntnisse", langs: "Sprachen", soft: "Stärken", today: "heute", ongoing: "laufend" },
  en: { profile: "Summary", exp: "Professional Experience", edu: "Education", learn: "Training", skills: "Skills", langs: "Languages", soft: "Strengths", today: "Present", ongoing: "ongoing" },
};
const ATS_FONT = 'Charter, "Bitstream Charter", "Sitka Text", Cambria, "Times New Roman", serif';

function AtsSection({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section style={{ marginTop: "4.5mm" }}>
      <h2 style={{ fontSize: "11pt", fontWeight: 400, fontVariant: "small-caps", letterSpacing: "0.02em", borderBottom: "0.6pt solid #000", paddingBottom: "0.6mm", marginBottom: "2mm" }}>{title}</h2>
      {children}
    </section>
  );
}

function AtsRow({ left, right, italic }: { left: ReactNode; right?: ReactNode; italic?: boolean }) {
  return (
    <div style={{ display: "flex", justifyContent: "space-between", gap: "4mm", fontStyle: italic ? "italic" : "normal", fontSize: italic ? "9.5pt" : "10.5pt" }}>
      <span>{left}</span>
      {right && <span style={{ whiteSpace: "nowrap" }}>{right}</span>}
    </div>
  );
}

function AtsCvDoc({ cv, lang }: { cv: Profile; lang: "de" | "en" }) {
  const t = ATS_L[lang];
  const contact = [cv.location, cv.email, cv.phone, ...cv.links.map((l) => l.url.replace(/^https?:\/\//, "").replace(/\/$/, ""))].filter(Boolean);
  return (
    <article style={{ fontFamily: ATS_FONT, color: "#000", fontSize: "10pt", lineHeight: 1.35 }}>
      <header style={{ textAlign: "center" }}>
        <h1 style={{ fontSize: "24pt", fontWeight: 400, lineHeight: 1.1 }}>{cv.full_name}</h1>
        {cv.headline && <p style={{ fontSize: "11pt", marginTop: "1mm" }}>{cv.headline}</p>}
        <p style={{ fontSize: "9.5pt", marginTop: "1mm" }}>{contact.join(" | ")}</p>
      </header>
      {cv.summary && (
        <AtsSection title={t.profile}>
          <p>{cv.summary}</p>
        </AtsSection>
      )}
      {cv.experience.length > 0 && (
        <AtsSection title={t.exp}>
          {cv.experience.map((e, i) => (
            <div key={i} style={{ marginBottom: "3mm" }}>
              <AtsRow left={<strong>{e.title}</strong>} right={`${e.start} – ${e.end || t.today}`} />
              <AtsRow italic left={e.company} right={e.location} />
              {e.bullets.length > 0 && (
                <ul style={{ margin: "1mm 0 0 5mm", listStyle: "disc" }}>
                  {e.bullets.map((b, k) => (
                    <li key={k} style={{ marginBottom: "0.4mm" }}>
                      {b}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          ))}
        </AtsSection>
      )}
      {cv.education.length > 0 && (
        <AtsSection title={t.edu}>
          {cv.education.map((e, i) => (
            <div key={i} style={{ marginBottom: "2.5mm", breakInside: "avoid" }}>
              <AtsRow left={<strong>{e.school}</strong>} right={e.location} />
              <AtsRow italic left={e.degree} right={[e.start, e.end].filter(Boolean).join(" – ")} />
              {e.details.length > 0 && (
                <ul style={{ margin: "0.8mm 0 0 5mm", listStyle: "disc" }}>
                  {e.details.map((d, k) => (
                    <li key={k}>{d}</li>
                  ))}
                </ul>
              )}
            </div>
          ))}
        </AtsSection>
      )}
      {cv.learning.length > 0 && (
        <AtsSection title={t.learn}>
          {cv.learning.map((l, i) => (
            <AtsRow key={i} left={<>{<strong>{l.title}</strong>}{l.provider ? `, ${l.provider}` : ""}</>} right={l.status === "in Arbeit" ? t.ongoing : l.notes} />
          ))}
        </AtsSection>
      )}
      {(cv.skills.length > 0 || cv.languages.length > 0 || cv.soft_skills.length > 0) && (
        <AtsSection title={t.skills}>
          {cv.skills.map((g, i) => (
            <p key={i} style={{ marginBottom: "0.6mm" }}>
              <strong>{g.group}:</strong> {g.items.join(", ")}
            </p>
          ))}
          {cv.languages.length > 0 && (
            <p style={{ marginBottom: "0.6mm" }}>
              <strong>{t.langs}:</strong> {cv.languages.map((l) => `${l.language} (${l.level})`).join(", ")}
            </p>
          )}
          {cv.soft_skills.length > 0 && (
            <p>
              <strong>{t.soft}:</strong> {cv.soft_skills.join(", ")}
            </p>
          )}
        </AtsSection>
      )}
    </article>
  );
}

/** Stadt aus der Profil-Adresse („Straße 1, 41061 Mönchengladbach“ → „Mönchengladbach“), nie die Straße. */
export function cityOf(location: string) {
  const parts = location.split(/[,\n]/).map((p) => p.trim()).filter(Boolean);
  for (const p of [...parts].reverse()) {
    const m = p.match(/^\d{4,5}\s+(.+)$/);
    if (m) return m[1].trim();
  }
  if (parts.length > 1) return parts.find((p) => !/\d/.test(p) && !/^(deutschland|germany)$/i.test(p)) ?? parts[parts.length - 1];
  return parts[0] ?? "";
}

/** Stufen, um das Anschreiben auf eine Seite zu bringen: Schrift und Zeilenabstand werden leicht kleiner. */
const FIT = [
  { fs: 10.5, lh: 1.55 },
  { fs: 10, lh: 1.45 },
  { fs: 9.5, lh: 1.4 },
];
/** Druckbare Höhe: A4 (297 mm) minus 2 × 16 mm Seitenrand */
const PAGE_PX = (265 * 96) / 25.4;

export function LetterDoc({ app, job, profile, enclosures }: { app: Application; job: Job; profile: Profile; /** Anlagenliste unter dem Brief (nur in der Mappe) */ enclosures?: string[] }) {
  const { subject, body } = splitLetter(app.cover_letter);
  const en = app.language === "en";
  const city = cityOf(profile.location);
  const date = new Date().toLocaleDateString(en ? "en-GB" : "de-DE", { day: "numeric", month: "long", year: "numeric" });
  const recipient = app.recipient?.trim() ? app.recipient.split("\n").map((l) => l.trim()).filter(Boolean) : [job.company, job.location].filter(Boolean);
  // Brief passt sich der Lebenslauf-Vorlage an: ATS = Charter in Schwarz, Modern = App-Schrift mit Akzentfarbe
  const ats = app.cv_template !== "modern";
  const ref = useRef<HTMLElement>(null);
  const warn = useRef<HTMLDivElement>(null);

  // Ein Anschreiben hat genau eine Seite: so lange verkleinern, bis es passt; sonst laut warnen.
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    let fits = false;
    for (const f of FIT) {
      el.style.fontSize = `${f.fs}pt`;
      el.style.lineHeight = String(f.lh);
      if (el.scrollHeight <= PAGE_PX) {
        fits = true;
        break;
      }
    }
    if (warn.current) warn.current.style.display = fits ? "none" : "block";
  }, [app.cover_letter, app.recipient, enclosures?.length, ats]);

  return (
    <>
      <div ref={warn} className="fit-warn" style={{ display: "none" }}>
        Achtung: Das Anschreiben ist länger als eine Seite – bitte im Editor kürzen.
      </div>
      <article ref={ref} style={ats ? { fontFamily: ATS_FONT, color: "#000" } : undefined}>
        <header style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: "8mm" }}>
          <div>
            <div style={ats ? { fontSize: "1.9em", fontWeight: 400, lineHeight: 1.1 } : { fontSize: "1.55em", fontWeight: 700, lineHeight: 1.2 }}>{profile.full_name}</div>
            {profile.headline && <div style={{ color: ats ? "#000" : "#8a5a3b", marginTop: ats ? "1mm" : 0 }}>{profile.headline}</div>}
          </div>
          <div style={{ textAlign: "right", fontSize: "0.82em", color: "#555", lineHeight: 1.5 }}>
            {[profile.location, profile.email, profile.phone].filter(Boolean).map((x) => (
              <div key={x}>{x}</div>
            ))}
          </div>
        </header>
        <div style={{ marginTop: "12mm", lineHeight: 1.4 }}>
          {recipient.map((l, i) => (
            <div key={i}>{l}</div>
          ))}
        </div>
        <div style={{ marginTop: "6mm", textAlign: "right" }}>{[city, date].filter(Boolean).join(", ")}</div>
        <h1 style={{ marginTop: "6mm", fontSize: "1.05em", fontWeight: 700 }}>
          <Marked text={subject} />
        </h1>
        <div style={{ marginTop: "5mm", whiteSpace: "pre-line" }}>
          <Marked text={body} />
        </div>
        {enclosures && enclosures.length > 0 && (
          <div style={{ marginTop: "7mm", fontSize: "0.85em", color: "#444", lineHeight: 1.4 }}>
            <strong>{en ? "Enclosures" : "Anlagen"}</strong>
            <div>{enclosures.join(", ")}</div>
          </div>
        )}
      </article>
    </>
  );
}
