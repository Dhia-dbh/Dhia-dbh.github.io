#!/usr/bin/env bash
# Builds public/BenHamouda_Dhia-CV.pdf from the LaTeX CV with the phone number removed (the site must not
# publish it). Everything else in the CV header is kept.
# The site is aimed at product and software employers, so by default the CV comes from the
# base/jobs-product branch of the CV repo, whatever branch is checked out there.
# Usage: scripts/build-cv.sh [path/to/BenHamouda_Dhia-CV.tex]
set -euo pipefail

cv_repo="/media/dhiabenhamouda/Dhia/CV Resume/cv_source_files"
cv_branch="base/jobs-product"
root=$(cd "$(dirname "$0")/.." && pwd)
tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT

if [ $# -ge 1 ]; then
  cp "$1" "$tmp/cv.tex"
else
  git -C "$cv_repo" show "$cv_branch:BenHamouda_Dhia-CV.tex" > "$tmp/cv.tex"
fi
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
cp "$tmp/cv.pdf" "$root/public/BenHamouda_Dhia-CV.pdf"
cp "$tmp/cv.pdf" "$root/public/cv.pdf" # old links to /cv.pdf keep working
echo "wrote public/BenHamouda_Dhia-CV.pdf and public/cv.pdf"
