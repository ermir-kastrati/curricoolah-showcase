-- curricoolah · 0002 · Aufgaben & Merkzettel (E20)
-- Wiederholbar: kann mehrfach ausgeführt werden.

create table if not exists public.tasks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  kind text not null default 'todo' check (kind in ('todo', 'merken')),
  text text not null,
  done boolean not null default false,
  sort_order double precision not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

drop trigger if exists touch on public.tasks;
create trigger touch before update on public.tasks for each row execute function public.touch_updated_at();

alter table public.tasks enable row level security;
drop policy if exists owner on public.tasks;
create policy owner on public.tasks for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());

do $$ begin
  if not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and tablename = 'tasks') then
    alter publication supabase_realtime add table public.tasks;
  end if;
end $$;
