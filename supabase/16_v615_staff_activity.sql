-- ============================================================================
--  S2S People Portal - v6.15 database update
--  SUPABASE - 16 - staff activity report
--
--  Run in the Supabase SQL editor. Safe to run again. Adds one new table.
--  Each device sends one small summary per person per day: when they were first
--  and last active, how long, which pages, how many sessions, and which device.
--  No typed text, no screens, no document contents are stored.
--  Without this file the report still works, but only shows the device it is opened on.
-- ============================================================================

create table if not exists public.staff_activity (
    email         text        not null,
    work_date     date        not null,
    device_id     text        not null,
    name          text,
    staff_id      text,
    dept          text,
    device_label  text,                 -- e.g. 'Windows · Chrome (installed app)'
    first_seen    timestamptz,
    last_seen     timestamptz,
    active_secs   int         default 0,
    sessions      int         default 0,
    actions       int         default 0,
    pages         jsonb       default '{}'::jsonb,   -- seconds on each page
    visits        jsonb       default '{}'::jsonb,   -- times each page was opened
    app_version   text,
    updated_at    timestamptz default now(),
    primary key (email, work_date, device_id)
);

create index if not exists staff_activity_date_idx on public.staff_activity (work_date);

alter table public.staff_activity enable row level security;

-- everyone writes only their own summary
drop policy if exists sa_insert on public.staff_activity;
create policy sa_insert on public.staff_activity
    for insert with check (lower(email) = lower(coalesce(public.my_email(), '')));
drop policy if exists sa_update on public.staff_activity;
create policy sa_update on public.staff_activity
    for update using (lower(email) = lower(coalesce(public.my_email(), '')))
               with check (lower(email) = lower(coalesce(public.my_email(), '')));

-- you can read your own; HR, the Executive Director and admins read everyone's
drop policy if exists sa_select on public.staff_activity;
create policy sa_select on public.staff_activity
    for select using (lower(email) = lower(coalesce(public.my_email(), '')) or public.is_admin());

-- only HR (Super Admin) can remove records, for example to clear out old months
drop policy if exists sa_delete on public.staff_activity;
create policy sa_delete on public.staff_activity
    for delete using (public.is_superadmin());

grant select, insert, update, delete on public.staff_activity to authenticated;
