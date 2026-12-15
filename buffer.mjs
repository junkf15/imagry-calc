import {calculate} from './calculator.mjs';

/**
 * Continuous fluid approximation: compressed payload enters an initially
 * empty buffer during recording; the shared link is unavailable initially
 * and then stays available. Wire overhead reduces effective payload service.
 * Capacity is compressed payload GB, not transmitted bytes. Overflow is
 * flagged using unconstrained occupancy; no data-loss behavior is assumed.
 */
export function bufferModel(p, {outage, capacity}) {
    const a = calculate(p);
    if (!Number.isFinite(outage) || outage < 0 || !Number.isFinite(capacity) || capacity <= 0)
        throw new RangeError('Enter a nonnegative outage and positive buffer capacity.');
    const duration = p.hours * 3600;
    const arrival = a.raw / p.c / 8 / 1000; // GB/s
    const service = p.l / (1 + p.o / 100) / 8 / 1000;
    const before = Math.min(outage, duration);
    const atOutage = arrival * before;
    const end = Math.max(0, atOutage + (arrival - service) * (duration - before));
    const peak = Math.max(atOutage, end);
    const wait = end > 0 ? Math.max(0, outage - duration) : 0;
    const drain = wait + end / service;
    const result = {duration, arrival, service, peak, end, drain, overflow: peak > capacity};
    if (!Object.values(result).filter(x => typeof x === 'number').every(Number.isFinite))
        throw new RangeError('Buffer inputs exceed numeric limits.');
    return result;
}
