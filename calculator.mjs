import {BIT_DEPTHS, DEFAULTS} from './config.mjs';

/**
 * Validate the complete configuration, including saved configurations.
 * Deliberately reject empty strings instead of interpreting them as zero.
 */
export function valid(p) {
    if (!p || typeof p !== 'object') return false;
    if (!Object.keys(DEFAULTS).every(k => typeof p[k] === 'number' && Number.isFinite(p[k]))) return false;
    return Number.isSafeInteger(p.w) && p.w >= 1 &&
        Number.isSafeInteger(p.h) && p.h >= 1 &&
        BIT_DEPTHS.includes(p.b) &&
        p.fps >= .01 && p.d >= .01 && p.c >= 1 &&
        p.t >= .01 && p.l >= .01 && p.o >= 0 &&
        Number.isSafeInteger(p.cameras) && p.cameras >= 1 && p.hours >= .01;
}

/**
 * Pure engineering calculation. All cameras are identical, simultaneous
 * sources sharing one aggregate link. Frames are rounded per camera.
 * Recording storage excludes transport overhead. Decimal MB/GB/TB.
 * No overlap between clip acquisition and modeled clip transmission.
 */
export function calculate(p) {
    if (!valid(p)) throw new RangeError('Invalid configuration');
    const {w, h, b, fps, d, c, t, l, o, cameras, hours} = p;
    const framesPerCamera = Math.ceil(fps * d);
    const frames = framesPerCamera * cameras;
    const raw = w * h * b * fps * cameras / 1e6;
    const mb = w * h * b * frames / 8e6;
    const compressed = mb / c;
    const wire = compressed * (1 + o / 100);
    const storageRawGB = w * h * b * Math.ceil(fps * hours * 3600) * cameras / 8e9;
    const result = {
        framesPerCamera, frames, raw, mb, compressed, wire,
        required: wire * 8 / t, seconds: wire * 8 / l,
        streamMbps: raw / c * (1 + o / 100),
        storageRawGB, storageGB: storageRawGB / c
    };
    if (!Object.values(result).every(Number.isFinite)) throw new RangeError('Values exceed numeric range');
    return result;
}

/** Sweep one input while holding all others constant. Return actual x/y values. */
export function sensitivity(p, axis, metric) {
    const axes = {
        c: [1, 2, 3, 5, 10, 20, 50, 100],
        fps: [1, 2, 5, 10, 15, 30, 60],
        cameras: [1, 2, 4, 8, 16, 32],
        w: [256, 512, 1024, 2048, 4096],
        hours: [1, 2, 4, 8, 12, 24, 48]
    };
    const metrics = ['required', 'streamMbps', 'seconds', 'storageGB'];
    if (!Object.hasOwn(axes, axis) || !metrics.includes(metric)) throw new RangeError('Invalid chart selection');
    const values = [...new Set([...axes[axis], p[axis]])].sort((a, b) => a - b);
    return values.map(x => ({x, y: calculate({...p, [axis]: x})[metric]}));
}
