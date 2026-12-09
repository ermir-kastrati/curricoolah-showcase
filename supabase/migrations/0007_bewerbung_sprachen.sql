-- curricoolah · 0007 · Bewerbung auf Deutsch und Englisch + Empfängeradresse
-- Wiederholbar: kann mehrfach ausgeführt werden. Löscht nichts.

-- Die gerade aktive Sprache steht wie bisher in language / cover_letter / cv.
-- Die andere Sprachfassung liegt hier: { "en": { "cover_letter": "…", "cv": {…} } }.
-- Umschalten tauscht beides, so bleiben PDF, Nachweis und Liste unverändert.
alter table public.applications add column if not exists versions jsonb not null default '{}'::jsonb;

-- Empfängerblock des Anschreibens (Firma, ggf. z. Hd., Straße, PLZ Ort), eine Zeile pro Zeile
alter table public.applications add column if not exists recipient text not null default '';
