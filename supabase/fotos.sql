-- Fotos de perfil entre un profe verificado y sus alumnos. Nadie más las recibe. Se puede correr más de una vez. Requiere verificacion.sql.
-- Interna: entrega la foto solo si es un JPEG pequeño, igual que readFace en js/core.js.
create or replace function public.foto_de(p_user uuid) returns text
language sql stable set search_path = '' as $$
  select f from (select estado -> 'profile' ->> 'photo' as f from public.datos where user_id = p_user) x where length(f) <= 60000 and f ~ '^data:image/jpeg;base64,[A-Za-z0-9+/]+=*$';
$$;
create or replace function public.fotos_alumnos() returns table (alumno uuid, foto text)
language sql stable security definer set search_path = '' as $$
  select v.alumno, f.foto from public.vinculos v join public.profes p on p.user_id = v.profe and p.estado = 'verificado'
  cross join lateral (select public.foto_de(v.alumno) as foto) f where v.profe = (select auth.uid()) and f.foto is not null;
$$;
create or replace function public.foto_profe() returns text
language sql stable security definer set search_path = '' as $$
  select public.foto_de(v.profe) from public.vinculos v join public.profes p on p.user_id = v.profe and p.estado = 'verificado' where v.alumno = (select auth.uid()) limit 1;
$$;
revoke all on function public.foto_de(uuid), public.fotos_alumnos(), public.foto_profe() from public, anon, authenticated;
grant execute on function public.fotos_alumnos(), public.foto_profe() to authenticated;
notify pgrst, 'reload schema';
