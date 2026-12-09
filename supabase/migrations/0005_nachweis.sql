-- curricoolah · 0005 · Bewerbungsübersicht (E23)
-- Wiederholbar: kann mehrfach ausgeführt werden.

-- Wie wurde die Bewerbung verschickt? ('' = noch nicht angegeben)
alter table public.applications add column if not exists channel text not null default ''
  check (channel in ('', 'portal', 'email', 'linkedin', 'xing', 'initiativ', 'post', 'persoenlich', 'empfehlung'));
-- Ansprechperson beim Arbeitgeber
alter table public.applications add column if not exists contact text not null default '';
-- Datum der Rückmeldung (Absage, Einladung, Angebot)
alter table public.applications add column if not exists answer_at date;
