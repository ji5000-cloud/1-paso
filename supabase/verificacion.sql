-- Profes verificados por el dueño y eliminar la cuenta. Se puede correr más de una vez. Requiere profes.sql.
-- El dueño se agrega a mano, sin dejar su correo aquí: insert into public.admins select id from auth.users where email = '…';
create table if not exists public.admins (user_id uuid primary key references auth.users on delete cascade);
alter table public.admins enable row level security;
revoke all on public.admins from anon, authenticated;

alter table public.profes add column if not exists estado text not null default 'pendiente' check (estado in ('pendiente', 'verificado', 'rechazado'));
alter table public.profes add column if not exists acredita text not null default '' check (length(acredita) <= 500);
alter table public.profes add column if not exists pedido timestamptz not null default now();

drop function if exists public.ser_profe(text);
-- Pide ser profe o corrige la solicitud. Ya verificado, el nombre no se cambia.
create or replace function public.pedir_profe(p_nombre text, p_acredita text) returns void
language plpgsql security definer set search_path = '' as $$
declare yo uuid := auth.uid(); c text; letras constant text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  e text := case when exists (select 1 from public.admins where user_id = yo) then 'verificado' else 'pendiente' end;
begin
  if yo is null then raise exception 'sin cuenta'; end if;
  if length(trim(p_nombre)) < 2 or length(trim(p_acredita)) < 10 then raise exception 'incompleto'; end if;
  if exists (select 1 from public.profes where user_id = yo and estado = 'verificado') then return; end if;
  update public.profes set nombre = left(trim(p_nombre), 60), acredita = left(trim(p_acredita), 500), estado = e, pedido = now() where user_id = yo;
  if found then return; end if;
  for intento in 1..20 loop
    select string_agg(substr(letras, 1 + get_byte(b, i) % 32, 1), '') into c
      from (select decode(replace(gen_random_uuid()::text, '-', ''), 'hex') as b) x, generate_series(0, 5) as i;
    begin
      insert into public.profes (user_id, codigo, nombre, acredita, estado) values (yo, c, left(trim(p_nombre), 60), left(trim(p_acredita), 500), e); return;
    exception when unique_violation then
      if exists (select 1 from public.profes where user_id = yo) then return; end if;
    end;
  end loop;
  raise exception 'sin codigo';
end $$;

drop function if exists public.por_revisar();
create function public.por_revisar() returns table (id uuid, nombre text, acredita text, correo text, pedido timestamptz)
language sql stable security definer set search_path = '' as $$
  select p.user_id, p.nombre, p.acredita, u.email::text, p.pedido from public.profes p join auth.users u on u.id = p.user_id
  where p.estado = 'pendiente' and exists (select 1 from public.admins where user_id = (select auth.uid())) order by p.pedido limit 100;
$$;
-- p_pedido: la solicitud que vio el dueño. Si la persona la cambió después, no se resuelve y devuelve false.
drop function if exists public.resolver_profe(uuid, boolean);
create or replace function public.resolver_profe(p_id uuid, p_ok boolean, p_pedido timestamptz) returns boolean
language plpgsql security definer set search_path = '' as $$
begin
  if not exists (select 1 from public.admins where user_id = auth.uid()) then raise exception 'solo el dueño'; end if;
  update public.profes set estado = case when p_ok then 'verificado' else 'rechazado' end where user_id = p_id and pedido = p_pedido;
  return found;
end $$;

-- Solo los profes verificados reciben alumnos, los ven y les mandan rutinas.
create or replace function public.unirme(p_codigo text, p_nombre text, p_perfil boolean) returns text
language plpgsql security definer set search_path = '' as $$
declare yo uuid := auth.uid(); p public.profes;
begin
  if yo is null then raise exception 'sin cuenta'; end if;
  select * into p from public.profes where codigo = upper(regexp_replace(p_codigo, '\s', '', 'g')) and estado = 'verificado';
  if p.user_id is null or p.user_id = yo then return null; end if;
  delete from public.vinculos where alumno = yo;
  insert into public.vinculos (alumno, profe, alumno_nombre, profe_nombre, comparte_perfil) values (yo, p.user_id, left(trim(p_nombre), 60), p.nombre, coalesce(p_perfil, false));
  return p.nombre;
end $$;
create or replace function public.mis_alumnos() returns table (alumno uuid, nombre text, ultimo numeric)
language sql stable security definer set search_path = '' as $$
  select v.alumno, v.alumno_nombre, case when jsonb_typeof(d.estado -> 'history' -> -1 -> 'end') = 'number' then (d.estado -> 'history' -> -1 ->> 'end')::numeric end
  from public.vinculos v join public.profes p on p.user_id = v.profe and p.estado = 'verificado' left join public.datos d on d.user_id = v.alumno
  where v.profe = (select auth.uid()) order by 2;
$$;
-- Datos para el profe: la edad y el basal ya calculados. La fecha de nacimiento y el sexo no salen de aquí.
create or replace function public.datos_para_profe(p jsonb) returns jsonb
language sql stable set search_path = '' as $$
  select jsonb_build_object('height', h, 'weight', w, 'age', a, 'basal', case when a >= 18 and s in ('hombre', 'mujer') then round(10 * w + 6.25 * h - 5 * a + case s when 'hombre' then 5 else -161 end) end)
  from (select case when jsonb_typeof(p -> 'height') = 'number' then (p ->> 'height')::numeric end as h, case when jsonb_typeof(p -> 'weight') = 'number' then (p ->> 'weight')::numeric end as w, p ->> 'sex' as s,
    case when p ->> 'birth' ~ '^\d{4}-\d{2}-\d{2}$' then to_char(hoy, 'YYYY')::int - left(p ->> 'birth', 4)::int - (to_char(hoy, 'MM-DD') < substr(p ->> 'birth', 6))::int end as a
    from (select now() at time zone 'America/Santiago' as hoy) t) x;
$$;
revoke all on function public.datos_para_profe(jsonb) from public, anon, authenticated;
create or replace function public.ver_alumno(p_alumno uuid) returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('nombre', v.alumno_nombre, 'days', coalesce(d.estado -> 'days', '[]'), 'history', coalesce(d.estado -> 'history', '[]'),
    'profile', case when v.comparte_perfil then public.datos_para_profe(d.estado -> 'profile') end)
  from public.vinculos v join public.profes p on p.user_id = v.profe and p.estado = 'verificado' left join public.datos d on d.user_id = v.alumno
  where v.alumno = p_alumno and v.profe = (select auth.uid());
$$;
drop policy if exists "mandar rutina" on public.rutinas;
create policy "mandar rutina" on public.rutinas for insert to authenticated with check (profe = (select auth.uid()) and exists (select 1 from public.profes where user_id = (select auth.uid()) and estado = 'verificado'));
drop policy if exists "cambiar rutina" on public.rutinas;
create policy "cambiar rutina" on public.rutinas for update to authenticated using (profe = (select auth.uid())) with check (profe = (select auth.uid()) and exists (select 1 from public.profes where user_id = (select auth.uid()) and estado = 'verificado'));

-- Elimina la cuenta de quien la pide, con todo lo suyo.
create or replace function public.eliminar_cuenta() returns void
language sql security definer set search_path = '' as $$ delete from auth.users where id = auth.uid(); $$;

revoke all on function public.pedir_profe(text, text), public.por_revisar(), public.resolver_profe(uuid, boolean, timestamptz), public.eliminar_cuenta() from public, anon;
grant execute on function public.pedir_profe(text, text), public.por_revisar(), public.resolver_profe(uuid, boolean, timestamptz), public.eliminar_cuenta() to authenticated;
notify pgrst, 'reload schema';
