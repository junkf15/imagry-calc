#!/usr/bin/env bash
set -euo pipefail
grep -q 'export const DEFAULTS' config.mjs
grep -q 'src="ui.mjs"' index.html
grep -q 'id="savedProfile"' index.html
grep -q 'id="cameras"' index.html
grep -q 'id="chart"' index.html
grep -q 'type="reset"' index.html
grep -q 'apple-touch-icon' index.html
grep -q 'serviceWorker.register' ui.mjs
grep -q 'caches.open' sw.js
if git grep -nEI '-----BEGIN ([A-Z ]+ )?PRIVATE KEY-----|gh[pousr]_[A-Za-z0-9]{30,}|AKIA[A-Z0-9]{16}' -- index.html sw.js manifest.webmanifest config.mjs calculator.mjs profiles.mjs ui.mjs; then
  echo 'Possible embedded secret'; exit 1
fi
