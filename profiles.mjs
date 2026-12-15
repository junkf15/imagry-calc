import {DEFAULTS} from './config.mjs';
import {valid} from './calculator.mjs';

/** Local-only configuration storage; names are displayed as text, never HTML. */
export const PROFILE_KEY = 'imagery-calc.profiles.v1';
export function cleanProfiles(raw) {
    if (!Array.isArray(raw)) return [];
    return raw.filter(x => x && typeof x.name === 'string' && x.name.trim() &&
        x.name.length <= 80 && valid(x.values)).map(x => ({
            name: x.name, values: Object.fromEntries(Object.keys(DEFAULTS).map(k => [k, x.values[k]]))
        }));
}
export function loadProfiles(store) {
    try {
        return cleanProfiles(JSON.parse(store.getItem(PROFILE_KEY) || '[]'));
    } catch {
        return [];
    }
}
export function saveProfile(profiles, name, values) {
    name = name.trim();
    if (!name || name.length > 80 || !valid(values)) throw new RangeError('Enter a valid name and configuration.');
    return cleanProfiles([...profiles.filter(x => x.name !== name), {name, values}]);
}
export function persistProfiles(store, profiles) {
    store.setItem(PROFILE_KEY, JSON.stringify(cleanProfiles(profiles)));
}
