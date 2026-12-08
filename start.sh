#!/bin/sh
cd "$(dirname "$0")" || exit 1
command -v node >/dev/null || { echo "Install Node.js from https://nodejs.org then try again."; exit 1; }
[ -f node_modules/.package-lock.json ] || npm ci || exit 1
npm run local
