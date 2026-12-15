// Semantic release version, used by the UI and release workflow.
export const VERSION = '1.2.0';

/**
 * Single source of truth for factory defaults and illustrative presets.
 * Units: pixels, stored bits/pixel, Hz, seconds, Mbps, percent, hours.
 * Change DEFAULTS here; update the documented examples and regression fixture.
 * Presets are generic image formats, not verified camera operating modes.
 */
export const DEFAULTS = Object.freeze({
    w: 1024, h: 1024, b: 16, fps: 5, d: 10, c: 3, t: 10,
    l: 10, o: 15, cameras: 1, hours: 8
});
export const BIT_DEPTHS = Object.freeze([8, 10, 12, 14, 16, 24, 32]);
export const CAMERA_PRESETS = Object.freeze([
    {name: 'VGA (640 × 480, 8-bit)', w: 640, h: 480, b: 8},
    {name: 'HD (1280 × 720, 8-bit)', w: 1280, h: 720, b: 8},
    {name: 'Full HD (1920 × 1080, 8-bit)', w: 1920, h: 1080, b: 8},
    {name: '1K square (16-bit)', w: 1024, h: 1024, b: 16},
    {name: '2K square (16-bit)', w: 2048, h: 2048, b: 16},
    {name: '4K UHD (3840 × 2160, 8-bit)', w: 3840, h: 2160, b: 8},
    {name: '4K square (16-bit)', w: 4096, h: 4096, b: 16}
]);
export const COMPRESSION_PRESETS = Object.freeze([
    {name: 'Uncompressed — 1:1', c: 1},
    {name: 'Lossless planning — 2:1', c: 2},
    {name: 'Moderate compression — 3:1', c: 3},
    {name: 'Lossy example — 10:1', c: 10},
    {name: 'Viewing-quality example — 50:1', c: 50},
    {name: 'High compression example — 100:1', c: 100}
]);

// Independent buffer-model settings: seconds of initial outage and payload GB.
export const BUFFER_DEFAULTS = Object.freeze({outage: 60, capacity: 128});
