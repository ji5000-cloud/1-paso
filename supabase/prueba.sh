#!/bin/bash
# Prueba las reglas de privacidad en una base local y desechable (requiere PostgreSQL y root).
cd "$(dirname "$0")"; PG=$(ls -d /usr/lib/postgresql/*/bin | tail -1); D=$(mktemp -d); chown postgres $D
su postgres -c "$PG/initdb -A trust -D $D/d >/dev/null 2>&1 && $PG/pg_ctl -D $D/d -o '-p 5499 -k $D' -w start >/dev/null"
{ cat <<'E'
\set QUIET on
create role anon; create role authenticated; create role service_role; create schema auth; grant usage on schema auth to authenticated,anon; create table auth.users(id uuid primary key, email text);
create function auth.uid() returns uuid language sql stable as $$select nullif(current_setting('x.uid',true),'')::uuid$$;
insert into auth.users select ('00000000-0000-0000-0000-00000000000'||i)::uuid, i||'@x.cl' from generate_series(1,5) i;
-- Como en Supabase: cada tabla y función nueva nace con todos los permisos.
alter default privileges in schema public grant all on tables to anon, authenticated; alter default privileges in schema public grant all on functions to anon, authenticated;
E
cat tablas.sql profes.sql verificacion.sql verificacion.sql avisos.sql avisos.sql noticias.sql noticias.sql fotos.sql fotos.sql interno.sql interno.sql vigia.sql vigia.sql; cat <<'E'
\set D '''00000000-0000-0000-0000-000000000005'''
\set P '''00000000-0000-0000-0000-000000000001'''
\set A '''00000000-0000-0000-0000-000000000002'''
\set X '''00000000-0000-0000-0000-000000000003'''
insert into admins values(:D); create function v(boolean, text) returns text language sql as $$select case when $1 then 'ok ' else 'MAL ' end||$2$$; grant execute on function v to anon, authenticated;
create function falla(q text, n text) returns text language plpgsql as $$begin execute q; return 'MAL '||n; exception when others then return 'ok '||n; end$$; grant execute on function falla to anon, authenticated;
set role authenticated;
set x.uid=:A; insert into datos(estado) values('{"days":[{"n":1}],"history":[{"end":5}],"profile":{"name":"Ana","height":165,"weight":60,"birth":"1990-01-15","sex":"mujer","photo":"data:image/jpeg;base64,AAAA"},"notes":["privado"]}');
set x.uid=:P; select falla($$select pedir_profe('Caro','x')$$,'exige acreditar'); select pedir_profe('Caro','Preparadora física, INACAP');
select codigo as cod from profes \gset
select v((select estado='pendiente' from profes),'parte pendiente'), v((select count(*)=0 from por_revisar()),'no ve solicitudes');
select falla($$select resolver_profe(auth.uid(), true, now())$$,'no se aprueba solo'), falla($$update profes set estado='verificado'$$,'no cambia su estado'), falla($$insert into admins values(auth.uid())$$,'no se hace admin'), falla($$select * from admins$$,'no ve admins'), falla($$truncate datos$$,'no vacía la tabla de datos');
set x.uid=:A; select v(unirme(:'cod','Ana',false) is null,'pendiente no recibe alumnos');
set x.uid=:D; select v((select correo='1@x.cl' from por_revisar()),'el dueño la ve'); select pedido as visto from por_revisar() \gset
set x.uid=:P; select pedir_profe('Entrenador Famoso','Preparadora física, INACAP');
set x.uid=:D; select v(not resolver_profe(:P,true,:'visto') and (select nombre='Entrenador Famoso' from por_revisar()),'no aprueba una solicitud cambiada después de verla');
set x.uid=:P; select pedir_profe('Caro','Preparadora física, INACAP');
set x.uid=:D; select v(resolver_profe(:P,true,(select pedido from por_revisar())),'aprueba la que vio'); select pedir_profe('Dueño','Soy el dueño');select v((select estado='verificado' from profes),'dueño verificado directo');
set x.uid=:P; select pedir_profe('Otra Persona','Quiero cambiar mi nombre'); select v((select nombre='Caro' and estado='verificado' from profes),'verificada no cambia de nombre');
set x.uid=:A; select v(unirme(lower(:'cod')||' ','Ana',null)='Caro','se une'); select falla($$insert into vinculos(alumno,profe,alumno_nombre,profe_nombre) values(auth.uid(),auth.uid(),'a','b')$$,'vinculo solo con codigo');
set x.uid=:P; select v(ver_alumno(:A)->>'profile' is null and ver_alumno(:A)->'days' is not null and not ver_alumno(:A) ? 'notes','ve solo lo permitido'), v((select count(*)=1 from mis_alumnos()),'lista'), v((select count(*)=0 from datos),'no lee datos directo');
insert into rutinas(alumno,dias) values(:A,'[]'); update vinculos set comparte_perfil=true; select v((select not comparte_perfil from vinculos),'no fuerza compartir'); select falla($$insert into rutinas(alumno,dias) values('00000000-0000-0000-0000-000000000003','[]')$$,'no manda a ajenos');
set x.uid=:X; select v(ver_alumno(:A) is null and (select count(*)=0 from vinculos) and (select count(*)=0 from rutinas) and (select count(*)=0 from datos) and (select count(*)=0 from profes),'ajeno no ve nada');
set x.uid=:D; select v(ver_alumno(:A) is null and (select count(*)=0 from datos),'el dueño tampoco ve entrenamientos'); reset role; select pedido as visto from profes where user_id=:P \gset
set role authenticated; select resolver_profe(:P,false,:'visto');
set x.uid=:P; select v(ver_alumno(:A) is null and (select count(*)=0 from mis_alumnos()),'al quitarle el permiso deja de ver'); select falla($$insert into rutinas(alumno,dias) values('00000000-0000-0000-0000-000000000002','[]') on conflict(profe,alumno) do update set nota='x'$$,'ni manda rutinas');
set x.uid=:D; select resolver_profe(:P,true,(select pedido from (select pedido from por_revisar()) z)); reset role; update profes set estado='verificado' where user_id=:P; set role authenticated;
set x.uid=:A; update vinculos set comparte_perfil=true; set x.uid=:P; select v((select p->>'height'='165' and (p->>'age')::int between 30 and 60 and p->>'basal' is not null and not p ? 'birth' and not p ? 'sex' and not p ? 'name' and not p ? 'photo' from (select ver_alumno(:A)->'profile' p) z),'compartir da edad y basal, no la fecha ni la foto');
set x.uid=:P; insert into datos(estado) values('{"profile":{"photo":"data:image/jpeg;base64,PPPP"}}') on conflict (user_id) do update set estado=excluded.estado;
select v((select count(*)=1 and min(foto)='data:image/jpeg;base64,AAAA' from fotos_alumnos()),'el profe ve la foto de su alumno'), v(foto_profe() is null,'el profe no tiene profe'), falla($$select foto_de('00000000-0000-0000-0000-000000000001')$$,'foto suelta cerrada');
set x.uid=:A; select v(foto_profe()='data:image/jpeg;base64,PPPP','el alumno ve la foto de su profe'), v((select count(*)=0 from fotos_alumnos()),'un alumno no ve otras');
set x.uid=:X; select v(foto_profe() is null and (select count(*)=0 from fotos_alumnos()),'un ajeno no ve fotos'); reset role; set role anon; select falla('select * from fotos_alumnos()','sin cuenta no hay fotos'); reset role; delete from datos where user_id=:P; set role authenticated;
set x.uid=:A; update datos set estado='{"profile":{"height":"x","birth":"2020-99-99","sex":5}}'; set x.uid=:P; select v(ver_alumno(:A)->'profile'->>'basal' is null,'datos raros no rompen'); select falla($$select datos_para_profe('{}')$$,'funcion interna cerrada');
\set K '''{"kty":"EC","crv":"P-256","x":"a","y":"b","d":"c"}'''
\set E '''https://web.push.apple.com/uno'''
set x.uid=:X; select falla($$select guardar_aviso('https://malo.cl/x','{"kty":"","crv":"","x":"","y":"","d":""}','America/Santiago',18)$$,'solo servicios de avisos'), falla($$select guardar_aviso('https://malo.cl/fcm.googleapis.com/','{"kty":"","crv":"","x":"","y":"","d":""}','America/Santiago',18)$$,'ni disfrazados'), falla($$select guardar_aviso('https://web.push.apple.com/z','{"d":""}','America/Santiago',18)$$,'llave completa'), falla($$select guardar_aviso('https://web.push.apple.com/z','{"kty":"","crv":"","x":"","y":"","d":""}','Marte/Uno',18)$$,'zona real'), falla('select * from avisos','no lee avisos'), falla('select tomar_avisos()','no los toma'), falla($$select borrar_vencidos('{a}')$$,'no borra ajenos');
select guardar_aviso(:E,:K,'America/Santiago',18); reset role; alter table avisos drop constraint avisos_hora_check; update avisos set ultimo=null, hora=extract(hour from now() at time zone 'UTC'), tz='UTC'; 
update avisos set hora=extract(hour from now() at time zone 'UTC');
set role service_role; select v((select count(*)=1 from tomar_avisos()),'toma el que toca'); select v((select count(*)=0 from tomar_avisos()),'una sola vez al dia'); reset role;
update avisos set ultimo=current_date-1, hora=extract(hour from now() at time zone 'UTC')+3; select v((select count(*)=0 from tomar_avisos()),'no antes de su hora');
set role authenticated; select quitar_aviso(:E); set x.uid=:P; select guardar_aviso(:E,:K,'America/Santiago',20); set x.uid=:X; select quitar_aviso(:E); reset role; select v((select user_id=:P from avisos),'cambia de dueño con el telefono y el anterior no lo quita');
set role authenticated; set x.uid=:X; select guardar_aviso('https://fcm.googleapis.com/fcm/send/'||i,:K,'America/Santiago',8) from generate_series(1,8) i; reset role; select v((select count(*)=5 from avisos where user_id=:X),'maximo 5 equipos'); set role authenticated;
set role authenticated; set x.uid=:P; select v(not soy_dueno(),'un profe no es dueño'), falla($$select publicar_noticia('a','b')$$,'solo el dueño publica'), falla($$insert into noticias(titulo,texto) values('a','b')$$,'ni directo');
set x.uid=:D; select v(soy_dueno(),'reconoce al dueño'); select publicar_noticia(' Hola ','Texto'); select falla($$select publicar_noticia(' ','b')$$,'noticia con titulo');
reset role; set role anon; select v((select titulo='Hola' from noticias),'todos leen noticias'), falla('delete from noticias','nadie las borra'), falla($$select publicar_noticia('a','b')$$,'sin cuenta no publica'); reset role; set role authenticated;
set x.uid=:P; select falla('select borrar_noticia(id) from noticias','un profe no borra'); set x.uid=:D; select borrar_noticia(id) from noticias; select v((select count(*)=0 from noticias),'el dueño borra');
select falla('select * from interno.bitacora','bitacora cerrada con cuenta'); reset role; set role anon; select falla('select * from interno.bitacora','bitacora cerrada al publico'); reset role; set role authenticated;
select falla('select vigia_turno()','vigia cerrada'), falla($$select vigia_guardar('[]')$$,'vigia no se falsea'), falla('select vigia_estado()','estado solo por la funcion'); reset role;
insert into avisos(endpoint,user_id,llave,tz,hora) values('https://web.push.apple.com/jefe',:D,'{}','UTC',8); set role service_role; select v(vigia_turno(),'primer turno'), v(not vigia_turno(),'un turno por hora');
select v((select count(*)=0 from vigia_guardar('[]')),'sin cambio no alerta'); select v((select count(*)=1 and min(endpoint) like '%jefe' from vigia_guardar('[{"nombre":"La app abre","error":"x"}]')),'al caer alerta solo al dueño'); select v((select count(*)=0 from vigia_guardar('[{"nombre":"Otra","error":"x"}]')),'no repite la alerta');
select v(vigia_estado()->'fallas'='["Otra"]' and (vigia_estado()->>'reciente')::boolean,'cuenta lo que falla'); select v((select count(*)=1 from vigia_guardar('[]')),'avisa al volver'); reset role; select v((select estado='cerrado' from interno.bitacora where agente='Vigía'),'cierra el hallazgo'); delete from avisos where endpoint like '%jefe'; set role authenticated;
set x.uid=:A; select eliminar_cuenta();
set role authenticated; set x.uid=''; select eliminar_cuenta(); reset role; select v((select count(*)=4 from auth.users) and (select count(*)=0 from datos) and (select count(*)=0 from vinculos) and (select count(*)=0 from rutinas),'eliminar borra solo lo propio');
set role anon; select falla('select mis_alumnos()','sin cuenta no lista'), falla('select eliminar_cuenta()','sin cuenta no elimina'), falla('select * from profes','sin cuenta no ve profes'), falla('select por_revisar()','sin cuenta no revisa');
E
} | su postgres -c "psql -h $D -p 5499 -qAt" 2>&1 | grep -E "ok |MAL|ERROR" | tr '|' '\n'; su postgres -c "$PG/pg_ctl -D $D/d stop -m fast >/dev/null"; rm -rf $D
