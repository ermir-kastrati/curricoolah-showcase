-- curricoolah · 0004 · Lebenslauf-Vorlage pro Bewerbung (E22)
-- Wiederholbar: kann mehrfach ausgeführt werden.

-- ats = einspaltig, Standard-Überschriften (für Bewerbermanagementsysteme); modern = bisheriges Layout
alter table public.applications add column if not exists cv_template text not null default 'ats' check (cv_template in ('ats', 'modern'));
