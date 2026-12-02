#!/usr/bin/env bash
# Builds public/cv.pdf from the LaTeX CV with the phone number removed (the site must not
# publish it). Everything else in the CV header is kept.
# Usage: scripts/build-cv.sh [path/to/BenHamouda_Dhia-CV.tex]
set -euo pipefail

src=${1:-"/media/dhiabenhamouda/Dhia/CV Resume/cv_source_files/BenHamouda_Dhia-CV.tex"}
root=$(cd "$(dirname "$0")/.." && pwd)
tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT

cp "$src" "$tmp/cv.tex"
python3 - "$tmp/cv.tex" <<'PY'
import re, sys
p = sys.argv[1]
s = open(p, encoding="utf-8").read()
s = s.replace(r"{\cvphone \;|\; ", "{")
s = re.sub(r"\\newcommand\{\\cvphone\}\{[^}]*\}", r"\\newcommand{\\cvphone}{}", s)
open(p, "w", encoding="utf-8").write(s)
PY

(cd "$tmp" && latexmk -pdf -interaction=nonstopmode -quiet cv.tex >/dev/null)
if pdftotext "$tmp/cv.pdf" - | grep -qE '\+[0-9]{2}[ 0-9]{6,}'; then
  echo "A phone number is still in the PDF, not copying it." >&2
  exit 1
fi
cp "$tmp/cv.pdf" "$root/public/cv.pdf"
echo "wrote public/cv.pdf"
