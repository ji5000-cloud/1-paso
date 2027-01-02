# MAPA de 1•paso

App web (PWA) de registro de gym para iPhone y Android: rutinas, reloj entre series, historial. Datos en el teléfono; cuentas opcionales con Supabase. Sin compilar: se publica la carpeta tal cual.

## Si quieres cambiar X → archivo (función o sección)

| Quieres cambiar | Archivo (función / sección) |
|---|---|
| Inicio, vista Hoy, avisos de la parte superior | `js/app.js` → `todayView()`, `alerts()` |
| Cómo se dibuja cada pantalla | `js/app.js` → `render()` |
| Guardar datos en el teléfono | `js/store.js` → `save()`, `load()` |
| Migrar datos de versiones viejas | `js/store.js` → `upgrade()` |
| Valores por defecto de ajustes (sonido, colores) | `js/core.js` → `SETTINGS`, `readSettings()` |
| Perfil, edad y gasto basal | `js/core.js` → `readProfile()`, `basal()` |
| Metas semanales, medallas, racha | `js/goals.js` → `weekGoals()`, `medals()`, `streak()` |
| Leer rutina desde Excel | `js/rows.js` → `parseSheets()`, `parseRest()`, `parseReps()`; `js/xlsx.js` → `readXlsx()` |
| Sonidos de alarma | `js/sound.js` → `ALARMS`, `ring()` |
| Aviso diario en la web | `js/push.js` → `enable()`, `upcoming()` |
| Aviso diario en Android | `js/nativo.js` → `alarmAt()`, `daily()`; `movil/android/app/src/main/java/cl/unpaso/app/Avisos.java` |
| Cuentas, entrar, registrarse | `js/cloud.js` → `signIn()`, `signUp()` |
| Sincronizar con la nube | `js/cloud.js` → `push()`, `pull()`; `js/merge.js` → `merge()` |
| Dirección/clave de Supabase | `js/config.js` → `CLOUD` (no copiar valores) |
| Figuras de ejercicios (SVG) | `js/figures.js` → `side()`, `front()` |
| Consejos del día | `js/tips.js` → `TIPS`, `tipFor()` |
| Tutorial de uso | `js/tour.js` → `TOUR` |
| Guías paso a paso de cada ejercicio | `js/guias.js` → `GUIDES` |
| Textos legales y términos | `js/legal.js` → `LEGAL`, `TERMS` |
| Notas de novedades de la app | `js/version.js` → `NEWS` |
| Versión (subir al publicar) | `js/version.js` → `VERSION`; `sw.js` → `VERSION` |
| Lista de archivos sin conexión | `sw.js` → `FILES` |
| Colores y tipografía | `styles.css` → `:root` (líneas 3 en adelante) |
| Estructura de la pantalla | `index.html` |
| Cabeceras de seguridad y reglas de publicación | `vercel.json` |
| Tablas y permisos de la nube | `supabase/tablas.sql`, `profes.sql`, `verificacion.sql` |
| Aviso diario en la nube | `supabase/functions/avisos/index.ts`, `supabase/avisos.sql` |
| Vigía (revisión horaria) | `.github/vigia.mjs`, `supabase/functions/vigia/` |

## Carpetas

- `js/`: lógica y pantallas de la app (ver tabla).
- `test/`: pruebas `node --test` (`*.test.js`) y E2E (`e2e.cjs`, `android.cjs`).
- `supabase/`: SQL de tablas, permisos, avisos, noticias, fotos; funciones `functions/`.
- `movil/`: proyecto Capacitor para Android (`android/`); `armar.sh` lo arma.
- `descargas/`: APK y `version.json` servidos en la web.
- `anim/`: animaciones WebP de ejercicios (`*-p.webp` son pósters).
- `icons/`, `fonts/`: íconos, logo y tipografía Barlow.
- `vendor/`: `fflate.js`, librería de ZIP para Excel.
- `tools/`: scripts de arte y animación (`atleta/`, `manga/`, `logo.py`, `icon.cjs`).
- `docs/`: `aprendizajes.md` (leer antes de cambiar) y diseño/plan en `superpowers/`.
- `.github/`: workflows `android.yml` (Android) y `vigia.yml` (revisión horaria).
- `admidas/`: OTRA app, generada desde otro repositorio. No editar.

## Órdenes

- Arrancar: `npm start` (http://localhost:8080)
- Probar: `npm test`; E2E: `npm run e2e` (requiere Playwright y openpyxl)
- Publicar: push a `main`; Vercel publica solo (https://1-paso.vercel.app). Antes, subir versión en `js/version.js` y `sw.js`.
- Android: `movil/armar.sh` (deja la APK en `descargas/`); workflow `android.yml`.
- Supabase: `supabase/prueba.sh` prueba las tablas en local.

## No abrir (grandes, generados o binarios)

- `admidas/assets/`, `admidas/prueba/`: generados, no editar.
- `vendor/fflate.js` (2.665 líneas, librería minificada).
- `movil/package-lock.json` (1.205 líneas).
- `descargas/1-paso.apk`, `movil/android/gradle/wrapper/gradle-wrapper.jar`: binarios.
- `anim/*.webp`, `fonts/*.woff2`, `icons/*.png`, `movil/android/**/*.png`.
- `movil/android/gradlew`: script generado.
