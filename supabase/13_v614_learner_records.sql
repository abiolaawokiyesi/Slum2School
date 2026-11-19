-- ============================================================================
-- S2S People Portal v6.14.0 - Learner Records
-- Run once in Supabase: SQL Editor > New query > paste > Run. Safe to re-run.
-- Run after files 01 and 07.
--
-- Rules enforced by the database:
--   * Only the Super Admin gives access (rows in col 'access').
--   * Super Admin: everything.
--   * Records administrator, Head teacher, Education and Innovation Manager: all classes.
--   * Only the Head teacher, the Education and Innovation Manager and the Super Admin write scores.
--   * Teacher: own classes, attendance and checks. Not scores.
--   * View only: reads all classes, writes nothing.
-- ============================================================================

create table if not exists public.learner_docs (
    col         text not null,
    id          text not null,
    doc         jsonb not null default '{}'::jsonb,
    deleted     boolean not null default false,
    client_at   timestamptz not null default now(),
    updated_at  timestamptz not null default now(),
    updated_by  text,
    primary key (col, id)
);
create index if not exists idx_ld_updated on public.learner_docs (updated_at);
create index if not exists idx_ld_class   on public.learner_docs ((doc->>'classId'));
alter table public.learner_docs enable row level security;

create or replace function public.ld_touch() returns trigger language plpgsql as $$
begin new.updated_at := now(); return new; end $$;
drop trigger if exists ld_touch on public.learner_docs;
create trigger ld_touch before insert or update on public.learner_docs
    for each row execute function public.ld_touch();

create or replace function public.lr_is_super() returns boolean
    language sql stable security definer set search_path = public as $$
    select exists (select 1 from public.profiles where id = auth.uid() and user_type = 'superadmin');
$$;

-- this person's role in the access list: admin, head, edu, viewer, teacher, or null
create or replace function public.lr_role() returns text
    language plpgsql stable security definer set search_path = public as $$
declare me text; a jsonb;
begin
    if auth.uid() is null then return null; end if;
    if public.lr_is_super() then return 'super'; end if;
    select lower(email) into me from public.profiles where id = auth.uid();
    if me is null then return null; end if;
    select doc into a from public.learner_docs where col = 'access' and id = me and not deleted;
    return a->>'role';
end $$;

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

-- can write this row?
create or replace function public.lr_can_write(p_col text, p_doc jsonb) returns boolean
    language plpgsql stable security definer set search_path = public as $$
declare r text := public.lr_role();
begin
    if r is null or r = 'viewer' then return false; end if;
    if r = 'super' then return true; end if;
    if p_col = 'access' then return false; end if;
    if p_col = 'scores' then return r in ('head', 'edu'); end if;
    if r in ('admin', 'head', 'edu') then return true; end if;
    if r = 'teacher' then
        if p_col = 'audit' then return true; end if;
        return p_col in ('learners', 'att', 'checks', 'subs', 'cases', 'hh', 'leaver')
           and ( p_doc->>'classId' = any (public.lr_classes()) or p_doc->>'lastClassId' = any (public.lr_classes()) );
    end if;
    return false;
end $$;

drop policy if exists ld_select on public.learner_docs;
create policy ld_select on public.learner_docs for select to authenticated using (
    public.lr_role() in ('super', 'admin', 'head', 'edu', 'viewer')
    or ( public.lr_role() = 'teacher' and (
            col in ('cfg', 'classes', 'access')
         or ( col <> 'audit' and ( doc->>'classId' = any (public.lr_classes()) or doc->>'lastClassId' = any (public.lr_classes()) ) ) ) )
);

drop policy if exists ld_insert on public.learner_docs;
create policy ld_insert on public.learner_docs for insert to authenticated with check ( public.lr_can_write(col, doc) );

drop policy if exists ld_update on public.learner_docs;
create policy ld_update on public.learner_docs for update to authenticated
    using ( public.lr_can_write(col, doc) ) with check ( public.lr_can_write(col, doc) );
-- no delete policy: removals are soft (deleted = true).

-- closed to unapproved accounts too, if file 11 has been run
do $$
begin
    if exists (select 1 from pg_proc where proname = 'is_approved' and pronamespace = 'public'::regnamespace) then
        execute 'drop policy if exists s2s_approved_only on public.learner_docs';
        execute 'create policy s2s_approved_only on public.learner_docs as restrictive for all to authenticated using (public.is_approved()) with check (public.is_approved())';
    end if;
end $$;
