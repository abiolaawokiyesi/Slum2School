-- ============================================================================
-- S2S People Portal v6.14.0 - Learner Records (Early Class to SSS 3)
-- Run once in Supabase: SQL Editor -> New query -> paste -> Run. Safe to re-run.
-- Needs files 01 and 07 to have been run first.
--
-- Without this file the Learner Records module still works: every device keeps
-- its own records. With it, records from every teacher's phone or laptop come
-- together in the cloud, and the database itself enforces who may see what:
--   * HR, the Executive Director, Admins and anyone HR names "Records administrator"
--     see every learner.
--   * A teacher sees and changes only the classes HR assigned to them.
--   * Nobody else can read or write anything here.
-- ============================================================================

create table if not exists public.learner_docs (
    col         text not null,                       -- learners, classes, att, scores, checks, subs, cases, hh, leaver, audit, access, cfg
    id          text not null,
    doc         jsonb not null default '{}'::jsonb,
    deleted     boolean not null default false,
    client_at   timestamptz not null default now(),  -- when the person made the change (for conflict handling)
    updated_at  timestamptz not null default now(),  -- when the server received it (used to download only what is new)
    updated_by  text,
    primary key (col, id)
);
create index if not exists idx_ld_updated on public.learner_docs (updated_at);
create index if not exists idx_ld_class   on public.learner_docs ((doc->>'classId'));
alter table public.learner_docs enable row level security;

create or replace function public.ld_touch() returns trigger
    language plpgsql as $$
begin new.updated_at := now(); return new; end $$;
drop trigger if exists ld_touch on public.learner_docs;
create trigger ld_touch before insert or update on public.learner_docs
    for each row execute function public.ld_touch();

-- who is this person for learner records?  'admin' | 'teacher' | null
create or replace function public.lr_level() returns text
    language plpgsql stable security definer set search_path = public as $$
declare me text; a jsonb;
begin
    if auth.uid() is null then return null; end if;
    if public.is_superadmin() or public.has_access(array['hr','ed','admin']) then return 'admin'; end if;
    select lower(email) into me from public.profiles where id = auth.uid();
    if me is null then return null; end if;
    select doc into a from public.learner_docs where col = 'access' and id = me and not deleted;
    if a is null then return null; end if;
    return case when a->>'role' = 'admin' then 'admin' when a->>'role' = 'teacher' then 'teacher' else null end;
end $$;

-- the class ids a teacher looks after
create or replace function public.lr_classes() returns text[]
    language plpgsql stable security definer set search_path = public as $$
declare me text; a jsonb;
begin
    select lower(email) into me from public.profiles where id = auth.uid();
    if me is null then return array[]::text[]; end if;
    select doc into a from public.learner_docs where col = 'access' and id = me and not deleted;
    if a is null then return array[]::text[]; end if;
    return coalesce(array(select jsonb_array_elements_text(coalesce(a->'classes', '[]'::jsonb))), array[]::text[]);
end $$;

drop policy if exists ld_select on public.learner_docs;
create policy ld_select on public.learner_docs for select to authenticated using (
    public.lr_level() = 'admin'
    or ( public.lr_level() = 'teacher' and (
            col in ('cfg', 'classes', 'access')
         or ( col <> 'audit' and ( doc->>'classId' = any (public.lr_classes()) or doc->>'lastClassId' = any (public.lr_classes()) ) ) ) )
);

drop policy if exists ld_insert on public.learner_docs;
create policy ld_insert on public.learner_docs for insert to authenticated with check (
    public.lr_level() = 'admin'
    or ( public.lr_level() = 'teacher' and (
            col = 'audit'
         or ( col in ('learners', 'att', 'scores', 'checks', 'subs', 'cases', 'hh', 'leaver')
              and ( doc->>'classId' = any (public.lr_classes()) or doc->>'lastClassId' = any (public.lr_classes()) ) ) ) )
);

drop policy if exists ld_update on public.learner_docs;
create policy ld_update on public.learner_docs for update to authenticated
using (
    public.lr_level() = 'admin'
    or ( public.lr_level() = 'teacher' and col in ('learners', 'att', 'scores', 'checks', 'subs', 'cases', 'hh', 'leaver')
         and ( doc->>'classId' = any (public.lr_classes()) or doc->>'lastClassId' = any (public.lr_classes()) ) )
)
with check (
    public.lr_level() = 'admin'
    or ( public.lr_level() = 'teacher' and col in ('learners', 'att', 'scores', 'checks', 'subs', 'cases', 'hh', 'leaver')
         and ( doc->>'classId' = any (public.lr_classes()) or doc->>'lastClassId' = any (public.lr_classes()) ) )
);
-- no delete policy on purpose: removals are soft (deleted = true) and stay in the audit trail.

-- if file 11 (HR approval of new accounts) has been run, learner data is closed to unapproved accounts too
do $$
begin
    if exists (select 1 from pg_proc where proname = 'is_approved' and pronamespace = 'public'::regnamespace) then
        execute 'drop policy if exists s2s_approved_only on public.learner_docs';
        execute 'create policy s2s_approved_only on public.learner_docs as restrictive for all to authenticated using (public.is_approved()) with check (public.is_approved())';
    end if;
end $$;

-- realtime is not needed: the app downloads what is new every two minutes and when you press Sync.
-- check:  select col, count(*) from public.learner_docs group by col order by col;
