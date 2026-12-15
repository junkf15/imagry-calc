import {test} from 'node:test';
import assert from 'node:assert/strict';
import {DEFAULTS, BUFFER_DEFAULTS} from '../config.mjs';
import {bufferModel} from '../buffer.mjs';
import {exportConfig, importConfig, mergeProfiles, resultsCSV, resultsText} from '../exchange.mjs';
const p={...DEFAULTS};
const settings={...BUFFER_DEFAULTS};
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-8, a+' != '+b);

test('outage then faster service clears backlog',()=>{
    const a=bufferModel({...p,l:100},{outage:60,capacity:1});
    near(a.peak,a.arrival*60); near(a.end,0); near(a.drain,0);
    assert.equal(a.overflow,false);
});
test('slow link builds backlog and requires post-recording drain',()=>{
    const a=bufferModel(p,settings);
    near(a.end,a.arrival*a.duration-a.service*(a.duration-settings.outage));
    near(a.peak,a.end); near(a.drain,a.end/a.service);
    assert.equal(a.overflow,false);
    assert.equal(bufferModel(p,{...settings,capacity:1}).overflow,true);
});
test('outage spans recording and includes post-recording wait',()=>{
    const a=bufferModel({...p,hours:1},{outage:4000,capacity:1000});
    near(a.peak,a.arrival*3600); near(a.end,a.peak); near(a.drain,400+a.end/a.service);
});
test('fast link without outage has zero buffer',()=>{
    const a=bufferModel({...p,l:100},{outage:0,capacity:1});
    near(a.peak,0); near(a.end,0); near(a.drain,0);
});
test('buffer rejects invalid and extreme values',()=>{
    for(const a of [{outage:-1,capacity:1},{outage:0,capacity:0},{outage:NaN,capacity:1}]) assert.throws(()=>bufferModel(p,a),RangeError);
    assert.throws(()=>bufferModel({...p,l:.01},{outage:Number.MAX_VALUE,capacity:1}),RangeError);
});
test('configuration JSON roundtrip and merge',()=>{
    const profiles=[{name:'A',values:{...p,c:5}}];
    const result=importConfig(exportConfig(p,profiles,settings));
    assert.deepEqual(result,{values:p,profiles,buffer:settings});
    const merged=mergeProfiles([{name:'A',values:p},{name:'B',values:p}],result.profiles);
    assert.equal(merged.length,2); assert.equal(merged.find(x=>x.name==='A').values.c,5);
});
test('configuration validation is strict',()=>{
    const data=JSON.parse(exportConfig(p,[],settings));
    for(const invalid of [{...data,schema:2},{...data,values:{}},{...data,buffer:{}},{...data,profiles:[{name:'x',values:{}}]},{...data,profiles:[{name:'x',values:p},{name:'x',values:p}]}]) {
        assert.throws(()=>importConfig(JSON.stringify(invalid)));
    }
    assert.throws(()=>importConfig('bad')); assert.throws(()=>importConfig('x'.repeat(1000001)));
});
test('export result formats contain units and buffer results',()=>{
    assert.match(resultsCSV(p,settings),/Required link,32\.156/);
    assert.match(resultsCSV(p,settings),/Peak buffer/);
    assert.match(resultsText(p,settings),/Continuous link rate: 32\.156/);
    assert.match(resultsText(p,settings),/Buffer overflow: No/);
});
