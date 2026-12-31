# Aprendizajes

## Lo que pidió o contó la persona
- Entrena con iPhone y un Xiaomi Watch S4. El reloj no sirve para marcar series; se usa el de la pantalla.
- Quiere que cada ejercicio tenga su imagen, y animada al entrenar.
- Las planchas se hacen a contrarreloj.
- El primer aviso (tono suave de 880 Hz) casi no se oía. Se cambió por una alarma de onda cuadrada de 2,2-2,9 kHz. Confirmó que ahora se oye bien: no bajarla ni suavizarla.
- Quiere el logo grafiti arriba en la app y en la portada al abrir.
- Cuentas de usuario, datos personales (altura, peso, edad, basal) y profesores: para más adelante. Se le propuso Supabase y por ahora dijo que no.
- Configuración: solo Cuenta, Sonido, Diseño, Alarmas y Acerca de (información y versión). No quiere ahí opciones de entrenamiento.
- Le gusta una barra inferior con íconos (mostró la de SHEIN). Pidió logo animado al abrir, desafíos y premios.
- Quiere chat con profesores y amigos, y una sección para profes. Necesita servidor y cuentas: falta que decida.
- En el inicio quiere ver consejos, logros, recordatorios y mensajes de los profes (esto último, cuando haya servidor).
- Tiene la app instalada en el iPhone desde 1-paso.vercel.app (31-12-2026) y la notificación de prueba le llegó.
- Su rutina es de 7 días (5 de gimnasio y 2 suaves). En su planilla, "10*6" son 10 repeticiones por 6 series (respondió "claro").
- Quiere notificaciones: "recuerda, hoy tienes entrenamiento" y "perderás tu racha". Se mandan con GitHub Actions (18:00 hora de Chile; confirmó el país, no pidió otra hora).
- Pidió ingreso de usuarios con "tres puntitos" para profes. Encendido desde la 1.16.0 con su proyecto de Supabase (gratis, en Canadá). Tal vez lo pase al servidor de su mejor amigo. Sin confirmación de correo hasta tener correo propio.
- Profes (1.17.0): código de 6 letras, el alumno se une él mismo y elige si comparte altura, peso, edad y basal. El profe manda rutinas en Excel o la suya. Falta: chat y cobro. Preguntó por patentar o registrar la app en Chile.
- 1.18.0: profes verificados por el dueño (tabla admins), términos (su nombre completo y su correo van en js/legal.js con su permiso), tutorial y eliminar cuenta. INAPI bloquea búsquedas automáticas: la hace la persona.
- Auditoría de seguridad del 31-12-2026: 6 problemas corregidos. Queda: captcha y límites en Supabase, y mostrar al alumno si a su profe le quitan la verificación.
- Correos de las cuentas: funcionan con su Gmail personal por SMTP y la verificación está encendida (31-12-2026). Los mensajes siguen en inglés; textos en español en supabase/correos/. Si falla con "535", la contraseña de aplicación se cambió: el iPad la rellena solo al guardar. Mientras falle, nadie puede crear cuenta.
- Para probar contra el servidor real: cuentas `prueba-…@example.com`, y borrarlas al terminar.
- Usa también iPad (la app no está adaptada a pantalla grande). Quiere que la app se actualice sola y que sus datos estén en la nube.
- La app es para iPhone y Android a la vez: sus amigos profes la prueban en Android. Prueba siempre los dos (test/e2e.cjs y test/android.cjs).
- Pago del coach: pidió su propia pestaña. Hoy es un contacto con WhatsApp, informe semanal, carga de rutina y link de pago del coach. Quiere que la app se quede con 19 % del pago; el cobro automático necesita servidor y que decida precio y proveedor.

## Lo que aprendimos del iPhone
- Safari: el audio que se mezcla con la música se calla con el modo silencio. El que suena en silencio (`playback`) corta la música. Se eligió no cortar la música.
- Un botón no quita el foco de un campo de texto: no dependas de `blur`.
- La alarma necesita un toque previo en la pantalla; tras recargar no suena hasta el siguiente toque.
- Las notificaciones solo funcionan con la app instalada en la pantalla de inicio. Safari exige mostrar algo en cada aviso. Con el teléfono bloqueado la app se congela: la alarma del descanso no puede salir sola.
- El ícono de una app instalada no cambia solo: hay que borrarla y agregarla de nuevo, y al borrarla se pierden sus datos y el código de avisos. Siempre copia primero; no cambiar el ícono sin que lo pida.

## Seguridad
- Aprobar a un profe exige la versión de la solicitud que se vio (`pedido`): antes la podía cambiar justo antes de que se aprobara.
- `sync` solo junta datos si la sesión y el dueño de los datos del teléfono son la misma persona, y las respuestas atrasadas de otra sesión se descartan.
- `profes.sql` nunca se corre solo: después va siempre `verificacion.sql`.
- Al buscar un dibujo por su clave usa `Object.hasOwn`: una rutina ajena puede traer `constructor`.

## Pendientes conocidos
- El aviso diario solo le llega al dueño (sale de su GitHub); a los demás se les esconde. Para todos haría falta mandarlo desde Supabase.
- "+ serie" tocado por error no se puede quitar.
- Excel en bloques (título del día y encabezados repetidos, sin columna Día) no se separa por días.
- Sin comprobar en un iPhone real: pantalla encendida, fotos HEIC, hoja de compartir.

## Revisiones
- 2026-12-31: revisión completa inicial, 19 errores corregidos (entrenar, datos, Excel, dibujos).
- 2026-12-31: auditoría de seguridad de cuentas, profes y servidor (pruebas en `supabase/prueba.sh` y en el caso "dos cuentas" de `test/e2e.cjs`).
- 2026-12-31: auditoría de seguridad completa (base de datos, sesiones, inyección, cabeceras).
