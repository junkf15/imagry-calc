"""Check that Pages serves the exact deployed runtime modules, not a stale build."""
import os
import time
from pathlib import Path
from urllib.request import urlopen
from urllib.parse import urljoin

base = os.environ["PAGE_URL"].rstrip("/") + "/"
files = ["index.html", "config.mjs", "calculator.mjs", "profiles.mjs", "ui.mjs", "buffer.mjs", "exchange.mjs", "help.mjs", "sw.js", "manifest.webmanifest"]
for attempt in range(8):
    try:
        for name in files:
            with urlopen(urljoin(base, name) + "?smoke=" + str(time.time_ns()), timeout=15) as response:
                data = response.read()
                assert data == Path(name).read_bytes(), f"Stale or mismatched {name}"
                if name.endswith(".mjs"):
                    assert "javascript" in response.headers.get("Content-Type", ""), f"Wrong MIME type for {name}"
        with urlopen(urljoin(base, "milky-way.jpg"), timeout=15) as response:
            assert response.read(2) == bytes.fromhex("ffd8"), "Background unavailable"
        print("Production smoke checks passed")
        break
    except Exception as error:
        print(f"Attempt {attempt + 1}: {error}")
        if attempt == 7:
            raise
        time.sleep(10)
