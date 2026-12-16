-- ============================================================================
--  S2S People Portal - v6.15 database update
--  SUPABASE - 15 - 13th month salary (one person, a department, or all staff)
--
--  Run in the Supabase SQL editor. Safe to run again. It only adds a new table;
--  no existing table, staff record or salary is touched.
--  Without it the 13th month still works on each device; it just does not sync.
-- ============================================================================

create table if not exists public.thirteenth_month (
    id           text primary key,                 -- T13-<year>-<staff id>
    year         int  not null,
    staff_id     text not null,
    staff_name   text,
    role         text,
    dept         text,                             -- department when it was raised
    base         text,                             -- 'gross' or 'basic'
    base_amount  numeric(14,2),                    -- the monthly figure it was worked from
    basis        text,                             -- 'full', 'prorata' or 'custom'
    months       numeric(6,2),
    gross        numeric(14,2) not null default 0,
    ded_mode     text,                             -- 'paye', 'all' or 'none'
    paye         numeric(14,2) default 0,
    pension      numeric(14,2) default 0,
    nhf          numeric(14,2) default 0,
    other        numeric(14,2) default 0,
    net          numeric(14,2) default 0,
    pay_period   text,                             -- e.g. 'December 2026'
    note         text,
    status       text default 'Pending',
    paid_on      date,
    created_by   text,
    created_at   timestamptz default now(),
    updated_at   timestamptz default now()
);

alter table public.thirteenth_month add column if not exists dept text;

alter table public.thirteenth_month enable row level security;

-- HR, the Executive Director and Finance only (the same people who can open Payroll)
drop policy if exists t13_all on public.thirteenth_month;
create policy t13_all on public.thirteenth_month
    for all using (public.can_view_payroll()) with check (public.can_view_payroll());

grant select, insert, update, delete on public.thirteenth_month to authenticated;
