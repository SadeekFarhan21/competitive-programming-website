-- Ideas for research, writing, algo and projects: each site's /new form
-- submits one, and its /ideas page lists them. All four sites go through
-- app/api/ideas/route.ts on algo.farhansadeek.com, which reads with the
-- publishable key and submits through submit_idea() below.
--
-- Anyone can read ideas. Only someone with the passcode can add one: the
-- table has no insert policy, so the only way in is submit_idea(), which
-- checks the passcode against a bcrypt hash kept in a schema the API can't
-- reach. Set or change the passcode with the statement at the end.

create extension if not exists pgcrypto with schema extensions;

create table if not exists public.ideas (
  id bigint generated always as identity primary key,
  site text not null check (site in ('research', 'writing', 'algo', 'projects')),
  title text not null check (char_length(title) between 1 and 200),
  body text not null default '' check (char_length(body) <= 5000),
  author text not null default 'Farhan' check (char_length(author) between 1 and 60),
  created_at timestamptz not null default now()
);

create index if not exists ideas_site_created_idx on public.ideas (site, created_at desc);

alter table public.ideas enable row level security;

drop policy if exists "Ideas are publicly readable" on public.ideas;
create policy "Ideas are publicly readable"
  on public.ideas for select
  to anon, authenticated
  using (true);

-- The passcode's hash, outside the API's schemas
create schema if not exists private;
revoke all on schema private from public, anon, authenticated;

create table if not exists private.idea_passcode (
  id boolean primary key default true check (id),
  hash text not null
);

create or replace function public.submit_idea(
  p_site text,
  p_title text,
  p_body text,
  p_author text,
  p_passcode text
)
returns public.ideas
language plpgsql
security definer
set search_path = ''
as $$
declare
  stored text;
  created public.ideas;
begin
  select hash into stored from private.idea_passcode where id;
  if stored is null
     or p_passcode is null
     or extensions.crypt(p_passcode, stored) <> stored then
    -- Slow down guessing
    perform pg_sleep(1);
    raise exception 'wrong passcode' using errcode = '28P01';
  end if;

  insert into public.ideas (site, title, body, author)
  values (
    p_site,
    btrim(p_title),
    coalesce(btrim(p_body), ''),
    coalesce(nullif(btrim(p_author), ''), 'Farhan')
  )
  returning * into created;

  return created;
end;
$$;

revoke all on function public.submit_idea(text, text, text, text, text) from public;
grant execute on function public.submit_idea(text, text, text, text, text) to anon, authenticated;

-- Set or change the passcode: run this on its own with your passcode in
-- place of the placeholder. Nothing can be submitted until it has been run.
--
-- insert into private.idea_passcode (id, hash)
-- values (true, extensions.crypt('YOUR-PASSCODE-HERE', extensions.gen_salt('bf')))
-- on conflict (id) do update set hash = excluded.hash;
