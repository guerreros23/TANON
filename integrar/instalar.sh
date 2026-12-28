#!/bin/sh
# Copia TANON a una carpeta de archivos estáticos de la app.
# Uso: sh integrar/instalar.sh /ruta/de/la/app/archivos-estaticos/tanon
set -e
[ -n "$1" ] || { echo "Falta la carpeta de destino."; exit 1; }
aqui=$(cd "$(dirname "$0")" && pwd)
mkdir -p "$1"
cp "$aqui/../index.html" "$1/juego.html"
cp "$aqui/portada.webp" "$aqui/logo.webp" "$aqui/icono.webp" "$1/"
echo "TANON copiado en $1"
