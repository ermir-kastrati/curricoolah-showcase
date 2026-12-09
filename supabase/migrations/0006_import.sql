-- curricoolah · 0006 · Import-Schnittstelle für den Stellen-Scout (E26, n8n)
-- Wiederholbar: kann mehrfach ausgeführt werden.

-- Zugangs-Token für Automationen (n8n). Gespeichert wird nur der SHA-256-Hash, nie das Token selbst.
create table if not exists public.import_tokens (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  name text not null default '',
  token_sha256 text not null unique,
  revoked boolean not null default false,
  last_used_at timestamptz,
  created_at timestamptz not null default now()
);
alter table public.import_tokens enable row level security;
drop policy if exists owner on public.import_tokens;
create policy owner on public.import_tokens for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());

-- Legt Stellen für den Besitzer des Tokens an. Einzige Tür für Automationen:
-- prüft das Token, erkennt Dubletten (gleicher Link ohne ?/# oder gleiche Firma + Titel, auch aussortierte)
-- und legt neue Stellen als "neu" mit KI-Bewertung an. Darf sonst nichts.
create or replace function public.import_jobs(p_token_sha256 text, p_jobs jsonb)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user uuid;
  v_job jsonb;
  v_idx int := 0;
  v_url text;
  v_id uuid;
  v_existing uuid;
  v_created int := 0;
  v_dup int := 0;
  v_results jsonb := '[]'::jsonb;
begin
  select user_id into v_user from import_tokens where token_sha256 = p_token_sha256 and not revoked;
  if v_user is null then
    raise exception 'invalid_token' using errcode = '28000';
  end if;
  if jsonb_typeof(p_jobs) is distinct from 'array' then
    raise exception 'jobs_not_array' using errcode = '22023';
  end if;
  if jsonb_array_length(p_jobs) > 25 then
    raise exception 'too_many_jobs' using errcode = '22023';
  end if;
  update import_tokens set last_used_at = now() where token_sha256 = p_token_sha256;

  for v_job in select * from jsonb_array_elements(p_jobs) loop
    v_url := nullif(split_part(split_part(trim(coalesce(v_job->>'url', '')), '?', 1), '#', 1), '');
    v_existing := null;
    select id into v_existing from jobs
     where user_id = v_user
       and ((v_url is not null and split_part(split_part(url, '?', 1), '#', 1) = v_url)
         or (lower(trim(company)) = lower(trim(coalesce(v_job->>'company', '')))
             and lower(trim(title)) = lower(trim(coalesce(v_job->>'title', '')))))
     limit 1;

    if v_existing is not null then
      v_dup := v_dup + 1;
      v_results := v_results || jsonb_build_object('index', v_idx, 'status', 'duplicate', 'job_id', v_existing);
    else
      insert into jobs (user_id, title, company, location, url, source, status, link_status, industry, description, match_score, match, notes)
      values (
        v_user,
        coalesce(v_job->>'title', ''),
        coalesce(v_job->>'company', ''),
        coalesce(v_job->>'location', ''),
        coalesce(v_url, ''),
        'scout:' || coalesce(nullif(v_job->>'source', ''), 'unbekannt'),
        'neu',
        'ungeprueft',
        coalesce(v_job->>'industry', ''),
        coalesce(v_job->>'description', ''),
        (v_job->>'score')::int,
        jsonb_build_object(
          'summary', coalesce(v_job->>'summary', ''),
          'reasons', coalesce(v_job->'reasons', '[]'::jsonb),
          'gaps', coalesce(v_job->'gaps', '[]'::jsonb),
          'must_haves', coalesce(v_job->'must_haves', '[]'::jsonb),
          'scored_at', now(),
          'scored_by', 'stellen-scout'
        ),
        'Von KI bewertet (Stellen-Scout, n8n)'
      )
      returning id into v_id;
      v_created := v_created + 1;
      v_results := v_results || jsonb_build_object('index', v_idx, 'status', 'created', 'job_id', v_id);
    end if;
    v_idx := v_idx + 1;
  end loop;

  return jsonb_build_object('created', v_created, 'duplicates', v_dup, 'results', v_results);
end;
$$;

revoke all on function public.import_jobs(text, jsonb) from public;
grant execute on function public.import_jobs(text, jsonb) to anon, authenticated;
