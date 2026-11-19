-- ============================================================================
-- S2S People Portal v6.14.0 - Daily Tracker (daily, weekly, monthly performance)
-- Run once in Supabase: SQL Editor > New query > paste > Run. Safe to re-run.
-- Run after files 01 and 07.
--
-- Who sees what:
--   * Each person: their own tasks.
--   * Line manager: their reports' tasks, and approves them.
--   * Super Admin, HR, Executive Director: everyone.
-- ============================================================================

create table if not exists public.perf_docs (
    col         text not null,                 -- staff, days, plans
    id          text not null,
    doc         jsonb not null default '{}'::jsonb,
    deleted     boolean not null default false,
    client_at   timestamptz not null default now(),
    updated_at  timestamptz not null default now(),
    updated_by  text,
    primary key (col, id)
);
create index if not exists idx_pd_updated on public.perf_docs (updated_at);
create index if not exists idx_pd_email   on public.perf_docs ((doc->>'email'));
create index if not exists idx_pd_lm      on public.perf_docs ((doc->>'lm'));
alter table public.perf_docs enable row level security;

create or replace function public.pd_touch() returns trigger language plpgsql as $$
begin new.updated_at := now(); return new; end $$;
drop trigger if exists pd_touch on public.perf_docs;
create trigger pd_touch before insert or update on public.perf_docs
    for each row execute function public.pd_touch();

create or replace function public.pd_all() returns boolean
    language sql stable security definer set search_path = public as $$
    select public.is_superadmin() or public.has_access(array['hr', 'ed', 'admin']);
$$;

drop policy if exists pd_select on public.perf_docs;
create policy pd_select on public.perf_docs for select to authenticated using (
    public.pd_all() or lower(doc->>'email') = lower(coalesce(public.my_email(), ''))
    or lower(doc->>'lm') = lower(coalesce(public.my_email(), ''))
);

drop policy if exists pd_insert on public.perf_docs;
create policy pd_insert on public.perf_docs for insert to authenticated with check (
    public.pd_all() or lower(doc->>'email') = lower(coalesce(public.my_email(), ''))
    or lower(doc->>'lm') = lower(coalesce(public.my_email(), ''))
);

drop policy if exists pd_update on public.perf_docs;
create policy pd_update on public.perf_docs for update to authenticated
using (
    public.pd_all() or lower(doc->>'email') = lower(coalesce(public.my_email(), ''))
    or lower(doc->>'lm') = lower(coalesce(public.my_email(), ''))
) with check (
    public.pd_all() or lower(doc->>'email') = lower(coalesce(public.my_email(), ''))
    or lower(doc->>'lm') = lower(coalesce(public.my_email(), ''))
);

do $$
begin
    if exists (select 1 from pg_proc where proname = 'is_approved' and pronamespace = 'public'::regnamespace) then
        execute 'drop policy if exists s2s_approved_only on public.perf_docs';
        execute 'create policy s2s_approved_only on public.perf_docs as restrictive for all to authenticated using (public.is_approved()) with check (public.is_approved())';
    end if;
end $$;
