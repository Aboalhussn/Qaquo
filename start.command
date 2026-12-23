#!/bin/bash
# Double click on a Mac (also works on Linux: ./start.command)
cd "$(dirname "$0")" || exit 1
export PATH="$PATH:/opt/homebrew/bin:/usr/local/bin"
hold() { echo; read -r -p "  Enter " _; exit 1; }
if ! command -v node >/dev/null; then echo; echo "  نصّب Node.js من https://nodejs.org (نسخة LTS) وافتح هالملف مرة لخ."; echo "  Install Node.js from https://nodejs.org (LTS), then open this file again."; hold; fi
if ! node -e "var v=process.versions.node.split('.').map(Number);process.exit(v[0]==20?(v[1]<19?1:0):v[0]==22?(v[1]<12?1:0):v[0]<23?1:0)"; then echo; echo "  نسختك من Node.js قديمة: $(node -v)"; echo "  Your Node.js is too old. Get the LTS version from https://nodejs.org"; hold; fi
if ! node scripts/start.mjs --check; then echo "  اول مرة: ننزل ملفات اللعبة... | First time: downloading the parts..."; npm install --include=dev --no-audit --no-fund || hold; fi
node scripts/start.mjs "$@" || hold
