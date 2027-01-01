# Aprendizajes

## Lo que pidió o contó la persona
- Las series se marcan en la pantalla, no en un reloj de pulsera.
- Quiere que cada ejercicio tenga su imagen, y animada al entrenar.
- Las planchas se hacen a contrarreloj.
- El primer aviso (tono suave de 880 Hz) casi no se oía. Se cambió por una alarma de onda cuadrada de 2,2-2,9 kHz. Confirmó que ahora se oye bien: no bajarla ni suavizarla.
- Quiere el logo grafiti arriba en la app y en la portada al abrir.
- Configuración: solo Cuenta, Sonido, Diseño, Alarmas y Acerca de (información y versión). No quiere ahí opciones de entrenamiento.
- Le gusta una barra inferior con íconos (mostró la de SHEIN). Pidió logo animado al abrir, desafíos y premios.
- Quiere más adelante un chat con profes y amigos.
- En el inicio quiere ver consejos, logros, recordatorios y mensajes de los profes.
- En una planilla, "10*6" son 10 repeticiones por 6 series.
- Quiere notificaciones: "recuerda, hoy tienes entrenamiento" y "perderás tu racha", para todos. Desde la 1.21.0 salen de Supabase: tabla `avisos`, función `avisos` y reloj pg_cron cada 10 minutos (supabase/avisos.sql, avisos_reloj.sql, functions/avisos). Cada persona elige la hora.
- Ingreso de usuarios con "tres puntitos" para profes, encendido desde la 1.16.0 con Supabase.
- Profes (1.17.0): código de 6 letras; el alumno se une él mismo y elige si comparte altura, peso, edad y basal. El profe manda rutinas en Excel o la suya. Falta el chat.
- 1.18.0: profes verificados por el dueño (tabla admins), términos (responsable en js/legal.js, con su permiso), tutorial y eliminar cuenta.
- Auditoría de seguridad del 31-12-2026: 6 problemas corregidos. Queda: captcha y límites en Supabase, y mostrar al alumno si a su profe le quitan la verificación.
- Los correos de las cuentas salen por SMTP de Gmail y la verificación está encendida. Textos en español en supabase/correos/. Si falla con "535", cambió la contraseña de aplicación: mientras falle, nadie puede crear cuenta.
- Para probar contra el servidor real: cuentas `prueba-…@example.com`, y borrarlas al terminar.
- Usa también iPad (la app no está adaptada a pantalla grande). Quiere que la app se actualice sola y que sus datos estén en la nube.
- La app es para iPhone y Android a la vez. Prueba siempre los dos (test/e2e.cjs y test/android.cjs).
- Pestaña Coach: contacto con WhatsApp, informe semanal, carga de rutina y link de pago del coach.

- Inicio (1.22.0): consejo del día, primeros pasos y noticias también sin rutina; dos columnas desde 900 px. Las noticias las escribe el dueño desde la app (supabase/noticias.sql).
- Al rehacer una pantalla, compara los botones de antes y después: se perdió "Ver cómo se usa" y lo detectó la prueba.

- Colores (1.23.0): "Grafiti", el degradado del logo, es el de fábrica. Usa `--fill` y `--on` para superficies de color, nunca `--red` con letra blanca.
- La primera pestaña se llama Inicio (en el código sigue siendo `hoy`).
- "Mantener mi cuenta activa": sin marcar, la sesión vive en sessionStorage y al abrir se pide la clave sin borrar datos; en pleno entrenamiento no se pide.

- Confirmar el correo (1.24.0): al crear la cuenta se queda en "Falta un paso" hasta confirmar. Antes volvía a Entrar y parecía un rechazo. Si el correo ya tiene cuenta, Supabase responde bien pero con `identities` vacío.

- Foto de perfil (1.25.0): JPEG de 256 px dentro de `profile.photo`, se sincroniza con la cuenta. Desde la 1.26.0, con permiso del dueño, la ven el profe verificado y sus alumnos entre sí (supabase/fotos.sql), y nadie más.

- Las tareas programadas de GitHub se atrasan o se saltan (una corrida en 12 horas de las cada hora). Para algo puntual usa el reloj de Supabase.
- Alertas del dueño (1.27.0): el push va vacío y `sw.js` pregunta a la función `vigia` solo si el teléfono es del dueño (`gym-dueno`).

- Por su API, Supabase rechaza `update` y `delete` sin `where`, también dentro de una función. La base local de prueba no lo hace: lo revisa test/avisos.test.js.

- Aviso diario comprobado en un iPhone real el 01-01-2027: llegó en segundos y la persona lo vio. Falta ver una alerta de Vigía y la alarma de Android en teléfonos reales. Cerrar sesión apaga los avisos de ese teléfono.

- Dibujos (1.29.0): atleta con cuerpo, ropa y solo el músculo que trabaja pintado; 65 dibujos cubren casi toda la lista de 145 ejercicios (sin dibujo propio: press Pallof y cuerdas de batalla). Cada dibujo nuevo necesita regla de nombre, consejo en js/tips.js y caber en 160 × 120. La persona decidirá después si algunos pasan a video.

## App de Android (carpeta movil, Capacitor 9)
- Misma app web dentro de un APK. `js/nativo.js` es el único puente; en la web queda apagado.
- Alarma y avisos diarios los pone el teléfono (Avisos.java), sin servidor. La alarma usa el volumen de alarma y solo suena desde ahí si la app no está a la vista.
- Se arma con `movil/armar.sh` (Node 24, SDK de Android) y se baja de `/descargas/`. La llave de firma la guarda el dueño fuera del repositorio; sin ella los teléfonos rechazan la actualización.
- Cambiar la app web no actualiza el APK: hay que armarlo otra vez y subir `descargas/`. La app avisa si hay versión nueva.
- Para probarla en un Android real: sube la rama `prueba-android`; GitHub la recorre (`movil/prueba.cjs`) y deja capturas en `resultados-android-1` y `-2`. El emulador de este entorno no sirve.
- En GitHub el programa del emulador a veces desaparece ("DIAG emulador: 0", "device offline"): no es la app. Vale el resultado de los que siguieron encendidos; si ninguno, repite.
- Cuando Android actualiza los servicios de Google puede cerrar la app ("depends on provider ... FontsProvider"). Quitar emoji2 del manifiesto no bastó: volvió a pasar en la prueba, así que la causa exacta sigue sin comprobarse (se sospecha del WebView). El entrenamiento queda guardado y la alarma la pone el sistema.
- Si Maven Central responde 429, usa el espejo maven-central.storage-download.googleapis.com en `~/.gradle/init.d`.
- Google planea extender en 2027 a todo el mundo la verificación de desarrolladores para apps fuera de la tienda.
- Las pruebas no deben depender del día de la semana.

## Lo que aprendimos del iPhone
- Safari: el audio que se mezcla con la música se calla con el modo silencio. El que suena en silencio (`playback`) corta la música. Se eligió no cortar la música.
- Un botón no quita el foco de un campo de texto: no dependas de `blur`.
- La alarma necesita un toque previo en la pantalla; tras recargar no suena hasta el siguiente toque.
- Las notificaciones solo funcionan con la app instalada en la pantalla de inicio. Safari exige mostrar algo en cada aviso. Con el teléfono bloqueado la app se congela: la alarma del descanso no puede salir sola.
- El ícono de una app instalada no cambia solo: hay que borrarla y agregarla de nuevo, y al borrarla se pierden sus datos y el código de avisos. Siempre copia primero; no cambiar el ícono sin que lo pida.

- Apple no permite instalar una página con un toque: solo la App Store. Desde la 1.28.0, la primera visita en iPhone o iPad muestra los pasos antes de Entrar, porque la app instalada no comparte la sesión con Safari. Desde iOS 26, Compartir está dentro de "···". Falta confirmar los textos exactos en un iPhone real.

## Seguridad
- Aprobar a un profe exige la versión de la solicitud que se vio (`pedido`): antes la podía cambiar justo antes de que se aprobara.
- `sync` solo junta datos si la sesión y el dueño de los datos del teléfono son la misma persona, y las respuestas atrasadas de otra sesión se descartan.
- `profes.sql` nunca se corre solo: después va siempre `verificacion.sql`.
- Al buscar un dibujo por su clave usa `Object.hasOwn`: una rutina ajena puede traer `constructor`.

## Pendientes conocidos
- "+ serie" tocado por error no se puede quitar.
- Excel en bloques (título del día y encabezados repetidos, sin columna Día) no se separa por días.
- Sin comprobar en un iPhone real: pantalla encendida, fotos HEIC, hoja de compartir.

## Revisiones
- 2026-12-31: revisión completa inicial, 19 errores corregidos (entrenar, datos, Excel, dibujos).
- 2026-12-31: auditoría de seguridad de cuentas, profes y servidor (pruebas en `supabase/prueba.sh` y en el caso "dos cuentas" de `test/e2e.cjs`).
- 2026-12-31: auditoría de seguridad completa (base de datos, sesiones, inyección, cabeceras).
- **Animaciones 3D (1.29.0).** Viven en `anim/` (unos 140 KB cada una), con portada en la lista de `sw.js`; la animación se guarda aparte (`anim-1`) la primera vez que se ve y sobrevive a las actualizaciones. Si falta una, se ve el dibujo. Cómo se hacen: `tools/atleta/LEEME.md`.
- **Prueba de "cuenta activa".** Fallaba 1 de cada 8 veces porque miraba los datos justo antes de que bajaran; ahora espera. No había pérdida de datos.
