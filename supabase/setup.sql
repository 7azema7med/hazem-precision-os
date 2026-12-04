-- Gym OS: run ONCE in Supabase Dashboard > SQL Editor. Safe to re-run.
create table if not exists public.gymos_records (
  user_id   uuid not null default auth.uid() references auth.users(id) on delete cascade,
  key       text not null check (key ~ '^(profile|settings|grocery|freeze|prs|custom|plan|(day|arch|body):[0-9]{4}-[0-9]{2}-[0-9]{2}|hist:[A-Za-z0-9_-]{1,40})$'),
  data      jsonb,
  deleted   boolean not null default false,
  schema    int not null default 2,
  updated_at timestamptz not null default now(),
  synced_at  timestamptz not null default now(),
  primary key (user_id, key),
  check (pg_column_size(data) < 524288)
);
create index if not exists gymos_records_sync_idx on public.gymos_records (user_id, synced_at);
alter table public.gymos_records enable row level security;
drop policy if exists "own rows select" on public.gymos_records;
drop policy if exists "own rows insert" on public.gymos_records;
drop policy if exists "own rows update" on public.gymos_records;
drop policy if exists "own rows delete" on public.gymos_records;
create policy "own rows select" on public.gymos_records for select to authenticated using (user_id = auth.uid());
create policy "own rows insert" on public.gymos_records for insert to authenticated with check (user_id = auth.uid());
create policy "own rows update" on public.gymos_records for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "own rows delete" on public.gymos_records for delete to authenticated using (user_id = auth.uid());
revoke all on public.gymos_records from anon;
grant select, insert, update, delete on public.gymos_records to authenticated;

-- Last-write-wins guard + server cursor (robust to wrong device clocks)
create or replace function public.gymos_guard() returns trigger language plpgsql as $$
begin
  if new.updated_at > now() + interval '1 day' then new.updated_at := now(); end if;
  if tg_op = 'UPDATE' and new.updated_at < old.updated_at then return null; end if;
  new.synced_at := clock_timestamp();
  return new;
end $$;
drop trigger if exists gymos_guard_t on public.gymos_records;
create trigger gymos_guard_t before insert or update on public.gymos_records for each row execute function public.gymos_guard();

-- Keep-alive: public, no personal data
create table if not exists public.keepalive (id int primary key, note text not null default 'ok', last_ping timestamptz not null default now());
insert into public.keepalive (id) values (1) on conflict do nothing;
alter table public.keepalive enable row level security;
drop policy if exists "anon read keepalive" on public.keepalive;
create policy "anon read keepalive" on public.keepalive for select to anon, authenticated using (true);
grant select on public.keepalive to anon, authenticated;
create or replace function public.ping() returns timestamptz language sql security definer set search_path = public as $$
  update public.keepalive set last_ping = now() where id = 1 returning last_ping;
$$;
revoke all on function public.ping() from public;
grant execute on function public.ping() to anon, authenticated;
