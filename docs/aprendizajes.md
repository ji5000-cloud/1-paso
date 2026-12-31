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
- Su rutina es de 7 días (5 de gimnasio y 2 suaves). En su planilla, "10*6" se leyó como 10 repeticiones por 6 series; falta que lo confirme.
- Quiere notificaciones: "recuerda, hoy tienes entrenamiento" y "perderás tu racha". Se mandan con GitHub Actions (18:00 hora de Chile; confirmó el país, no pidió otra hora).
- Pidió ingreso de usuarios con "tres puntitos" para profes. Está hecho y probado con un servidor simulado (js/cloud.js), apagado hasta llenar js/config.js. Decide entre Supabase o el servidor de su mejor amigo.
- Idea de negocio, "en veremos" (no construir ni insistir): entrenamiento personalizado pagado; los profesores ven el perfil del alumno y cobran, y la app se queda con un 19 % para mantenerse. Necesita cuentas y servidor primero.

## Lo que aprendimos del iPhone
- Safari: el audio que se mezcla con la música se calla con el modo silencio. El que suena en silencio (`playback`) corta la música. Se eligió no cortar la música.
- Un botón no quita el foco de un campo de texto: no dependas de `blur`.
- La alarma necesita un toque previo en la pantalla; tras recargar no suena hasta el siguiente toque.
- Las notificaciones solo funcionan con la app instalada en la pantalla de inicio. Safari exige mostrar algo en cada aviso. Con el teléfono bloqueado la app se congela: la alarma del descanso no puede salir sola.
- El ícono de una app instalada no cambia solo: hay que borrarla y agregarla de nuevo, y al borrarla se pierden sus datos y el código de avisos. Siempre copia primero; no cambiar el ícono sin que lo pida.

## Pendientes conocidos
- "+ serie" tocado por error no se puede quitar.
- Excel en bloques (título del día y encabezados repetidos, sin columna Día) no se separa por días.
- Sin comprobar en un iPhone real: pantalla encendida, fotos HEIC, hoja de compartir.

## Revisiones
- 2026-12-31: revisión completa inicial, 19 errores corregidos (entrenar, datos, Excel, dibujos).
