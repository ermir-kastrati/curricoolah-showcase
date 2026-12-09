import type { ReactNode } from "react";
import type { Profile } from "@/lib/types";
import { channelLabel, formatDay, nachweisStats, STATUS_NACHWEIS, type NachweisRow } from "@/lib/nachweis";

// A4 quer, feste Farben (Papier ist immer weiß). Wird in der App als Vorschau und unter /druck/nachweis gedruckt.

const INK = "#111";
const MUTED = "#5b5b5b";
const LINE = "#d9d3cc";
const ACCENT = "#8a5a3b";

function Th({ children, w, right }: { children: ReactNode; w?: string; right?: boolean }) {
  return <th style={{ textAlign: right ? "right" : "left", fontWeight: 600, fontSize: "8pt", color: MUTED, textTransform: "uppercase", letterSpacing: "0.04em", padding: "1.6mm 2mm", borderBottom: `0.8pt solid ${INK}`, width: w }}>{children}</th>;
}
function Td({ children, right, muted }: { children: ReactNode; right?: boolean; muted?: boolean }) {
  return <td style={{ padding: "1.8mm 2mm", borderBottom: `0.4pt solid ${LINE}`, verticalAlign: "top", textAlign: right ? "right" : "left", color: muted ? MUTED : INK }}>{children}</td>;
}

function Kpi({ value, label }: { value: number; label: string }) {
  return (
    <div style={{ flex: 1, border: `0.6pt solid ${LINE}`, borderRadius: "2mm", padding: "2.5mm 3.5mm" }}>
      <div style={{ fontSize: "18pt", fontWeight: 700, lineHeight: 1.1, fontVariantNumeric: "tabular-nums" }}>{value}</div>
      <div style={{ fontSize: "8.5pt", color: MUTED }}>{label}</div>
    </div>
  );
}

export function NachweisDoc({ rows, profile, from, to, showLearning }: { rows: NachweisRow[]; profile: Profile; from: string; to: string; showLearning: boolean }) {
  const s = nachweisStats(rows);
  const learning = profile.learning ?? [];
  return (
    <article style={{ color: INK, font: "9.5pt/1.4 var(--font-geist-sans), system-ui, sans-serif" }}>
      <header style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", gap: "8mm", borderBottom: `1.2pt solid ${ACCENT}`, paddingBottom: "3mm" }}>
        <div>
          <h1 style={{ fontSize: "17pt", fontWeight: 700, lineHeight: 1.15 }}>Übersicht meiner Bewerbungen</h1>
          <p style={{ color: MUTED, marginTop: "1mm" }}>
            Bewerbungsübersicht · Zeitraum {formatDay(from)} – {formatDay(to)}
          </p>
        </div>
        <div style={{ textAlign: "right" }}>
          <div style={{ fontWeight: 600 }}>{profile.full_name}</div>
          <div style={{ color: MUTED, fontSize: "8.5pt" }}>{[profile.location, profile.email].filter(Boolean).join(" · ")}</div>
          <div style={{ color: MUTED, fontSize: "8.5pt" }}>Stand {formatDay(new Date().toISOString())}</div>
        </div>
      </header>

      <div style={{ display: "flex", gap: "3mm", marginTop: "5mm" }}>
        <Kpi value={s.total} label="Bewerbungen verschickt" />
        <Kpi value={s.replies} label="Rückmeldungen" />
        <Kpi value={s.interviews} label="Vorstellungsgespräche" />
        <Kpi value={s.rejections} label="Absagen" />
        <Kpi value={s.open} label="noch offen" />
      </div>

      <h2 style={{ fontSize: "11pt", fontWeight: 700, marginTop: "6mm", marginBottom: "1.5mm" }}>Bewerbungen</h2>
      {rows.length === 0 ? (
        <p style={{ color: MUTED }}>Im gewählten Zeitraum keine verschickten Bewerbungen.</p>
      ) : (
        <table style={{ width: "100%", borderCollapse: "collapse" }}>
          <thead style={{ display: "table-header-group" }}>
            <tr>
              <Th w="7mm">Nr.</Th>
              <Th w="20mm">Datum</Th>
              <Th>Unternehmen</Th>
              <Th>Stelle</Th>
              <Th w="28mm">Ort</Th>
              <Th w="28mm">Art</Th>
              <Th w="32mm">Ansprechperson</Th>
              <Th w="34mm">Ergebnis</Th>
            </tr>
          </thead>
          <tbody>
            {rows.map(({ app, job }, i) => (
              <tr key={app.id} style={{ breakInside: "avoid" }}>
                <Td muted>{i + 1}</Td>
                <Td>{formatDay(app.sent_at)}</Td>
                <Td>{job?.company || "–"}</Td>
                <Td>
                  {job?.title || "–"}
                  {job?.url && <div style={{ color: MUTED, fontSize: "7.5pt", wordBreak: "break-all" }}>{job.url.replace(/^https?:\/\/(www\.)?/, "").split(/[?#]/)[0].slice(0, 60)}</div>}
                </Td>
                <Td>{job?.location || ""}</Td>
                <Td>{channelLabel(app.channel)}</Td>
                <Td>{app.contact}</Td>
                <Td>
                  {STATUS_NACHWEIS[app.status]}
                  {app.answer_at && app.status !== "gesendet" && <div style={{ color: MUTED, fontSize: "8pt" }}>am {formatDay(app.answer_at)}</div>}
                </Td>
              </tr>
            ))}
          </tbody>
        </table>
      )}

      {showLearning && learning.length > 0 && (
        <section style={{ breakInside: "avoid" }}>
          <h2 style={{ fontSize: "11pt", fontWeight: 700, marginTop: "7mm", marginBottom: "1.5mm" }}>Weiterbildung</h2>
          <table style={{ width: "100%", borderCollapse: "collapse" }}>
            <thead>
              <tr>
                <Th>Kurs</Th>
                <Th w="55mm">Anbieter</Th>
                <Th w="34mm">Status</Th>
                <Th>Hinweis</Th>
              </tr>
            </thead>
            <tbody>
              {learning.map((l, i) => (
                <tr key={i}>
                  <Td>{l.title}</Td>
                  <Td>{l.provider}</Td>
                  <Td>{l.status === "in Arbeit" ? "läuft" : "abgeschlossen"}</Td>
                  <Td muted>{l.notes}</Td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      )}
    </article>
  );
}
