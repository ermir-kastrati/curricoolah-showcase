import type { Profile } from "@/lib/types";

/** Profil als kompakter Text für Prompts (Match-Score, später Anschreiben). Kein Telefon, keine Adresse. */
export function profileText(p: Profile) {
  const s = p.search ?? {};
  const list = (a?: string[]) => (a?.length ? a.join(" · ") : "—");
  return [
    `${p.full_name} – ${p.headline}${p.location ? `, ${p.location}` : ""}`,
    p.summary && `Profiltext: ${p.summary}`,
    "",
    "SUCHE",
    `Rollen (Priorität absteigend): ${list(s.roles)}`,
    `Branchen (Priorität absteigend): ${list(s.industries)}`,
    `Orte (Priorität absteigend): ${list(s.locations)}`,
    `Wunschfirmen: ${list(s.target_companies)}`,
    "",
    "BERUFSERFAHRUNG",
    ...p.experience.map((e) => [`- ${e.title}, ${e.company} (${e.start} – ${e.end || "heute"})`, ...e.bullets.map((b) => `  • ${b}`)].join("\n")),
    "",
    "STUDIUM",
    ...p.education.map((e) => `- ${e.degree}, ${e.school} (${e.start} – ${e.end})${e.details.length ? `: ${e.details.join("; ")}` : ""}`),
    "",
    "WEITERBILDUNG",
    ...(p.learning.length ? p.learning.map((l) => `- ${l.title}${l.provider ? `, ${l.provider}` : ""} [${l.status}]${l.notes ? ` – ${l.notes}` : ""}`) : ["—"]),
    "",
    "SKILLS",
    ...p.skills.map((g) => `- ${g.group}: ${g.items.join(", ")}`),
    `Soft Skills: ${list(p.soft_skills)}`,
    `Sprachen: ${p.languages.map((l) => `${l.language} (${l.level})`).join(", ") || "—"}`,
  ]
    .filter((x): x is string => typeof x === "string")
    .join("\n");
}
