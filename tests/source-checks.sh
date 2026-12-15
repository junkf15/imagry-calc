#!/usr/bin/env bash
set -euo pipefail
grep -q 'id="c"[^>]*value="3"' index.html
grep -q 'id="o"[^>]*value="15"' index.html
grep -q 'type="reset"' index.html
grep -q 'apple-touch-icon' index.html
grep -q 'serviceWorker.register' index.html
grep -q 'caches.open' sw.js
if git grep -nEI '-----BEGIN ([A-Z ]+ )?PRIVATE KEY-----|gh[pousr]_[A-Za-z0-9]{30,}|AKIA[A-Z0-9]{16}' -- index.html sw.js manifest.webmanifest; then
  echo 'Possible embedded secret'; exit 1
fi
