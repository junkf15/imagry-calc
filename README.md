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

All eleven inputs can be changed interactively. **Reset defaults** restores the configuration in [config.mjs](config.mjs). Named configurations can be saved separately on the device.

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
| Identical cameras | 1 | Number of simultaneous identical streams sharing one link |
| Continuous recording | 8 h | Independent duration used to calculate storage |

Pixel dimensions and camera count must be positive integers; frame rate, capture duration, transfer deadline and link capacity must be positive. Compression must be at least 1:1; overhead cannot be negative. The UI specifies a minimum of 0.01 for positive fractional inputs. Supported stored bit depths are 8, 10, 12, 14, 16, 24 and 32.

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
| Continuous link rate | 32.16 Mbps |
| Uncompressed recording storage (8 h) | 301.99 GB |
| Compressed recording storage (8 h) | 100.66 GB |
| Deadline status | Clip exceeds deadline |

The calculator uses decimal units (1 MB = 1,000,000 bytes; 1 Mbps = 1,000,000 bits/s). Frame count is rounded up. With W and H in pixels, B in stored bits per pixel, F in Hz, D and T in seconds, C as compression ratio, O as overhead percent, L in Mbps, N as identical camera count, and hours as recording duration:

```text
frames           = N * ceil(F * D)
raw Mbps         = W * H * B * F * N / 1,000,000
raw MB           = W * H * B * frames / 8,000,000
compressed MB    = raw MB / C
transfer MB      = compressed MB * (1 + O / 100)
required Mbps    = transfer MB * 8 / T
transfer seconds = transfer MB * 8 / L
continuous Mbps  = raw Mbps / C * (1 + O / 100)
raw storage GB   = W * H * B * N * ceil(F * 3600 * hours) / 8,000,000,000
compressed GB    = raw storage GB / C
```

The transfer-time estimate assumes constant available throughput and no overlap between acquisition and the modeled transfer interval. It does not model latency, congestion, packet loss, variable compression, or other traffic. Select 16 bits for 12-bit samples stored in 16-bit containers; select 12 bits only for tightly packed 12-bit samples. Compression and overhead are assumptions, not measured properties. Avoid counting protocol overhead twice if the specified capacity already reflects application-layer throughput.

## Using the new engineering tools

- **Saved configurations:** enter a name, select Save / replace, and later choose it from the list and select Load. Saving with the same name replaces that configuration. Delete removes the selected saved configuration. Data is stored using browser localStorage; it is not synchronized or sent to a server. Clearing site data removes it. Reset does not delete profiles.
- **Camera / image-format presets:** select a generic image format to populate width, height and stored bits per pixel. Frame rate and other settings remain unchanged. These are not manufacturer-certified camera modes.
- **Compression presets:** choose an illustrative ratio from 1:1 to 100:1 or enter a custom value. Presets are estimates, not assurances of codec performance or scientific pixel fidelity.
- **Multiple cameras:** specify the number of identical, simultaneous camera streams sharing one link. All data volumes and rates are aggregate; total frames and per-camera frames are both displayed. Mixed camera settings are not modeled.
- **Recording storage:** enter hours independently of clip duration. Raw and compressed storage are reported in decimal GB/TB, excluding communications overhead and filesystem overhead.
- **Sensitivity chart:** choose one varied input and one output. Bars start at zero with a shared scale, current input is marked with an asterisk, and numeric values are displayed. Other settings remain fixed. Flat curves are expected when the selected input does not influence the selected metric.

## Change permanent defaults in the source code

Edit the DEFAULTS object in [config.mjs](config.mjs). It is the single source of truth for factory values and the reset button. The same file contains CAMERA_PRESETS and COMPRESSION_PRESETS. No HTML value attributes need to be edited.

```js
export const DEFAULTS = Object.freeze({
    w: 1024, h: 1024, b: 16, fps: 5, d: 10, c: 3, t: 10,
    l: 10, o: 15, cameras: 1, hours: 8
});
```

Keys correspond to HTML control IDs. w/h = pixels; b = stored bits; fps = Hz; d/t = seconds; c = compression ratio; l = Mbps; o = percentage; cameras = integer count; hours = recording duration. The formulas and validation are in [calculator.mjs](calculator.mjs), UI and event handling in [ui.mjs](ui.mjs), and local profile logic in [profiles.mjs](profiles.mjs).

For permanent changes, use a feature branch, update the defaults regression fixture and affected expected results in tests, update this README, bump the service-worker cache version, open a PR and require passing CI before merging.

## Version 1.2.0: navigation, buffering and exchange

The bottom navigation provides Calculate, Storage, Analysis, Compare and Settings. Inputs remain active across tabs. Settings contains saved profiles; Compare compares current inputs against one saved profile. Calculate provides CSV results and native sharing (clipboard or text-file fallback). Settings exports or imports a versioned JSON file containing the active inputs, buffer settings and saved profiles. Import validates the entire file before applying it; matching saved names are replaced, others remain. Files never leave the device unless the user shares them.

Storage includes an initially empty compressed-payload buffer with a single initial link outage, then continuous availability. It uses the configured recording hours and simultaneous camera count. Buffer defaults in config.mjs are 60 seconds of outage and 128 decimal GB capacity. Let A = raw Mbps / compression / 8000 (GB/s), S = link Mbps / (1 + overhead/100) / 8000 (GB/s), T = recording hours × 3600 and U = min(outage,T). Occupancy at outage end is A×U; end occupancy is max(0,A×U+(A-S)×(T-U)); peak is the larger of those two. Drain time after recording is end/S plus any remaining outage. Capacity comparison flags overflow, not a data-loss simulation. This is a fluid approximation; packet/frame bursts, repeated outages, rate variations and filesystem overhead are not modeled.

See [changelog](CHANGELOG.md), [release/rollback guide](docs/RELEASE.md) and [CI/CD guide](docs/CI-CD.md). The app displays the semantic version from config.mjs.

## Contextual input and equation reference (v1.3.0)

Every input has a circled information icon, including selectors, buffer settings and configuration import. Hover with a mouse, tap on a touchscreen, or focus the icon with a keyboard. The shared help panel provides definitions, units and illustrative common values. Output icons explain the corresponding production equation, symbols, units and assumptions; the chart points and comparison results use the same equation reference. Close the panel with Close, Escape, or an outside click. No Internet connection is needed once the app is cached.

The reference catalog lives in [help.mjs](help.mjs). Keep its equations synchronized with [calculator.mjs](calculator.mjs) and [buffer.mjs](buffer.mjs). Examples are planning illustrations rather than measured specifications.

## Repository structure

| File | Purpose |
|---|---|
| [index.html](index.html) | HTML view and Milky Way CSS |
| [config.mjs](config.mjs) | Defaults and presets |
| [calculator.mjs](calculator.mjs) | Pure calculations, validation and chart data |
| [profiles.mjs](profiles.mjs) | Saved configuration storage |
| [ui.mjs](ui.mjs) | UI, event handling and chart rendering |
| [buffer.mjs](buffer.mjs) | Buffer model |
| [help.mjs](help.mjs) | Contextual input and output equation reference |
| [exchange.mjs](exchange.mjs) | Configuration JSON and results export |
| [playwright.config.mjs](playwright.config.mjs) | Real-browser test configuration |
| [eslint.config.mjs](eslint.config.mjs) | JavaScript static analysis rules |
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
