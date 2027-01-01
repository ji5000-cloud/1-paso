# 1•paso

App web para iPhone y Android: crea o importa tu rutina, toca el reloj al terminar cada serie (o usa el contrarreloj en planchas) y revisa tu historial. Los datos quedan en el teléfono.

- `npm start` la abre en http://localhost:8080 · `npm test` prueba la lógica · `npm run e2e` recorre la app completa (requiere Playwright y openpyxl).
- No se compila: se publica la carpeta tal cual en cualquier hosting con HTTPS (por ejemplo, GitHub Pages).
- En el iPhone: Safari → Compartir → Agregar a pantalla de inicio.
- Aviso diario: `supabase/avisos.sql`, la función `supabase/functions/avisos` (sin verificación de JWT) y `supabase/avisos_reloj.sql`, en ese orden.
- Publicada en https://1-paso.vercel.app: Vercel publica solo cada cambio en `main`. `.vercelignore` deja fuera notas y pruebas.
- Cuentas: `js/cloud.js` habla con Supabase. Las tablas y sus permisos están en `supabase/tablas.sql`, `profes.sql` y `verificacion.sql`, siempre en ese orden (`supabase/prueba.sh` las prueba en local); la dirección y la clave publicable, en `js/config.js`. Si se vacía, la app funciona sin cuentas.
- Al publicar cambios, sube la versión en `js/version.js` y `sw.js`.

- `admidas/` es otra app (AdMidas), publicada en /admidas/. Se genera desde el repositorio privado `Midasadmin`: no se edita a mano, y su regla en `vercel.json` va última.

Incluye fflate (MIT) y Barlow Condensed (OFL). Las ilustraciones y el logo son propios; las letras del logo parten de Knewave (OFL).
- Noticias del inicio: `supabase/noticias.sql`, después de `verificacion.sql`.
- App de Android: carpeta `movil`, se arma con `movil/armar.sh` y queda en `descargas/`.
- Fotos entre profe y alumnos: `supabase/fotos.sql`, después de `verificacion.sql`.
- Vigía: `supabase/interno.sql`, `supabase/vigia.sql`, la función `supabase/functions/vigia` (sin verificación de JWT) y `supabase/vigia_reloj.sql`, en ese orden.
