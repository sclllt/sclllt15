#!/bin/sh
# Mac or Linux: run ./run-dev.sh to preview the site with live reload.
cd "$(dirname "$0")" || exit 1
if ! command -v node >/dev/null 2>&1; then
  echo "Node.js is not installed. Get the LTS version from https://nodejs.org"; exit 1
fi
if command -v npm >/dev/null 2>&1; then npm run dev; else node dev.mjs --open; fi
