-- Noticias del inicio: las escribe el dueño y las lee cualquiera. Se puede correr más de una vez. Requiere verificacion.sql.
create table if not exists public.noticias (
  id uuid primary key default gen_random_uuid(),
  titulo text not null check (length(titulo) between 1 and 80),
  texto text not null check (length(texto) between 1 and 600),
  creado timestamptz not null default now()
);
alter table public.noticias enable row level security;
revoke all on public.noticias from anon, authenticated;
grant select on public.noticias to anon, authenticated;
drop policy if exists "leer noticias" on public.noticias;
create policy "leer noticias" on public.noticias for select to anon, authenticated using (true);

create or replace function public.soy_dueno() returns boolean
language sql stable security definer set search_path = '' as $$ select exists (select 1 from public.admins where user_id = auth.uid()); $$;
create or replace function public.publicar_noticia(p_titulo text, p_texto text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not public.soy_dueno() then raise exception 'solo el dueño'; end if;
  insert into public.noticias (titulo, texto) values (trim(p_titulo), trim(p_texto));
end $$;
create or replace function public.borrar_noticia(p_id uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not public.soy_dueno() then raise exception 'solo el dueño'; end if;
  delete from public.noticias where id = p_id;
end $$;
revoke all on function public.soy_dueno(), public.publicar_noticia(text, text), public.borrar_noticia(uuid) from public, anon;
grant execute on function public.soy_dueno(), public.publicar_noticia(text, text), public.borrar_noticia(uuid) to authenticated;
notify pgrst, 'reload schema';
