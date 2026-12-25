create or replace function public.valid_grades(g jsonb) returns boolean
language sql immutable set search_path = '' as $$
  select case when jsonb_typeof(g) <> 'object' then false else not exists (
    select 1 from jsonb_each(g) e
    where not case
      when jsonb_typeof(e.value) <> 'number' then false
      when e.key = 'pr' then (e.value)::numeric between 0 and 20
      when e.key ~ '^[12]_[0-3]$' then (e.value)::numeric between 0 and 10
      when e.key ~ '^[12]_4$' then (e.value)::numeric between 0 and 60
      else false end
  ) end
$$;

create table public.students (
  id uuid primary key default gen_random_uuid(),
  owner uuid not null default auth.uid() references auth.users(id) on delete cascade,
  num integer not null check (num > 0),
  name text not null check (char_length(name) between 1 and 200),
  class text not null check (char_length(class) between 1 and 50),
  grades jsonb not null default '{}'::jsonb check (public.valid_grades(grades)),
  plan jsonb check (plan is null or (jsonb_typeof(plan) = 'object' and pg_column_size(plan) < 20000)),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index students_owner_class_idx on public.students (owner, class);

create table public.settings (
  owner uuid primary key default auth.uid() references auth.users(id) on delete cascade,
  data jsonb not null default '{}'::jsonb check (jsonb_typeof(data) = 'object' and pg_column_size(data) < 20000),
  updated_at timestamptz not null default now()
);

create or replace function public.touch_updated_at() returns trigger
language plpgsql set search_path = '' as $$
begin new.updated_at := now(); return new; end $$;
create trigger students_touch before update on public.students for each row execute function public.touch_updated_at();
create trigger settings_touch before update on public.settings for each row execute function public.touch_updated_at();

alter table public.students enable row level security;
alter table public.settings enable row level security;

revoke all on public.students, public.settings from anon, authenticated;
grant select, insert, update, delete on public.students, public.settings to authenticated;
revoke execute on function public.touch_updated_at() from public, anon, authenticated;

create policy students_select on public.students for select to authenticated using ((select auth.uid()) = owner);
create policy students_insert on public.students for insert to authenticated with check ((select auth.uid()) = owner);
create policy students_update on public.students for update to authenticated using ((select auth.uid()) = owner) with check ((select auth.uid()) = owner);
create policy students_delete on public.students for delete to authenticated using ((select auth.uid()) = owner);

create policy settings_select on public.settings for select to authenticated using ((select auth.uid()) = owner);
create policy settings_insert on public.settings for insert to authenticated with check ((select auth.uid()) = owner);
create policy settings_update on public.settings for update to authenticated using ((select auth.uid()) = owner) with check ((select auth.uid()) = owner);
create policy settings_delete on public.settings for delete to authenticated using ((select auth.uid()) = owner);
