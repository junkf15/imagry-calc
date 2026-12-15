import {VERSION, DEFAULTS, BUFFER_DEFAULTS, CAMERA_PRESETS, COMPRESSION_PRESETS} from './config.mjs';
import {calculate, valid, sensitivity} from './calculator.mjs';
import {loadProfiles, saveProfile, persistProfiles} from './profiles.mjs';
import {bufferModel} from './buffer.mjs';
import {exportConfig, importConfig, mergeProfiles, resultsCSV, resultsText} from './exchange.mjs';

// The HTML form is the view; config.mjs supplies its initial and reset values.
// Keep all calculations in calculator.mjs so CI tests the actual production code.
const el = id => document.getElementById(id);
const form = el('f');
const keys = Object.keys(DEFAULTS);
const fmt = n => n.toLocaleString(undefined, {maximumFractionDigits: 2});
const metrics = {
    required: 'Required clip bandwidth (Mbps)',
    streamMbps: 'Continuous link rate (Mbps)',
    seconds: 'Clip transfer time (s)',
    storageGB: 'Compressed recording storage (GB)'
};
let profiles = [];
try { profiles = loadProfiles(window.localStorage); } catch { /* Storage may be disabled. */ }

function readInputs() {
    return Object.fromEntries(keys.map(k => [k, el(k).value.trim() === '' ? NaN : Number(el(k).value)]));
}
function fillInputs(values) {
    for (const k of keys) el(k).value = String(values[k]);
}
function option(select, value, label) {
    const node = document.createElement('option');
    node.value = value;
    node.textContent = label;
    select.append(node);
}
function initPresets(select, values) {
    option(select, '', 'Custom / choose preset');
    values.forEach((p, i) => option(select, String(i), p.name));
}
function syncPresets(p) {
    const camera = CAMERA_PRESETS.findIndex(a => a.w === p.w && a.h === p.h && a.b === p.b);
    const compression = COMPRESSION_PRESETS.findIndex(a => a.c === p.c);
    el('cameraPreset').value = camera < 0 ? '' : String(camera);
    el('compressionPreset').value = compression < 0 ? '' : String(compression);
}
function refreshProfiles(selected = '') {
    const select = el('savedProfile');
    select.replaceChildren();
    option(select, '', 'Choose a saved configuration');
    profiles.forEach(p => option(select, p.name, p.name));
    select.value = selected;
    el('loadProfile').disabled = !select.value;
    el('deleteProfile').disabled = !select.value;
    const compare = el('compareProfile');
    const prior = compare.value;
    compare.replaceChildren();
    option(compare, '', 'Choose a saved configuration');
    profiles.forEach(p => option(compare, p.name, p.name));
    compare.value = profiles.some(p => p.name === prior) ? prior : '';
    renderCompare(readInputs());
}
function showProfileMessage(message) {
    el('profileMessage').textContent = message;
}
function commitProfiles(next) {
    // Persist first; do not report success or alter the in-memory list if saving fails.
    persistProfiles(window.localStorage, next);
    profiles = next;
}
function resultGrid(container, rows) {
    container.replaceChildren();
    for (const [label, number, suffix] of rows) {
        const cell = document.createElement('div');
        const title = document.createElement('small');
        const value = document.createElement('output');
        title.textContent = label;
        value.textContent = fmt(number) + suffix;
        cell.append(title, value);
        container.append(cell);
    }
}

/**
 * Accessible sensitivity chart. Bars start at zero, share a common maximum,
 * and are labelled with numeric values. One input varies while the others
 * remain fixed; the current setting is included and highlighted.
 * No third-party library or network call is required.
 */
function renderChart(p) {
    const chart = el('chart');
    chart.replaceChildren();
    const axis = el('chartAxis').value;
    const metric = el('chartMetric').value;
    const series = sensitivity(p, axis, metric);
    const max = Math.max(...series.map(point => point.y));
    el('chartTitle').textContent = metrics[metric];
    for (const {x, y} of series) {
        const row = document.createElement('div');
        row.className = 'chart-row';
        if (x === p[axis]) row.classList.add('current');
        const label = document.createElement('span');
        label.textContent = fmt(x) + (x === p[axis] ? ' *' : '');
        const track = document.createElement('div');
        track.className = 'chart-track';
        track.setAttribute('aria-hidden', 'true');
        const bar = document.createElement('div');
        bar.className = 'chart-bar';
        bar.style.width = (max > 0 ? y / max * 100 : 0) + '%';
        track.append(bar);
        const value = document.createElement('span');
        value.textContent = fmt(y);
        row.append(label, track, value);
        chart.append(row);
    }
}

// Compare a saved profile to the current values without modifying either.
function renderCompare(p) {
    const container = el('compareResults');
    container.replaceChildren();
    const other = profiles.find(x => x.name === el('compareProfile').value);
    if (!other || !valid(p)) {
        container.textContent = 'Select a saved configuration and enter valid current inputs.';
        return;
    }
    try {
        const a = calculate(p), b = calculate(other.values);
        for (const [key, title, unit] of [['required','Clip bandwidth',' Mbps'], ['streamMbps','Continuous rate',' Mbps'], ['storageGB','Storage',' GB'], ['seconds','Transfer time',' s']]) {
            const left = document.createElement('div'), right = document.createElement('div');
            left.textContent = 'Current ' + title + ': ' + fmt(a[key]) + unit;
            right.textContent = 'Saved ' + title + ': ' + fmt(b[key]) + unit;
            container.append(left, right);
        }
    } catch { container.textContent = 'Comparison exceeds numeric limits.'; }
}

// The buffer settings are independent of the camera form.
function readBuffer() {
    return Object.fromEntries(Object.keys(BUFFER_DEFAULTS).map(k => [k, el(k).value.trim() === '' ? NaN : Number(el(k).value)]));
}
function fillBuffer(settings) {
    for (const k of Object.keys(BUFFER_DEFAULTS)) el(k).value = String(settings[k]);
}
function renderBuffer(p) {
    try {
        const settings = readBuffer();
        const b = bufferModel(p, settings);
        resultGrid(el('bufferResults'), [
            ['Peak buffer', b.peak, ' GB'], ['End buffer', b.end, ' GB'],
            ['Post-recording drain', b.drain / 3600, ' h'],
            ['Payload generation', b.arrival * 8000, ' Mbps'],
            ['Effective link', b.service * 8000, ' Mbps']
        ]);
        el('bufferStatus').textContent = b.overflow ? 'Buffer capacity exceeded.' : 'Buffer capacity sufficient.';
    } catch (error) {
        el('bufferResults').replaceChildren();
        el('bufferStatus').textContent = error.message;
    }
}
function download(name, text, type) {
    const url = URL.createObjectURL(new Blob([text], {type}));
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = name;
    document.body.append(anchor);
    anchor.click();
    anchor.remove();
    window.setTimeout(()=>URL.revokeObjectURL(url), 1000);
}
function render() {
    const p = readInputs();
    syncPresets(p);
    renderCompare(p);
    renderBuffer(p);
    if (!form.checkValidity() || !valid(p)) {
        el('results').textContent = 'Enter valid values in all fields.';
        el('storageResults').replaceChildren();
        el('chart').replaceChildren();
        el('status').textContent = '';
        return;
    }
    try {
        const a = calculate(p);
        resultGrid(el('results'), [
            ['Total frames', a.frames, ''],
            ['Frames per camera', a.framesPerCamera, ''],
            ['Raw generation', a.raw, ' Mbps'],
            ['Raw clip volume', a.mb, ' MB'],
            ['Compressed clip', a.compressed, ' MB'],
            ['Transfer volume', a.wire, ' MB'],
            ['Required link', a.required, ' Mbps'],
            ['Transfer time', a.seconds, ' s'],
            ['Continuous link rate', a.streamMbps, ' Mbps']
        ]);
        el('status').textContent = (a.required <= p.l ? 'Clip fits within deadline.' : 'Clip exceeds deadline.') +
            (a.streamMbps <= p.l ? ' Continuous stream fits link.' : ' Continuous stream exceeds link.');
        resultGrid(el('storageResults'), [
            ['Uncompressed', a.storageRawGB, ' GB'],
            ['Compressed', a.storageGB, ' GB'],
            ['Compressed', a.storageGB / 1000, ' TB']
        ]);
        renderChart(p);
    } catch (error) {
        el('results').textContent = error.message;
        el('storageResults').replaceChildren();
        el('chart').replaceChildren();
        el('status').textContent = '';
    }
}

el('appVersion').textContent = 'v' + VERSION;
initPresets(el('cameraPreset'), CAMERA_PRESETS);
initPresets(el('compressionPreset'), COMPRESSION_PRESETS);
fillInputs(DEFAULTS);
fillBuffer(BUFFER_DEFAULTS);
refreshProfiles();
form.addEventListener('input', render);
form.addEventListener('submit', e => e.preventDefault());
form.addEventListener('reset', e => {
    e.preventDefault();
    fillInputs(DEFAULTS);
    fillBuffer(BUFFER_DEFAULTS);
    render();
});
el('cameraPreset').addEventListener('change', e => {
    if (e.target.value === '') return;
    const {w, h, b} = CAMERA_PRESETS[Number(e.target.value)];
    fillInputs({...readInputs(), w, h, b});
    render();
});
el('compressionPreset').addEventListener('change', e => {
    if (e.target.value === '') return;
    el('c').value = String(COMPRESSION_PRESETS[Number(e.target.value)].c);
    render();
});
el('savedProfile').addEventListener('change', e => {
    el('loadProfile').disabled = !e.target.value;
    el('deleteProfile').disabled = !e.target.value;
});
el('saveProfile').addEventListener('click', () => {
    const name = el('profileName').value.trim();
    const p = readInputs();
    try {
        if (!form.checkValidity()) throw new RangeError('Enter valid input values.');
        commitProfiles(saveProfile(profiles, name, p));
        refreshProfiles(name);
        showProfileMessage('Saved on this device.');
    } catch (error) { showProfileMessage('Not saved: ' + error.message); }
});
el('loadProfile').addEventListener('click', () => {
    const profile = profiles.find(p => p.name === el('savedProfile').value);
    if (!profile) return;
    fillInputs(profile.values);
    el('profileName').value = profile.name;
    render();
    showProfileMessage('Configuration loaded.');
});
el('deleteProfile').addEventListener('click', () => {
    const name = el('savedProfile').value;
    if (!name) return;
    try {
        commitProfiles(profiles.filter(p => p.name !== name));
        refreshProfiles();
        showProfileMessage('Configuration deleted.');
    } catch (error) { showProfileMessage('Not deleted: ' + error.message); }
});
for (const id of ['chartAxis', 'chartMetric']) el(id).addEventListener('change', render);
el('compareProfile').addEventListener('change', render);
const tabs = {
    Calculate: ['calculatePanel', 'resultsPanel'],
    Storage: ['storagePanel'],
    Analysis: ['analysisPanel'],
    Compare: ['comparePanel'],
    Settings: ['settingsPanel']
};
function navigate(name) {
    for (const [tab, panels] of Object.entries(tabs)) {
        for (const panel of panels) el(panel).hidden = tab !== name;
        el('nav' + tab).setAttribute('aria-current', tab === name ? 'page' : 'false');
    }
    window.scrollTo?.(0, 0);
}
for (const name of Object.keys(tabs)) el('nav' + name).addEventListener('click', () => navigate(name));
navigate('Calculate');
for (const id of Object.keys(BUFFER_DEFAULTS)) el(id).addEventListener('input', render);
el('exportResults').addEventListener('click', () => {
    try {
        download('imagery-results.csv', resultsCSV(readInputs(), readBuffer()), 'text/csv');
        el('resultsMessage').textContent = 'CSV prepared.';
    } catch (error) { el('resultsMessage').textContent = error.message; }
});
el('shareResults').addEventListener('click', async () => {
    try {
        const text = resultsText(readInputs(), readBuffer());
        if (navigator.share) {
            await navigator.share({title:'Imagery Calc results', text});
            el('resultsMessage').textContent = 'Share completed.';
        } else if (navigator.clipboard?.writeText) {
            await navigator.clipboard.writeText(text);
            el('resultsMessage').textContent = 'Results copied.';
        } else {
            download('imagery-results.txt', text, 'text/plain');
            el('resultsMessage').textContent = 'Text file prepared.';
        }
    } catch (error) { el('resultsMessage').textContent = error.name === 'AbortError' ? 'Share cancelled.' : error.message; }
});
el('exportConfig').addEventListener('click', () => {
    try {
        download('imagery-configurations.json', exportConfig(readInputs(), profiles, readBuffer()), 'application/json');
        el('exchangeStatus').textContent = 'Configuration file prepared.';
    } catch (error) { el('exchangeStatus').textContent = error.message; }
});
el('importConfig').addEventListener('change', async event => {
    const file = event.target.files?.[0];
    if (!file) return;
    try {
        if (file.size > 1000000) throw new RangeError('Configuration file too large.');
        const imported = importConfig(await file.text());
        commitProfiles(mergeProfiles(profiles, imported.profiles));
        fillInputs(imported.values);
        fillBuffer(imported.buffer);
        refreshProfiles();
        render();
        el('exchangeStatus').textContent = 'Configuration imported.';
    } catch (error) { el('exchangeStatus').textContent = 'Import failed: ' + error.message; }
    finally { event.target.value = ''; }
});
render();

// The service worker precaches every runtime module and the background.
if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('./sw.js').catch(console.error);
}
