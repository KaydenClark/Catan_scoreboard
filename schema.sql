create table public.rooms (
 code text primary key, version bigint not null default 1,
 state jsonb not null, updated_at timestamptz not null default now()
);
alter table public.rooms enable row level security;
revoke all on public.rooms from anon,authenticated,public;
grant select,insert,update,delete on public.rooms to service_role;
create extension if not exists pg_cron;
select cron.schedule('expire-inactive-rooms','12 * * * *',$$delete from public.rooms where updated_at < now() - interval '48 hours'$$);
