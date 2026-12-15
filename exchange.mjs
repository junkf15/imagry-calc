import {DEFAULTS, VERSION} from './config.mjs';
import {calculate, valid} from './calculator.mjs';
import {cleanProfiles, saveProfile} from './profiles.mjs';
import {bufferModel} from './buffer.mjs';

/** Versioned JSON format: validate all fields before applying any changes. */
export function exportConfig(values, profiles, buffer) {
    calculate(values);
    bufferModel(values, buffer);
    return JSON.stringify({schema:1, appVersion:VERSION, values, profiles:cleanProfiles(profiles), buffer}, null, 2);
}
export function importConfig(text) {
    if (typeof text !== 'string' || text.length > 1000000) throw new RangeError('Configuration file too large.');
    const data = JSON.parse(text);
    if (!data || data.schema !== 1 || !valid(data.values) || !Array.isArray(data.profiles))
        throw new RangeError('Unsupported or invalid configuration file.');
    const profiles = cleanProfiles(data.profiles);
    if (profiles.length !== data.profiles.length || new Set(profiles.map(p=>p.name)).size !== profiles.length)
        throw new RangeError('Invalid or duplicate saved profiles.');
    const values = Object.fromEntries(Object.keys(DEFAULTS).map(k=>[k,data.values[k]]));
    const buffer = {outage:data.buffer?.outage, capacity:data.buffer?.capacity};
    bufferModel(values, buffer);
    return {values, profiles, buffer};
}
/** Imported profile names replace matching names; unrelated local profiles remain. */
export function mergeProfiles(existing, imported) {
    return imported.reduce((all, p)=>saveProfile(all,p.name,p.values),existing);
}
export function resultRows(p, settings) {
    const a = calculate(p), b = bufferModel(p,settings);
    return [
        ['Version',VERSION,''], ['Width',p.w,'px'], ['Height',p.h,'px'], ['Stored bit depth',p.b,'bits/pixel'],
        ['Frame rate',p.fps,'Hz'], ['Capture duration',p.d,'s'], ['Compression',p.c,'ratio'],
        ['Deadline',p.t,'s'], ['Link',p.l,'Mbps'], ['Overhead',p.o,'%'], ['Cameras',p.cameras,''],
        ['Recording duration',p.hours,'h'], ['Frames',a.frames,''], ['Raw generation',a.raw,'Mbps'],
        ['Raw clip',a.mb,'MB'], ['Compressed clip',a.compressed,'MB'], ['Transfer volume',a.wire,'MB'],
        ['Required link',a.required,'Mbps'], ['Transfer time',a.seconds,'s'], ['Continuous link rate',a.streamMbps,'Mbps'],
        ['Raw storage',a.storageRawGB,'GB'], ['Compressed storage',a.storageGB,'GB'],
        ['Initial outage',settings.outage,'s'], ['Buffer capacity',settings.capacity,'GB'],
        ['Peak buffer',b.peak,'GB'], ['End buffer',b.end,'GB'], ['Post-recording drain',b.drain,'s'],
        ['Buffer overflow',b.overflow?'Yes':'No','']
    ];
}
export function resultsCSV(p, settings) {
    return 'Parameter,Value,Unit\n'+resultRows(p,settings).map(row=>row.join(',')).join('\n')+'\n';
}
export function resultsText(p, settings) {
    return 'Imagery Calc engineering estimate\n'+resultRows(p,settings).map(([k,v,u])=>k+': '+(typeof v==='number'?Number(v.toPrecision(8)):v)+(u?' '+u:'')).join('\n');
}
