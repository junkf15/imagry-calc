# Imagery Calc

A free, browser-based calculator for estimating image data generation, storage and communications bandwidth. It runs entirely on the device, requires no account, and can be installed as a Progressive Web App (PWA). It is a calculator, not an image encoder or bandwidth measurement tool.

**[Launch Imagery Calc](https://junkf15.github.io/imagry-calc/)** | [Source code](https://github.com/junkf15/imagry-calc) | [Deployment status](https://github.com/junkf15/imagry-calc/actions)

## Install and use

### iPhone or iPad

1. Open the launch URL above in Safari while connected to the internet.
2. Tap Share (the square with an upward arrow; on some Safari versions it is in the More menu).
3. Select **Add to Home Screen**. If the option is hidden, scroll through the share actions or use Edit Actions.
4. Enable **Open as Web App** if offered, name it Imagery Calc, and tap Add.
5. Launch the new icon from the Home Screen. Open it online at least once so the service worker can cache the application.
6. To check offline operation, enable airplane mode, close the app and reopen it. The calculator should work without a network connection if caching succeeded.

No App Store download, subscription, Apple developer account or configuration profile is needed. This is a Home Screen web app, not a native WidgetKit widget.

### Android

Open the launch URL in Chrome. From the browser menu, choose **Install app** or **Add to Home screen**, if offered. Follow the prompts. If installation is not offered, use the browser directly. Open online before testing offline use. Exact menu names vary by browser and OS.

### Desktop

Open the launch URL in any modern browser. A compatible browser may also offer an install-app option in its address bar or menu. Installation is optional.

### Updates and troubleshooting

When a new release is deployed, open the app online and reload it; close and reopen it if necessary. Existing Home Screen icons may retain old artwork. If the icon does not refresh, remove the shortcut and add it again from Safari. If offline operation fails, check that the live URL loads, allow the initial cache to complete, and retry. Clearing website data may remove the offline cache. Deployment status is available through the Actions link above. Availability and offline installation on a specific device depend on browser support and successful deployment.

## Default input values

All nine inputs can be changed interactively. **Reset defaults** restores the HTML defaults below; changing a value in the app does not alter the source code or permanently save a new default.

| Input | Default | Meaning |
|---|---:|---|
| Width | 1,024 px | Image width |
| Height | 1,024 px | Image height |
| Stored bits/pixel | 16 | Actual storage bit depth, not necessarily ADC resolution |
| Frame rate | 5 Hz | Frames acquired per second |
| Capture duration | 10 s | Length of recorded sequence |
| Compression ratio | 3:1 | Raw volume divided by compressed volume |
| Transfer deadline | 10 s | Allowed time to transmit the completed sequence |
| Link capacity | 10 Mbps | Available sustained link capacity allocated to this stream |
| Extra link overhead | 15% | Additional transmitted bytes relative to compressed payload |

Pixel dimensions must be positive integers; frame rate, capture duration, transfer deadline and link capacity must be positive. Compression must be at least 1:1; overhead cannot be negative. The UI specifies a minimum of 0.01 for positive fractional inputs. Supported stored bit depths are 8, 10, 12, 14, 16, 24 and 32.

## Understanding results

| Output | Expected value at defaults |
|---|---:|
| Frames | 50 |
| Raw generation | 83.89 Mbps |
| Raw volume | 104.86 MB |
| Compressed volume | 34.95 MB |
| Transfer volume including overhead | 40.20 MB |
| Required link | 32.16 Mbps |
| Transfer time | 32.16 s |
| Deadline status | Transfer exceeds deadline |

The calculator uses decimal units (1 MB = 1,000,000 bytes; 1 Mbps = 1,000,000 bits/s). Frame count is rounded up. With W and H in pixels, B in stored bits per pixel, F in Hz, D and T in seconds, C as compression ratio, O as overhead percent, and L in Mbps:

```text
frames           = ceil(F * D)
raw Mbps         = W * H * B * F / 1,000,000
raw MB           = W * H * B * frames / 8,000,000
compressed MB    = raw MB / C
transfer MB      = compressed MB * (1 + O / 100)
required Mbps    = transfer MB * 8 / T
transfer seconds = transfer MB * 8 / L
```

The transfer-time estimate assumes constant available throughput and no overlap between acquisition and the modeled transfer interval. It does not model latency, congestion, packet loss, variable compression, or other traffic. Select 16 bits for 12-bit samples stored in 16-bit containers; select 12 bits only for tightly packed 12-bit samples. Compression and overhead are assumptions, not measured properties. Avoid counting protocol overhead twice if the specified capacity already reflects application-layer throughput.

## Change permanent defaults in the source code

Open [index.html](index.html). The input form is formatted into readable sections. Search for the element IDs below or use the linked line references; line numbers may change in later releases. Edit the `value` attribute on the matching input; for stored bit depth move the `selected` attribute to the desired existing option.

| Input | Find in index.html | Current attribute |
|---|---|---|
| Width | [`id="w"`](index.html#L189) | `value="1024"` |
| Height | [`id="h"`](index.html#L195) | `value="1024"` |
| Stored bits/pixel | [`<select id="b">`](index.html#L203) | `<option selected>16</option>` |
| Frame rate | [`id="fps"`](index.html#L217) | `value="5"` |
| Capture duration | [`id="d"`](index.html#L223) | `value="10"` |
| Compression ratio | [`id="c"`](index.html#L229) | `value="3"` |
| Transfer deadline | [`id="t"`](index.html#L235) | `value="10"` |
| Link capacity | [`id="l"`](index.html#L241) | `value="10"` |
| Extra link overhead | [`id="o"`](index.html#L247) | `value="15"` |

For example, to change compression to 2:1 and overhead to 20%, change these two elements:

```html
<input id="c" type="number" min="1" step="any" value="2">
<input id="o" type="number" min="0" step="any" value="20">
```

These examples are illustrative only; the deployed defaults remain 3:1 and 15%. Do not change the element IDs unless you also update the JavaScript references in `render()`. The calculation engine is `function calculate(p)` in index.html. The reset button uses the HTML form defaults automatically.

For a permanent change:

1. Create a branch and edit index.html using GitHub's file editor or a local editor.
2. Update the default table and expected outputs in this README.
3. Update the default assertions in `tests/calculator.test.mjs` (including baseline expected numbers and affected regression cases) and the matching GREP assertions in `tests/source-checks.sh`.
4. Increment the cache version in [sw.js](sw.js), currently `imagery-calc-v5`, so installed applications refresh cached assets.
5. Commit, open a pull request, run and review available checks, then merge to main. Check GitHub Pages deployment and reload the live app online.
6. Verify the new startup values, Reset defaults, output calculations and offline behavior.

## Repository structure

| File | Purpose |
|---|---|
| [index.html](index.html) | HTML UI, CSS, default input values and JavaScript calculation engine |
| [manifest.webmanifest](manifest.webmanifest) | PWA name, launch scope and icon metadata |
| [sw.js](sw.js) | Offline caching and service worker version |
| [iris-icon.jpg](iris-icon.jpg) | Application artwork |
| .nojekyll | Static GitHub Pages publishing |
| README.md | User and developer documentation |

## Local development and hosting

Clone the repository and run a local static server (Python 3 shown):

```sh
git clone https://github.com/junkf15/imagry-calc.git
cd imagry-calc
bash scripts/fetch-background.sh
python3 -m http.server 8000
```

Open http://localhost:8000/ in a browser. A local server is preferable to opening index.html via a file URL because service workers require a secure context (HTTPS or localhost).

GitHub Pages is the production host. The CI/CD pipeline is merged; set Settings > Pages > Source to GitHub Actions to activate test-gated deployment. The workflow fetches and validates the background before testing and packaging. See `docs/CI-CD.md` for test instructions. Branch-based publication is not test-gated and does not generate the background asset.

No backend, API key or external runtime library is required. Inputs are processed locally. The repository and hosted source are public; do not commit credentials or proprietary information.

## Background photography

Milky Way over Rocky Mountain National Park — P. Gaines / National Park Service. [Source and public-domain rights](https://npgallery.nps.gov/AssetDetail/8626ef17-8163-4b4e-a742-d7439506f6d6). Original 1280 × 1600 JPEG. The build fetches it from NPS using `scripts/fetch-background.sh` and hosts it with the app for offline caching. The browser uses a dark overlay and 85% transparent cards; a solid dark background remains if the image cannot load. No external image request is made by the deployed browser app.
