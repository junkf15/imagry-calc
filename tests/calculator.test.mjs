import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync, existsSync} from 'node:fs';
import vm from 'node:vm';
import {DEFAULTS, CAMERA_PRESETS, COMPRESSION_PRESETS} from '../config.mjs';
import {calculate, valid, sensitivity} from '../calculator.mjs';
import {cleanProfiles, loadProfiles, saveProfile, persistProfiles} from '../profiles.mjs';

const html = readFileSync('index.html', 'utf8');
const base = {...DEFAULTS};
const calc = calculate;
const near = (a, b) => assert.ok(Math.abs(a - b) < 1e-8, a + ' != ' + b);

test('factory defaults remain compatible', () => assert.deepEqual(base, {
    w:1024, h:1024, b:16, fps:5, d:10, c:3, t:10, l:10, o:15, cameras:1, hours:8
}));
test('baseline calculations', () => {
    const a = calc(base);
    assert.equal(a.frames,50); near(a.raw,83.88608); near(a.mb,104.8576);
    near(a.compressed,34.952533333333335); near(a.wire,40.195413333333335);
    near(a.required,32.15633066666667); near(a.seconds,32.15633066666667);
});
test('no compression or overhead', () => {
    const a=calc({...base,c:1,o:0}); near(a.wire,a.mb); near(a.required,a.raw);
});
test('non-square image and packed 12-bit pixels', () => {
    const a=calc({...base,w:512,h:256,b:12,c:1,o:0}); near(a.raw,7.86432); near(a.mb,9.8304);
});
test('fractional frames round per camera', () => {
    const a=calc({...base,fps:2.5,d:1,cameras:2});
    assert.equal(a.framesPerCamera,3); assert.equal(a.frames,6);
});
test('compression and overhead independent', () => {
    const a=calc({...base,c:2,o:20}); near(a.wire,a.mb*.6);
});
test('link capacity affects transfer time only', () => {
    const a=calc(base), b=calc({...base,l:20}); near(b.seconds,a.seconds/2); near(b.required,a.required);
});
test('deadline affects required link only', () => {
    const a=calc(base), b=calc({...base,t:20}); near(b.required,a.required/2); near(b.seconds,a.seconds);
});
test('multiple cameras share link and scale data volume', () => {
    const a=calc(base), b=calc({...base,cameras:4});
    for (const k of ['frames','raw','mb','compressed','wire','required','seconds','streamMbps','storageGB']) near(b[k],4*a[k]);
});
test('continuous storage excludes link overhead', () => {
    const a=calc(base), b=calc({...base,o:0});
    near(a.storageRawGB,301.989888); near(a.storageGB,100.663296); near(b.storageGB,a.storageGB);
    near(a.streamMbps,32.15633066666667);
});
test('invalid inputs and numerical overflow rejected', () => {
    for (const [k,v] of [['w',1.2],['b',9],['c',0],['o',-1],['l',0],['fps',NaN],['hours',0],['cameras',1.5],['d','10']]) {
        const p={...base,[k]:v}; assert.equal(valid(p),false); assert.throws(()=>calc(p),RangeError);
    }
    assert.throws(()=>calc({...base,fps:Number.MAX_VALUE}),RangeError);
});
test('all camera and compression presets valid', () => {
    for (const {w,h,b} of CAMERA_PRESETS) assert.ok(valid({...base,w,h,b}));
    for (const {c} of COMPRESSION_PRESETS) assert.ok(valid({...base,c}));
});
test('chart includes current value and varies only one input', () => {
    const p={...base,c:7};
    const points=sensitivity(p,'c','required');
    assert.ok(points.some(a=>a.x===7));
    for (const point of points) near(point.y,calc({...p,c:point.x}).required);
    assert.ok(points.every((a,i)=>i===0||a.y<=points[i-1].y));
    assert.throws(()=>sensitivity(p,'unknown','required'),RangeError);
});
test('all chart axis and metric combinations finite', () => {
    for (const axis of ['c','fps','cameras','w','hours']) {
        for (const metric of ['required','streamMbps','seconds','storageGB']) {
            assert.ok(sensitivity(base,axis,metric).every(p=>Number.isFinite(p.y)));
        }
    }
});
test('profile save, replace and persistence', () => {
    const map=new Map(), store={getItem:k=>map.get(k),setItem:(k,v)=>map.set(k,v)};
    let profiles=saveProfile([],'Example',base);
    profiles=saveProfile(profiles,'Example',{...base,c:5});
    assert.equal(profiles.length,1); assert.equal(profiles[0].values.c,5);
    persistProfiles(store,profiles); assert.deepEqual(loadProfiles(store),profiles);
    assert.throws(()=>saveProfile(profiles,'',base),RangeError);
    assert.deepEqual(cleanProfiles([{name:'bad',values:{}}]),[]);
});
test('corrupt or unavailable storage handled', () => {
    assert.deepEqual(loadProfiles({getItem:()=>'{'}),[]);
    assert.deepEqual(loadProfiles({getItem:()=>{throw Error('disabled');}}),[]);
});
test('PWA manifest and all runtime assets', () => {
    const m=JSON.parse(readFileSync('manifest.webmanifest','utf8'));
    assert.equal(m.display,'standalone'); assert.equal(m.scope,'./');
    const sw=readFileSync('sw.js','utf8'); new vm.Script(sw);
    for (const p of ['index.html','manifest.webmanifest','config.mjs','calculator.mjs','profiles.mjs','ui.mjs','buffer.mjs','exchange.mjs','help.mjs','milky-way.jpg',...m.icons.map(i=>i.src)]) {
        assert.ok(existsSync(p),p); assert.ok(sw.includes(p),p);
    }
    assert.match(html,/apple-touch-icon/);
    assert.match(readFileSync('ui.mjs','utf8'),/serviceWorker\.register/);
});
test('Milky Way photo and 85 percent panel transparency preserved', () => {
    const image=readFileSync('milky-way.jpg');
    assert.ok(image.length>100000); assert.equal(image.readUInt16BE(0),0xffd8);
    assert.match(html,/url\("milky-way\.jpg"\)/);
    assert.match(html,/background: rgba\(8, 17, 35, \.15\)/);
    assert.match(html,/P\. Gaines \/ NPS/);
});
