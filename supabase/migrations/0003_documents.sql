-- curricoolah · 0003 · Anlagen (Zeugnisse, Zertifikate) + Bewerbungsmappe (E21)
-- Wiederholbar: kann mehrfach ausgeführt werden.

-- Metadaten der hochgeladenen PDFs; die Dateien selbst liegen im privaten Bucket "anlagen"
create table if not exists public.documents (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  title text not null default '',
  kind text not null default 'sonstiges' check (kind in ('zeugnis', 'abschluss', 'zertifikat', 'sonstiges')),
  language text not null default '' check (language in ('', 'de', 'en')),  -- '' = passt zu jeder Bewerbung
  include_default boolean not null default false,                         -- standardmäßig in jeder Mappe
  storage_path text not null,                                             -- {user_id}/{uuid}.pdf
  file_name text not null default '',
  size_bytes bigint not null default 0,
  pages int not null default 0,
  sort_order double precision not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

drop trigger if exists touch on public.documents;
create trigger touch before update on public.documents for each row execute function public.touch_updated_at();

alter table public.documents enable row level security;
drop policy if exists owner on public.documents;
create policy owner on public.documents for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());

-- Auswahl pro Bewerbung: Liste von documents.id; null = Standardauswahl
alter table public.applications add column if not exists attachments jsonb;

-- Privater Speicher: jede Person sieht nur ihren eigenen Ordner {user_id}/…
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('anlagen', 'anlagen', false, 52428800, array['application/pdf'])
on conflict (id) do nothing;

drop policy if exists "anlagen owner" on storage.objects;
create policy "anlagen owner" on storage.objects for all to authenticated
  using (bucket_id = 'anlagen' and (storage.foldername(name))[1] = auth.uid()::text)
  with check (bucket_id = 'anlagen' and (storage.foldername(name))[1] = auth.uid()::text);
