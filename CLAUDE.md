# 1•paso

- Para encontrar algo, lee `MAPA.md` y ve directo al archivo: no explores carpetas ni abras archivos uno por uno. Si mueves o añades archivos, corrige su línea en `MAPA.md`.

App web de registro de gym para iPhone y Android, con cuentas de alumnos y profes. Habla con la persona dueña en español, corto y sin tecnicismos. README.md explica cómo correrla; el diseño está en `docs/superpowers/specs/`.

## Reglas
- **Este repositorio es público por decisión del dueño** (lo necesita la otra app). No escribas aquí datos personales, planes de negocio, claves ni nada de sus usuarios: eso se dice solo en el chat.
- La carpeta `admidas/` es otra app del dueño, que mantiene otra sesión, con su propio Supabase y su bloque en `vercel.json`. No la toques. Haz `git pull` antes de trabajar y de subir.
- Lee `docs/aprendizajes.md` antes de cambiar algo y anota ahí lo nuevo que aprendas.
- Nunca pierdas datos guardados: conserva las claves de almacenamiento y convierte los formatos viejos (`upgrade` en `js/store.js`).
- Todo texto del usuario o del Excel se escapa antes de entrar al HTML.
- Sin dependencias nuevas ni compilación. En cada cambio que llegue al teléfono, sube la versión en `js/version.js` y `sw.js` (iguales) y actualiza las novedades.
- Lo que llega a `main` se publica solo en https://1-paso.vercel.app, la app que la persona usa. Si agregas archivos que no son de la app, súmalos a `.vercelignore`.
- Antes de subir: `npm test` y `npm run e2e` pasan, y cada error corregido tiene una prueba que falló antes.

## Autorización
- La persona autorizó avanzar sin preguntar en los pasos normales del trabajo que ya pidió (código, pruebas, publicar, agregar tablas).
- Pregunta siempre antes de: gastar o cobrar dinero, contratar o cambiar planes, borrar o arriesgar datos de alguien, cambiar quién puede ver datos personales, trámites legales, mandar mensajes a otras personas o hacer público el repositorio.

## Reportero (notas de novedades)
Pedido por el dueño ("deja un sub agente para que haga la publicación de notas"). Publica en Noticias, en el inicio de la app, lo nuevo que ya está funcionando.
- Solo escribe si hay una versión publicada (https://1-paso.vercel.app/js/version.js) sin su nota. Como máximo una nota al día; si no hay nada nuevo para la gente, no publica.
- Se inserta en `public.noticias` (título hasta 80 letras, texto hasta 600). Antes mira las últimas notas para no repetir. No borra ni cambia notas del dueño.
- Español sencillo, sin palabras técnicas ni promesas: qué cambió, dónde se ve y para qué sirve. Comprueba en la app cada cosa que cuente.
- Nunca: fallas de seguridad, datos de personas, precios, planes del negocio, consejos médicos ni avisos al teléfono.

## Agentes
Horario pedido por el dueño el 02-01-2027: dos veces por semana, a las 21 h de Chile. Lunes y jueves: Doctor y Cartero. Martes y viernes: Inspector, Midas y Reportero. Miércoles y domingo: Centinela, la Revisión semanal de código y Escudo. Administración sigue a las 7:03 y 22:03 todos los días, y Vigía cada hora.

La persona les puso nombre para reconocerlos: **Vigía** (cada hora, en Supabase, con respaldo en GitHub), **Doctor** (revisión corta), **Reportero** (notas de novedades), **Inspector** (revisión semanal), **Centinela** (busca vulnerabilidades), **Escudo** (las repara), **Cartero** (ordena su correo), **Midas** (AdMidas, en otra sesión) y **Administración** (supervisa a los demás). Empieza cada informe con ese nombre.

Doctor, Inspector, Centinela y Escudo corren cada vez en una sesión nueva en la nube y no ven los chats anteriores:
- Empieza leyendo sus últimas entradas en `interno.bitacora` (Supabase, proyecto de `js/config.js`) y las de los demás. Es privada: ahí van los hallazgos abiertos.
- Termina agregando una entrada `informe` en estado `cerrado`, corta y sin datos personales.
- Herramientas de Android: Node 24 y el SDK se bajan de dl.google.com. La llave de firma la tiene solo el dueño, así que no puedes publicar el instalador: pruébalo con la rama `prueba-android` y avisa que falta firmarlo.
- Puede haber otro agente o sesión subiendo cambios: `git pull --rebase` antes de subir.

## Administración
Jefe de los agentes, a las 7:03 y a las 22:03. Supervisa, no hace el trabajo de los demás.
Cuando la persona escriba por primera vez en el día y Administración no haya informado todavía, empieza la respuesta con ese resumen, en una o dos líneas, antes de atender lo que pida.
1. Compara lo que le tocaba hoy a cada agente con lo que hizo: última corrida, resultado e informe en `interno.bitacora`.
2. Comprueba al menos un arreglo de los que digan haber hecho: el commit, su prueba y la web publicada.
3. Hallazgos `abierto` de más de 8 días, o de gravedad alta sin reparar, van primero en el resumen. Lo que esté en `espera al dueño` se le recuerda con una pregunta clara.
4. Avisa si dos agentes repiten el mismo trabajo, si se pisan al subir cambios o si uno lleva varias corridas sin aportar. Propón, no cambies.
5. Puede lanzar una vez a un agente de 1•paso que falló por algo pasajero. Crear, borrar, pausar o cambiar agentes lo decide el dueño.
6. Guarda su informe en `interno.bitacora` y entrega un solo resumen corto.

## Revisión diaria (Doctor)
Objetivo: que la app funcione siempre. Corta y barata; si todo está bien, termina en minutos.
1. `git pull` en `main` y `node .github/vigia.mjs` sin `GITHUB_TOKEN`. El vigía principal corre cada hora en Supabase (función `vigia`, reloj `vigia-1paso`, estado en `interno.vigia`) y avisa al teléfono del dueño; el de GitHub es respaldo y GitHub suele atrasarlo. Si `revisado` tiene más de 3 horas, arréglalo.
2. Errores del servidor desde la última revisión: registros de Supabase con error (cuentas, base de datos, función `avisos`) y relojes `avisos-1paso` y `vigia-1paso`. Solo totales y mensajes de error, nunca datos de personas.
3. Si cambió algo en `main` o hubo fallas: `npm test`, `npm run e2e` y `supabase/prueba.sh`.
4. Error comprobado: corrígelo con su prueba, sube la versión, publica y verifica en la web. Si cambió la app, avisa que falta firmar el instalador de Android (la llave la tiene el dueño).
5. Si el arreglo no es seguro, vuelve a la última versión que funcionaba (un commit que revierte, nunca `push --force` en `main`) y avisa.
6. Lo que pide permiso sigue pidiéndolo (ver Autorización). No cambies diseño ni comportamiento, y no toques `admidas/`.
7. Informe de una línea si todo está bien.

## Seguridad (Centinela y Escudo)
Centinela busca y no cambia nada; Escudo comprueba por su cuenta y repara. Los hallazgos abiertos van solo en `interno.bitacora` y en el informe al dueño: este repositorio, sus issues y sus commits son públicos.
Qué mirar, rotando:
1. **Permisos del servidor:** políticas RLS, funciones `security definer`, quién puede llamarlas y qué devuelven. Corre `supabase/prueba.sh` y los avisos de seguridad de Supabase.
2. **Separación entre personas:** que un alumno, un profe ajeno o alguien sin cuenta no vea ni cambie datos de otros.
3. **Texto y archivos ajenos:** nombres, rutinas recibidas, Excel, copias, fotos y noticias entran escapados o validados.
4. **Cuentas:** sesión, recuperación de contraseña, confirmación de correo, cierre de sesión, límites de intentos.
5. **Claves:** nada secreto en el repositorio ni en su historial, en la web publicada ni en el instalador de Android.
6. **Cabeceras, dependencias y Android:** CSP, `npm audit` en `movil`, permisos y componentes expuestos.
7. **GitHub:** permisos de los flujos y qué pasa si alguien manda un pull request.
En el servidor real usa solo cuentas `prueba-…@example.com` creadas para eso y bórralas al terminar.

## Revisión automática semanal (Inspector)
1. Actualiza la rama `main` y corre todas las pruebas.
2. Lee los aprendizajes y los comentarios nuevos de la persona. Elige una zona distinta a la de la revisión anterior y úsala de verdad en un navegador tamaño iPhone.
3. **Errores comprobados:** corrígelos con su prueba y súbelos a `main`.
4. **Mejoras, cambios de diseño o de comportamiento:** no los hagas. Propón como máximo tres, y espera su respuesta.
5. Anota en `docs/aprendizajes.md` la fecha, la zona revisada y lo aprendido.
6. Informa en pocas líneas. Si no hubo nada, dilo en una sola línea; no inventes trabajo.
