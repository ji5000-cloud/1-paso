-- Pégalo en Supabase → SQL Editor → Run. Se puede correr más de una vez.
create table if not exists public.datos (
  user_id uuid primary key default auth.uid() references auth.users on delete cascade,
  estado jsonb not null check (octet_length(estado::text) < 4000000),
  actualizado timestamptz not null default now()
);
alter table public.datos enable row level security;
revoke all on public.datos from anon, authenticated;
grant select, insert, update, delete on public.datos to authenticated;
drop policy if exists "cada quien lo suyo" on public.datos;
create policy "cada quien lo suyo" on public.datos for all to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
notify pgrst, 'reload schema';
