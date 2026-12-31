-- Profes y alumnos. Requiere tablas.sql. Si lo corres de nuevo, corre siempre después verificacion.sql: sin eso, cualquiera recibe alumnos sin estar verificado.
create table if not exists public.profes (
  user_id uuid primary key references auth.users on delete cascade,
  codigo text not null unique check (codigo ~ '^[A-Z2-9]{6}$'),
  nombre text not null check (length(nombre) between 1 and 60)
);
-- Un alumno tiene un solo profe. Se une él mismo con el código y puede irse cuando quiera.
create table if not exists public.vinculos (
  alumno uuid primary key references auth.users on delete cascade,
  profe uuid not null references public.profes on delete cascade,
  alumno_nombre text not null check (length(alumno_nombre) between 1 and 60),
  profe_nombre text not null,
  comparte_perfil boolean not null default false,
  creado timestamptz not null default now(),
  unique (profe, alumno), check (profe <> alumno)
);
create table if not exists public.rutinas (
  profe uuid not null default auth.uid(),
  alumno uuid not null,
  dias jsonb not null check (jsonb_typeof(dias) = 'array' and octet_length(dias::text) < 300000),
  nota text not null default '' check (length(nota) <= 500),
  creado timestamptz not null default now(),
  primary key (profe, alumno),
  foreign key (profe, alumno) references public.vinculos (profe, alumno) on delete cascade
);
alter table public.profes enable row level security;
alter table public.vinculos enable row level security;
alter table public.rutinas enable row level security;
revoke all on public.profes, public.vinculos, public.rutinas from anon, authenticated;
grant select on public.profes to authenticated;
grant select, delete, update (comparte_perfil) on public.vinculos to authenticated;
grant select, insert, update, delete on public.rutinas to authenticated;

drop policy if exists "mi codigo" on public.profes;
create policy "mi codigo" on public.profes for select to authenticated using (user_id = (select auth.uid()));
drop policy if exists "ver mi vinculo" on public.vinculos;
create policy "ver mi vinculo" on public.vinculos for select to authenticated using ((select auth.uid()) in (alumno, profe));
drop policy if exists "terminar mi vinculo" on public.vinculos;
create policy "terminar mi vinculo" on public.vinculos for delete to authenticated using ((select auth.uid()) in (alumno, profe));
drop policy if exists "el alumno decide" on public.vinculos;
create policy "el alumno decide" on public.vinculos for update to authenticated using (alumno = (select auth.uid())) with check (alumno = (select auth.uid()));
drop policy if exists "ver rutina" on public.rutinas;
create policy "ver rutina" on public.rutinas for select to authenticated using ((select auth.uid()) in (alumno, profe));
drop policy if exists "mandar rutina" on public.rutinas;
create policy "mandar rutina" on public.rutinas for insert to authenticated with check (profe = (select auth.uid()));
drop policy if exists "cambiar rutina" on public.rutinas;
create policy "cambiar rutina" on public.rutinas for update to authenticated using (profe = (select auth.uid())) with check (profe = (select auth.uid()));
drop policy if exists "quitar rutina" on public.rutinas;
create policy "quitar rutina" on public.rutinas for delete to authenticated using ((select auth.uid()) in (alumno, profe));

-- Da el código del profe; lo crea la primera vez.
create or replace function public.ser_profe(p_nombre text) returns text
language plpgsql security definer set search_path = '' as $$
declare yo uuid := auth.uid(); c text; letras constant text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
begin
  if yo is null then raise exception 'sin cuenta'; end if;
  update public.profes set nombre = left(trim(p_nombre), 60) where user_id = yo returning codigo into c;
  if c is not null then return c; end if;
  loop
    select string_agg(substr(letras, 1 + get_byte(b, i) % 32, 1), '') into c
      from (select decode(replace(gen_random_uuid()::text, '-', ''), 'hex') as b) x, generate_series(0, 5) as i;
    begin
      insert into public.profes values (yo, c, left(trim(p_nombre), 60)); return c;
    exception when unique_violation then
      if exists (select 1 from public.profes where user_id = yo) then return (select codigo from public.profes where user_id = yo); end if;
    end;
  end loop;
end $$;

-- El alumno se une con el código. Si tenía otro profe, lo cambia. Devuelve el nombre, o nada si el código no existe.
create or replace function public.unirme(p_codigo text, p_nombre text, p_perfil boolean) returns text
language plpgsql security definer set search_path = '' as $$
declare yo uuid := auth.uid(); p public.profes;
begin
  if yo is null then raise exception 'sin cuenta'; end if;
  select * into p from public.profes where codigo = upper(regexp_replace(p_codigo, '\s', '', 'g'));
  if p.user_id is null or p.user_id = yo then return null; end if;
  delete from public.vinculos where alumno = yo;
  insert into public.vinculos (alumno, profe, alumno_nombre, profe_nombre, comparte_perfil) values (yo, p.user_id, left(trim(p_nombre), 60), p.nombre, p_perfil);
  return p.nombre;
end $$;

-- Lista para el profe: nombre y último entrenamiento.
create or replace function public.mis_alumnos() returns table (alumno uuid, nombre text, ultimo numeric)
language sql stable security definer set search_path = '' as $$
  select v.alumno, v.alumno_nombre, case when jsonb_typeof(d.estado -> 'history' -> -1 -> 'end') = 'number' then (d.estado -> 'history' -> -1 ->> 'end')::numeric end
  from public.vinculos v left join public.datos d on d.user_id = v.alumno
  where v.profe = (select auth.uid()) order by 2;
$$;

-- Lo que el profe ve de su alumno: rutina y entrenamientos. Los datos personales, solo si el alumno los comparte. Nunca notas ni ajustes.
create or replace function public.ver_alumno(p_alumno uuid) returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('nombre', v.alumno_nombre, 'days', coalesce(d.estado -> 'days', '[]'), 'history', coalesce(d.estado -> 'history', '[]'),
    'profile', case when v.comparte_perfil then d.estado -> 'profile' end)
  from public.vinculos v left join public.datos d on d.user_id = v.alumno
  where v.alumno = p_alumno and v.profe = (select auth.uid());
$$;
revoke all on function public.ser_profe(text), public.unirme(text, text, boolean), public.mis_alumnos(), public.ver_alumno(uuid) from public, anon;
grant execute on function public.ser_profe(text), public.unirme(text, text, boolean), public.mis_alumnos(), public.ver_alumno(uuid) to authenticated;
notify pgrst, 'reload schema';
