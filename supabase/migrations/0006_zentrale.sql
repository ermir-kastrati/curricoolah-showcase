-- curricoolah · 0006 · Zentrale (Inbox + Privates)
-- Zwei Tabellen für die "Zentrale"-App (~/zentrale), die hier wohnt, weil sie
-- dasselbe Supabase-Projekt wie curricoolah mitnutzt statt ein eigenes zu brauchen.
-- Wiederholbar: kann mehrfach ausgeführt werden.

create table if not exists public.inbox (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  text text not null,
  created_at timestamptz not null default now()
);

alter table public.inbox enable row level security;
drop policy if exists owner on public.inbox;
create policy owner on public.inbox for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());

do $$ begin
  if not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and tablename = 'inbox') then
    alter publication supabase_realtime add table public.inbox;
  end if;
end $$;

-- gleiches Schema wie public.tasks, nur eigener Bereich ("Privates")
create table if not exists public.privat (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  kind text not null default 'todo' check (kind in ('todo', 'merken')),
  text text not null,
  done boolean not null default false,
  sort_order double precision not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

drop trigger if exists touch on public.privat;
create trigger touch before update on public.privat for each row execute function public.touch_updated_at();

alter table public.privat enable row level security;
drop policy if exists owner on public.privat;
create policy owner on public.privat for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());

do $$ begin
  if not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and tablename = 'privat') then
    alter publication supabase_realtime add table public.privat;
  end if;
end $$;
