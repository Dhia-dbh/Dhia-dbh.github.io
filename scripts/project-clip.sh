#!/usr/bin/env bash
# Prepares a project's preview for the demos carousel:
#   scripts/project-clip.sh <project id> <video or image> [start seconds] [length seconds]
# A video becomes public/projects/<id>.mp4 (16:9, muted, at most 10 s) plus its still <id>.jpg.
# An image only becomes the still. Set STILL_AT to pick the second the still is taken from.
set -euo pipefail

MAX_SECONDS=10
id=${1:?project id, as in src/content/site.ts}
src=${2:?video or image file}
start=${3:-0}
length=${4:-8}
out="$(cd "$(dirname "$0")/.." && pwd)/public/projects"
frame='scale=1280:720:force_original_aspect_ratio=increase:flags=lanczos,crop=1280:720'
mkdir -p "$out"

case "${src,,}" in
  *.jpg | *.jpeg | *.png | *.webp | *.avif)
    ffmpeg -v error -y -i "$src" -vf "$frame" -map_metadata -1 -q:v 3 -frames:v 1 "$out/$id.jpg"
    ls -lh "$out/$id.jpg"
    exit 0
    ;;
esac

if ! awk -v l="$length" -v m="$MAX_SECONDS" 'BEGIN { exit !(l > 0 && l <= m) }'; then
  echo "The clip can be at most $MAX_SECONDS s long, got $length." >&2
  exit 1
fi

ffmpeg -v error -y -ss "$start" -t "$length" -i "$src" -an -map_metadata -1 -vf "$frame,fps=30" \
  -c:v libx264 -profile:v high -crf 25 -preset slow -pix_fmt yuv420p -movflags +faststart "$out/$id.mp4"
ffmpeg -v error -y -ss "${STILL_AT:-0}" -i "$out/$id.mp4" -frames:v 1 -q:v 3 "$out/$id.jpg"
ls -lh "$out/$id.mp4" "$out/$id.jpg"
