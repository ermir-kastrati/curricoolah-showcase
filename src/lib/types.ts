// Datenformen aus supabase/migrations. Bei Schema-Änderungen hier mitziehen.

export const JOB_STATUS = [
  { value: "neu", label: "Neu" },
  { value: "gemerkt", label: "Gemerkt" },
  { value: "bewerben", label: "Bewerben" },
  { value: "aussortiert", label: "Aussortiert" },
] as const;
export type JobStatus = (typeof JOB_STATUS)[number]["value"];

export const LINK_STATUS = {
  ungeprueft: "Link ungeprüft",
  ok: "Link ok",
  tot: "Link tot",
} as const;
export type LinkStatus = keyof typeof LINK_STATUS;

export type MustHave = { text: string; met: "ja" | "teilweise" | "nein" | "unklar" };
export type JobSkill = { name: string; required: boolean; covered: "ja" | "teilweise" | "nein" };
export type JobMatch = {
  summary: string;
  reasons: string[];
  gaps: string[];
  must_haves: MustHave[];
  /** Land des Arbeitsorts (für die Job-Übersicht) */
  country?: string;
  /** geforderte Skills, einheitlich benannt, mit Abdeckung durch das Profil (für den Skill-Abgleich) */
  skills?: JobSkill[];
  scored_at: string;
  profile_updated_at?: string;
};

/** Was Claude aus einer Anzeige liest und bewertet (kind job_analyze). */
export type JobAnalysis = {
  title: string;
  company: string;
  location: string;
  remote: Job["remote"];
  language: "de" | "en";
  industry: string;
  is_job_ad: boolean;
  closed: boolean;
  score: number;
  summary: string;
  reasons: string[];
  gaps: string[];
  must_haves: MustHave[];
  country: string;
  skills: JobSkill[];
  ad_text: string;
};

export type Job = {
  id: string;
  title: string;
  company: string;
  location: string;
  remote: "" | "remote" | "hybrid" | "vor_ort";
  industry: string;
  url: string;
  source: string;
  language: "" | "de" | "en";
  description: string;
  status: JobStatus;
  link_status: LinkStatus;
  match_score: number | null;
  match: JobMatch | null;
  notes: string;
  saved_at: string | null;
  created_at: string;
  updated_at: string;
};

export const APPLICATION_STATUS = [
  { value: "entwurf", label: "Entwurf" },
  { value: "gesendet", label: "Gesendet" },
  { value: "antwort", label: "Antwort" },
  { value: "interview", label: "Interview" },
  { value: "angebot", label: "Angebot" },
  { value: "absage", label: "Absage" },
  { value: "zurueckgezogen", label: "Zurückgezogen" },
] as const;
export type ApplicationStatus = (typeof APPLICATION_STATUS)[number]["value"];

/** Art der Bewerbung – für die Bewerbungsübersicht */
export const APPLICATION_CHANNEL = [
  { value: "", label: "–" },
  { value: "portal", label: "Online-Portal" },
  { value: "email", label: "E-Mail" },
  { value: "linkedin", label: "LinkedIn" },
  { value: "xing", label: "XING" },
  { value: "initiativ", label: "Initiativbewerbung" },
  { value: "post", label: "Post" },
  { value: "persoenlich", label: "Persönlich" },
  { value: "empfehlung", label: "Empfehlung" },
] as const;
export type ApplicationChannel = (typeof APPLICATION_CHANNEL)[number]["value"];

export const CV_TEMPLATE = [
  { value: "ats", label: "ATS" },
  { value: "modern", label: "Modern" },
] as const;
export type CvTemplate = (typeof CV_TEMPLATE)[number]["value"];

export type AppVersion = { cover_letter: string; cv: Profile | null };

export type Application = {
  id: string;
  job_id: string;
  status: ApplicationStatus;
  language: "de" | "en";
  cover_letter: string;
  cv: Profile | null;
  variant: string;
  sent_at: string | null;
  follow_up_at: string | null;
  notes: string;
  /** gewählte Anlagen (documents.id); null = Standardauswahl */
  attachments: string[] | null;
  cv_template: CvTemplate;
  channel: ApplicationChannel;
  /** Ansprechperson beim Arbeitgeber */
  contact: string;
  /** Datum der Rückmeldung (YYYY-MM-DD) */
  answer_at: string | null;
  /** Fassung in der anderen Sprache; die aktive steht in language / cover_letter / cv */
  versions: Partial<Record<"de" | "en", AppVersion>>;
  /** Empfängerblock des Anschreibens, eine Zeile pro Zeile */
  recipient: string;
  created_at: string;
  updated_at: string;
};

export type Experience = { title: string; company: string; location: string; start: string; end: string; bullets: string[] };
export type Education = { degree: string; school: string; location: string; start: string; end: string; details: string[] };

export type SearchPrefs = {
  roles?: string[];
  industries?: string[];
  locations?: string[];
  languages?: string[];
  target_companies?: string[];
};

export type Profile = {
  user_id: string;
  full_name: string;
  headline: string;
  summary: string;
  location: string;
  email: string;
  phone: string;
  links: { label: string; url: string }[];
  languages: { language: string; level: string }[];
  skills: { group: string; items: string[] }[];
  soft_skills: string[];
  hobbies: string[];
  experience: Experience[];
  education: Education[];
  learning: { title: string; provider: string; status: string; notes: string }[];
  search: SearchPrefs;
  updated_at: string;
};

export const LEARNING_STATUS = ["in Arbeit", "abgeschlossen"] as const;
export type Learning = Profile["learning"][number];

/** Alles, was Claude aus dem Lebenslauf ziehen kann (Suchprioritäten stehen nicht im CV). */
export type ProfileDraft = Omit<Profile, "user_id" | "updated_at" | "search">;

export type Task = {
  id: string;
  kind: "todo" | "merken";
  text: string;
  done: boolean;
  sort_order: number;
  created_at: string;
  updated_at: string;
};

export const DOC_KIND = [
  { value: "zeugnis", label: "Arbeitszeugnis" },
  { value: "abschluss", label: "Abschluss" },
  { value: "zertifikat", label: "Zertifikat" },
  { value: "sonstiges", label: "Sonstiges" },
] as const;
export type DocKind = (typeof DOC_KIND)[number]["value"];

/** Anlage für Bewerbungen (Zeugnis, Zertifikat …); die PDF liegt im Storage-Bucket "anlagen". */
export type Doc = {
  id: string;
  title: string;
  kind: DocKind;
  /** '' = passt zu jeder Bewerbung, sonst nur zu Bewerbungen in dieser Sprache */
  language: "" | "de" | "en";
  include_default: boolean;
  storage_path: string;
  file_name: string;
  size_bytes: number;
  pages: number;
  sort_order: number;
  created_at: string;
  updated_at: string;
};
