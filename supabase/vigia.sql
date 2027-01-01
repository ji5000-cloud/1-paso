-- Vigía: guarda el resultado de cada revisión y avisa al dueño cuando algo se cae o se arregla. Requiere avisos.sql, verificacion.sql e interno.sql.
create table if not exists interno.vigia (id int primary key default 1 check (id = 1), turno timestamptz, revisado timestamptz, fallas jsonb not null default '[]', cambio timestamptz);
alter table interno.vigia enable row level security;
revoke all on interno.vigia from public, anon, authenticated;
insert into interno.vigia (id) values (1) on conflict do nothing;

create or replace function public.vigia_turno() returns boolean
language plpgsql security definer set search_path = '' as $$
begin update interno.vigia set turno = now() where turno is null or turno < now() - interval '50 minutes'; return found; end $$;

-- Devuelve los teléfonos del dueño solo si el estado cambió: se cayó algo o volvió a funcionar.
create or replace function public.vigia_guardar(p_fallas jsonb) returns table (endpoint text, llave jsonb)
language plpgsql security definer set search_path = '' as $$
declare antes jsonb; mal boolean := jsonb_array_length(p_fallas) > 0;
begin
  select v.fallas into antes from interno.vigia v where v.id = 1 for update;
  update interno.vigia v set revisado = now(), fallas = p_fallas, cambio = case when (jsonb_array_length(antes) > 0) <> mal then now() else v.cambio end where v.id = 1;
  if (jsonb_array_length(antes) > 0) = mal then return; end if;
  if mal then insert into interno.bitacora (agente, tipo, gravedad, titulo, detalle) values ('Vigía', 'hallazgo', 'alta', 'Algo dejó de funcionar', p_fallas::text);
  else update interno.bitacora b set estado = 'cerrado', cambiado = now() where b.agente = 'Vigía' and b.tipo = 'hallazgo' and b.estado = 'abierto'; end if;
  return query select a.endpoint, a.llave from public.avisos a join public.admins d on d.user_id = a.user_id;
end $$;
-- Público a través de la función: solo nombres de lo que falla y cuándo.
create or replace function public.vigia_estado() returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('fallas', coalesce((select jsonb_agg(f -> 'nombre') from jsonb_array_elements(v.fallas) f), '[]'), 'revisado', v.revisado, 'reciente', coalesce(v.cambio > now() - interval '15 minutes', false)) from interno.vigia v;
$$;
revoke all on function public.vigia_turno(), public.vigia_guardar(jsonb), public.vigia_estado() from public, anon, authenticated;
grant execute on function public.vigia_turno(), public.vigia_guardar(jsonb), public.vigia_estado() to service_role;
notify pgrst, 'reload schema';
