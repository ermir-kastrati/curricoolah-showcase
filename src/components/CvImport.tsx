"use client";

import { useState } from "react";
import { FileUp } from "lucide-react";
import type { Profile, ProfileDraft } from "@/lib/types";
import { markAccepted, runAi } from "@/lib/ai/client";
import { Button, ErrorNote, Sheet, Spinner } from "@/components/ui";

const MAX_BYTES = 3 * 1024 * 1024;

type Section = {
  key: string;
  label: string;
  /** ersetzt = CV-Stand überschreibt; ergänzt = nur Neues kommt dazu, deine Einträge bleiben */
  mode: "ersetzt" | "ergänzt";
  preview: (d: ProfileDraft) => string;
  isEmpty: (p: Profile) => boolean;
  patch: (d: ProfileDraft, p: Profile | null) => Partial<Profile>;
};

const uniq = (a: string[], b: string[]) => [...a, ...b.filter((x) => !a.includes(x))];
const count = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

const SECTIONS: Section[] = [
  {
    key: "kopf",
    label: "Name, Titel, Ort, Profiltext",
    mode: "ersetzt",
    preview: (d) => [d.full_name, d.headline, d.location].filter(Boolean).join(" · ") || "—",
    isEmpty: (p) => !p.full_name && !p.headline,
    patch: (d) => ({ full_name: d.full_name, headline: d.headline, location: d.location, summary: d.summary }),
  },
  {
    key: "kontakt",
    label: "Kontakt & Links",
    mode: "ersetzt",
    preview: (d) => [d.email, d.phone, count(d.links.length, "Link", "Links")].filter(Boolean).join(" · "),
    isEmpty: (p) => !p.email && !p.phone && p.links.length === 0,
    patch: (d) => ({ email: d.email, phone: d.phone, links: d.links }),
  },
  {
    key: "experience",
    label: "Berufserfahrung",
    mode: "ersetzt",
    preview: (d) => `${count(d.experience.length, "Station", "Stationen")}: ${d.experience.map((e) => e.company).join(", ")}`,
    isEmpty: (p) => p.experience.length === 0,
    patch: (d) => ({ experience: d.experience }),
  },
  {
    key: "education",
    label: "Studium & Ausbildung",
    mode: "ersetzt",
    preview: (d) => `${count(d.education.length, "Eintrag", "Einträge")}: ${d.education.map((e) => e.school).join(", ")}`,
    isEmpty: (p) => p.education.length === 0,
    patch: (d) => ({ education: d.education }),
  },
  {
    key: "learning",
    label: "Weiterbildung",
    mode: "ergänzt",
    preview: (d) => (d.learning.length ? d.learning.map((l) => `${l.title} (${l.status})`).join(", ") : "keine im Lebenslauf"),
    isEmpty: (p) => p.learning.length === 0,
    patch: (d, p) => {
      const have = new Set((p?.learning ?? []).map((l) => l.title.toLowerCase()));
      return { learning: [...(p?.learning ?? []), ...d.learning.filter((l) => !have.has(l.title.toLowerCase()))] };
    },
  },
  {
    key: "skills",
    label: "Skills & Tools",
    mode: "ergänzt",
    preview: (d) => `${count(d.skills.reduce((n, g) => n + g.items.length, 0), "Skill", "Skills")} in ${count(d.skills.length, "Gruppe", "Gruppen")}`,
    isEmpty: (p) => p.skills.length === 0,
    patch: (d, p) => {
      const skills = (p?.skills ?? []).map((g) => ({ ...g }));
      for (const g of d.skills) {
        const hit = skills.find((s) => s.group.toLowerCase() === g.group.toLowerCase());
        if (hit) hit.items = uniq(hit.items, g.items);
        else skills.push(g);
      }
      return { skills };
    },
  },
  {
    key: "languages",
    label: "Sprachen",
    mode: "ergänzt",
    preview: (d) => d.languages.map((l) => `${l.language} (${l.level})`).join(", ") || "—",
    isEmpty: (p) => p.languages.length === 0,
    patch: (d, p) => {
      const have = new Set((p?.languages ?? []).map((l) => l.language.toLowerCase()));
      return { languages: [...(p?.languages ?? []), ...d.languages.filter((l) => !have.has(l.language.toLowerCase()))] };
    },
  },
  {
    key: "extras",
    label: "Soft Skills & Hobbys",
    mode: "ergänzt",
    preview: (d) => [...d.soft_skills, ...d.hobbies].join(", ") || "—",
    isEmpty: (p) => p.soft_skills.length === 0 && p.hobbies.length === 0,
    patch: (d, p) => ({ soft_skills: uniq(p?.soft_skills ?? [], d.soft_skills), hobbies: uniq(p?.hobbies ?? [], d.hobbies) }),
  },
];

function readBase64(file: File) {
  return new Promise<string>((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(String(r.result).split(",")[1] ?? "");
    r.onerror = () => reject(new Error("Datei konnte nicht gelesen werden"));
    r.readAsDataURL(file);
  });
}

/**
 * Lebenslauf-PDF → Claude zieht die Felder heraus → du wählst pro Bereich, was übernommen wird.
 * Nichts wird ohne deine Auswahl gespeichert.
 */
export function CvImport({ open, onClose, current, onApply }: { open: boolean; onClose: () => void; current: Profile | null; onApply: (patch: Partial<Profile>) => void }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [draft, setDraft] = useState<{ result: ProfileDraft; runId: string | null } | null>(null);
  const [picked, setPicked] = useState<Set<string>>(new Set());

  const close = () => {
    if (draft) markAccepted(draft.runId, false);
    setDraft(null);
    setError(null);
    onClose();
  };

  const pick = async (file: File | undefined) => {
    if (!file) return;
    setError(null);
    if (file.type !== "application/pdf") return setError("Bitte ein PDF wählen.");
    if (file.size > MAX_BYTES) return setError("Das PDF ist größer als 3 MB.");
    setBusy(true);
    try {
      const res = await runAi<ProfileDraft>("profile_from_cv", { pdf: await readBase64(file) });
      setDraft(res);
      // Leere Bereiche sind vorausgewählt, alles andere entscheidest du
      setPicked(new Set(SECTIONS.filter((s) => !current || s.isEmpty(current)).map((s) => s.key)));
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  };

  const apply = () => {
    if (!draft) return;
    const patch = SECTIONS.filter((s) => picked.has(s.key)).reduce<Partial<Profile>>((acc, s) => ({ ...acc, ...s.patch(draft.result, current) }), {});
    onApply(patch);
    markAccepted(draft.runId, picked.size > 0);
    setDraft(null);
    onClose();
  };

  return (
    <Sheet
      open={open}
      onClose={close}
      title="Lebenslauf einlesen"
      footer={
        draft && (
          <>
            <Button variant="ghost" onClick={close}>
              Verwerfen
            </Button>
            <Button variant="primary" onClick={apply} disabled={picked.size === 0}>
              {picked.size ? `${picked.size} übernehmen` : "Nichts gewählt"}
            </Button>
          </>
        )
      }
    >
      <ErrorNote error={error} />
      {!draft ? (
        <div className="flex flex-col gap-3">
          <p className="text-body text-muted">Claude liest das PDF und überträgt nur, was darin steht. Danach wählst du pro Bereich, was ins Profil kommt.</p>
          <label className="flex h-28 cursor-pointer flex-col items-center justify-center gap-2 rounded-card border border-dashed border-border-strong text-body text-muted transition hover:bg-surface-2">
            {busy ? (
              <>
                <Spinner />
                <span>Claude liest den Lebenslauf …</span>
              </>
            ) : (
              <>
                <FileUp size={20} aria-hidden />
                <span>PDF wählen (max. 3 MB)</span>
              </>
            )}
            <input type="file" accept="application/pdf" className="sr-only" disabled={busy} onChange={(e) => pick(e.target.files?.[0])} />
          </label>
        </div>
      ) : (
        <ul className="flex flex-col gap-2">
          {SECTIONS.map((s) => {
            const on = picked.has(s.key);
            return (
              <li key={s.key}>
                <label className="flex cursor-pointer gap-3 rounded-lg p-2 hover:bg-surface-2">
                  <input
                    type="checkbox"
                    checked={on}
                    onChange={() => setPicked((prev) => {
                      const next = new Set(prev);
                      if (on) next.delete(s.key);
                      else next.add(s.key);
                      return next;
                    })}
                    className="mt-1 accent-[var(--accent)]"
                  />
                  <span className="min-w-0">
                    <span className="block text-body font-medium">
                      {s.label} <span className="text-meta font-normal text-muted">· {s.mode}</span>
                    </span>
                    <span className="block truncate text-meta text-muted">{s.preview(draft.result)}</span>
                  </span>
                </label>
              </li>
            );
          })}
        </ul>
      )}
    </Sheet>
  );
}
