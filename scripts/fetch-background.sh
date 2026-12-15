#!/usr/bin/env bash
set -euo pipefail
curl --fail --location --retry 3 --max-time 90 --output milky-way.jpg 'https://npgallery.nps.gov/GetAsset/8626ef17-8163-4b4e-a742-d7439506f6d6/original.jpg'
python3 - <<'PY'
from pathlib import Path
p=Path('milky-way.jpg')
b=p.read_bytes()
assert len(b)>100000 and b.startswith(bytes.fromhex('ffd8')) and b.endswith(bytes.fromhex('ffd9')), 'Invalid background JPEG'
PY
