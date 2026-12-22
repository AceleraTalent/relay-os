#!/bin/bash
# Instala Forth OS en este Mac (o la actualiza) con un solo comando:
#   curl -fsSL https://raw.githubusercontent.com/AceleraTalent/relay-os/main/instalar.sh | bash
# Baja el zip de la última versión, reemplaza la app en Aplicaciones y la abre.
# Lo que la app ya tenía guardado (ejecuciones y decisiones) no se toca.
set -euo pipefail

ZIP_URL="${FORTH_ZIP:-https://github.com/AceleraTalent/relay-os/releases/download/mac/Forth-OS-mac.zip}"
APP="/Applications/Forth OS.app"
TMP="$(mktemp -d)"
trap 'rm -rf "$TMP"' EXIT

if [ "$(uname)" != "Darwin" ]; then
  echo "Esto solo funciona en un Mac."
  exit 1
fi

echo "› Bajando Forth OS…"
if [ -f "$ZIP_URL" ]; then cp "$ZIP_URL" "$TMP/forth.zip"; else curl -fL --progress-bar "$ZIP_URL" -o "$TMP/forth.zip"; fi

echo "› Cerrando la versión abierta, si hay una…"
osascript -e 'tell application "Forth OS" to quit' >/dev/null 2>&1 || true
pkill -x "Forth OS" >/dev/null 2>&1 || true
sleep 1

echo "› Instalando en Aplicaciones…"
ditto -x -k "$TMP/forth.zip" "$TMP/app"
if [ -w /Applications ]; then
  rm -rf "$APP" && ditto "$TMP/app/Forth OS.app" "$APP"
else
  echo "  (pide la contraseña del Mac para escribir en Aplicaciones)"
  sudo rm -rf "$APP" && sudo ditto "$TMP/app/Forth OS.app" "$APP"
fi
# No está firmada por Apple: se quita la cuarentena y se firma en este Mac para que abra sin avisos
xattr -cr "$APP" 2>/dev/null || sudo xattr -cr "$APP"
codesign --force --deep --sign - "$APP" >/dev/null 2>&1 || sudo codesign --force --deep --sign - "$APP" >/dev/null 2>&1

echo "✓ Forth OS quedó instalada en Aplicaciones."
if [ -z "${FORTH_NO_ABRIR:-}" ]; then open "$APP"; fi
