-- Aviso diario para todos. Se puede correr más de una vez. Requiere tablas.sql.
-- Cada teléfono trae su propia llave, que solo sirve para avisarle a él. El texto lo escribe el teléfono: aquí no pasan rutinas ni historiales.
create table if not exists public.avisos (
  endpoint text primary key check (length(endpoint) < 1000 and endpoint ~ '^https://([a-z0-9-]+\.)*(push\.apple\.com|fcm\.googleapis\.com|push\.services\.mozilla\.com|notify\.windows\.com)/'),
  user_id uuid not null references auth.users on delete cascade,
  llave jsonb not null check (octet_length(llave::text) < 1000),
  tz text not null,
  hora smallint not null check (hora between 5 and 23),
  ultimo date,
  creado timestamptz not null default now()
);
create index if not exists avisos_user on public.avisos (user_id);
alter table public.avisos enable row level security;
revoke all on public.avisos from anon, authenticated;

-- Guarda o cambia el aviso de este teléfono. Si antes era de otra cuenta, pasa a la actual. Máximo 5 equipos por persona.
create or replace function public.guardar_aviso(p_endpoint text, p_llave jsonb, p_tz text, p_hora int) returns void
language plpgsql security definer set search_path = '' as $$
declare yo uuid := auth.uid(); hoy timestamp;
begin
  if yo is null then raise exception 'sin cuenta'; end if;
  if not exists (select 1 from pg_catalog.pg_timezone_names where name = p_tz) then raise exception 'zona horaria'; end if;
  if (select array_agg(k order by k) from jsonb_object_keys(p_llave) k) is distinct from array['crv','d','kty','x','y'] then raise exception 'llave'; end if;
  hoy := now() at time zone p_tz;
  -- Si la hora ya pasó, el primero llega mañana.
  insert into public.avisos (endpoint, user_id, llave, tz, hora, ultimo) values (p_endpoint, yo, p_llave, p_tz, p_hora, case when extract(hour from hoy) >= p_hora then hoy::date end)
  on conflict (endpoint) do update set user_id = excluded.user_id, llave = excluded.llave, tz = excluded.tz, hora = excluded.hora,
    ultimo = case when public.avisos.hora = excluded.hora and public.avisos.tz = excluded.tz then public.avisos.ultimo else excluded.ultimo end;
  delete from public.avisos where user_id = yo and endpoint not in (select endpoint from public.avisos where user_id = yo order by (endpoint = p_endpoint) desc, creado desc limit 5);
end $$;
create or replace function public.quitar_aviso(p_endpoint text) returns void
language sql security definer set search_path = '' as $$ delete from public.avisos where endpoint = p_endpoint and user_id = auth.uid(); $$;

-- Entrega los que tocan ahora y los marca en el mismo paso: llamarla dos veces no avisa dos veces. Hasta 2 horas de atraso.
create or replace function public.tomar_avisos() returns table (endpoint text, llave jsonb)
language sql security definer set search_path = '' as $$
  with tocan as (
    select a.endpoint, (now() at time zone a.tz)::date as dia from public.avisos a
    where extract(hour from now() at time zone a.tz) between a.hora and a.hora + 1 and (a.ultimo is null or a.ultimo < (now() at time zone a.tz)::date)
    order by a.endpoint limit 500 for update skip locked)
  update public.avisos a set ultimo = t.dia from tocan t where a.endpoint = t.endpoint returning a.endpoint, a.llave;
$$;
create or replace function public.borrar_vencidos(p_endpoints text[]) returns void
language sql security definer set search_path = '' as $$ delete from public.avisos where endpoint = any (p_endpoints); $$;

revoke all on function public.guardar_aviso(text, jsonb, text, int), public.quitar_aviso(text), public.tomar_avisos(), public.borrar_vencidos(text[]) from public, anon, authenticated;
grant execute on function public.guardar_aviso(text, jsonb, text, int), public.quitar_aviso(text) to authenticated;
grant execute on function public.tomar_avisos(), public.borrar_vencidos(text[]) to service_role;
notify pgrst, 'reload schema';
