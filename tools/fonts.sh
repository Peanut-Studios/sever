#!/usr/bin/env bash
# Rebuilds the two small web fonts from the Google Fonts sources (needs pip packages fonttools and brotli).
# Usage: tools/fonts.sh <folder with sixcaps-SixCaps.ttf and archivo-Archivo.ttf>
set -euo pipefail
src="$1"; out="$(dirname "$0")/../game/assets/fonts"; U="U+0020-007E,U+00D7,U+2212,U+2019"
fonttools varLib.instancer "$src/archivo-Archivo.ttf" wdth=87 wght=400:800 -o /tmp/archivo-narrowed.ttf
pyftsubset "$src/sixcaps-SixCaps.ttf" --unicodes="$U" --flavor=woff2 --output-file="$out/SixCaps.woff2"
pyftsubset /tmp/archivo-narrowed.ttf --unicodes="$U" --flavor=woff2 --output-file="$out/Archivo.woff2"
