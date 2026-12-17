begin;
create table public.junto_members (
  user_id uuid primary key references auth.users(id),
  display_name text not null,
  active boolean not null default true
);
alter table public.junto_members enable row level security;
revoke all on public.junto_members from public, anon, authenticated;
grant select on public.junto_members to authenticated;
create policy read_own_active_membership on public.junto_members
  for select to authenticated using (active and user_id = (select auth.uid()));
commit;
