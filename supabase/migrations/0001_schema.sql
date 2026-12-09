-- curricoolah · Grundschema (E1)
-- Wiederholbar: kann mehrfach im Supabase SQL Editor laufen.
-- Jede Tabelle gehört genau einem Nutzer (user_id = auth.uid(), RLS-Policy "owner").

-- updated_at automatisch setzen
create or replace function public.touch_updated_at() returns trigger
language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end $$;

-- ---------------------------------------------------------------------------
-- Profil: eine Zeile pro Nutzer. Fundament für Matching, Anschreiben, CV, Website.
-- Lebenslauf-Teile als JSON, weil sie als Ganzes bearbeitet und an Claude gegeben werden.
-- ---------------------------------------------------------------------------
create table if not exists public.profiles (
  user_id uuid primary key default auth.uid() references auth.users on delete cascade,
  full_name text not null default '',
  headline text not null default '',          -- z. B. „Product Manager“
  summary text not null default '',           -- „Über mich“
  location text not null default '',          -- Stadt, nie die Adresse
  email text not null default '',
  phone text not null default '',             -- nur für CV/Anschreiben, nie auf der Website
  links jsonb not null default '[]',          -- [{label, url}]
  languages jsonb not null default '[]',      -- [{language, level}]
  skills jsonb not null default '[]',         -- [{group, items: []}]
  soft_skills jsonb not null default '[]',    -- [string]
  hobbies jsonb not null default '[]',        -- [string]
  experience jsonb not null default '[]',     -- [{title, company, location, start, end, bullets: []}]
  education jsonb not null default '[]',      -- [{degree, school, location, start, end, details: []}]
  learning jsonb not null default '[]',       -- Weiterbildung in Arbeit: [{title, provider, status, notes}]
  search jsonb not null default '{}',         -- Suchprioritäten: {roles, industries, locations, languages, target_companies}
  updated_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- Jobs: jede gefundene oder gemerkte Stelle
-- ---------------------------------------------------------------------------
create table if not exists public.jobs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  title text not null default '',
  company text not null default '',
  location text not null default '',
  remote text not null default '' check (remote in ('', 'remote', 'hybrid', 'vor_ort')),
  industry text not null default '',          -- Film, Gaming, Social Media, Musik, Tech …
  url text not null default '',
  source text not null default 'manuell',     -- manuell, google_doc, chrome, linkedin, xing, indeed, stepstone, ba, adzuna …
  language text not null default '' check (language in ('', 'de', 'en')),
  description text not null default '',
  status text not null default 'neu' check (status in ('neu', 'gemerkt', 'bewerben', 'aussortiert')),
  link_status text not null default 'ungeprueft' check (link_status in ('ungeprueft', 'ok', 'tot')),
  match_score int check (match_score between 0 and 100),
  match jsonb,                                -- {reasons: [], gaps: [], must_haves: []}
  notes text not null default '',
  saved_at timestamptz,                       -- wann ursprünglich gemerkt (z. B. Lesezeichen-Datum)
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists jobs_user_status on public.jobs (user_id, status);
create unique index if not exists jobs_user_url on public.jobs (user_id, url) where url <> '';

-- ---------------------------------------------------------------------------
-- Bewerbungen: eine pro Stelle, mit den gesendeten Unterlagen
-- ---------------------------------------------------------------------------
create table if not exists public.applications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  job_id uuid not null references public.jobs on delete cascade,
  status text not null default 'entwurf' check (status in ('entwurf', 'gesendet', 'antwort', 'interview', 'angebot', 'absage', 'zurueckgezogen')),
  language text not null default 'de' check (language in ('de', 'en')),
  cover_letter text not null default '',
  cv jsonb,                                   -- angepasste CV-Version (gleiche Form wie profiles)
  variant text not null default '',           -- Anschreiben-Variante, für Analytics
  sent_at timestamptz,
  follow_up_at date,
  notes text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists applications_user_status on public.applications (user_id, status);
create unique index if not exists applications_job on public.applications (job_id);

-- Verlauf: jeder Statuswechsel, jede Mail, jede Notiz mit Datum (Basis für Quoten)
create table if not exists public.application_events (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  application_id uuid not null references public.applications on delete cascade,
  kind text not null default 'status' check (kind in ('status', 'mail', 'notiz', 'termin')),
  from_status text,
  to_status text,
  body text not null default '',
  at timestamptz not null default now()
);
create index if not exists application_events_app on public.application_events (application_id, at);

-- ---------------------------------------------------------------------------
-- KI-Läufe: jeder Claude-Aufruf mit Tokens, Fehler und ob ich das Ergebnis übernommen habe
-- ---------------------------------------------------------------------------
create table if not exists public.ai_runs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  kind text not null,
  model text not null default '',
  ref_id uuid,                                -- Job, Bewerbung …
  input_tokens int,
  output_tokens int,
  output jsonb,
  error text,
  accepted boolean,
  created_at timestamptz not null default now()
);

-- Einstellungen (gespeicherte Ansichten u. ä.)
create table if not exists public.settings (
  user_id uuid primary key default auth.uid() references auth.users on delete cascade,
  data jsonb not null default '{}',
  updated_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- Trigger + Row Level Security
-- ---------------------------------------------------------------------------
do $$
declare t text;
begin
  foreach t in array array['profiles', 'jobs', 'applications', 'settings'] loop
    execute format('drop trigger if exists touch on public.%I', t);
    execute format('create trigger touch before update on public.%I for each row execute function public.touch_updated_at()', t);
  end loop;

  foreach t in array array['profiles', 'jobs', 'applications', 'application_events', 'ai_runs', 'settings'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('drop policy if exists owner on public.%I', t);
    execute format('create policy owner on public.%I for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid())', t);
  end loop;
end $$;

-- Live-Updates zwischen Geräten
do $$
declare t text;
begin
  foreach t in array array['jobs', 'applications', 'application_events'] loop
    if not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and tablename = t) then
      execute format('alter publication supabase_realtime add table public.%I', t);
    end if;
  end loop;
end $$;
