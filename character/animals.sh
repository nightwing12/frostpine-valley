#!/bin/sh
# Rebuilds every four-legged animal (about 20 seconds), then the compressed copies and the game.
cd "$(dirname "$0")/.."; for k in ${*:-deer elk moose fox squirrel}; do .blender/Scripts/python.exe character/deer.py $k > "${TMPDIR:-/tmp}/$k.log" 2>&1 || { echo "$k failed"; tail -4 "${TMPDIR:-/tmp}/$k.log"; } & done; wait
.blender/Scripts/python.exe character/shrink.py && node build.cjs
