#!/usr/bin/env bash
# Arma la app de Android firmada y la deja en descargas/. Requiere Node 24, ANDROID_HOME, PASO_LLAVE (ruta) y PASO_CLAVE.
set -euo pipefail
cd "$(dirname "$0")"
: "${ANDROID_HOME:?}" "${PASO_LLAVE:?sin la llave de siempre, los teléfonos rechazan la actualización}" "${PASO_CLAVE:?}"
[ -d node_modules ] || npm ci
npm run -s sync
(cd android && ./gradlew --max-workers=3 -q assembleRelease)
mkdir -p ../descargas
cp android/app/build/outputs/apk/release/app-release.apk ../descargas/1-paso.apk
v=$(grep -o "VERSION='[0-9.]*'" ../js/version.js | grep -o "[0-9.]*[0-9]")
echo "{\"version\":\"$v\"}" > ../descargas/version.json
echo "Lista la $v"
