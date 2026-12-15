import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {DEFAULTS, BUFFER_DEFAULTS} from '../config.mjs';
import {INPUT_HELP, OUTPUT_HELP} from '../help.mjs';

// Minimal DOM test double exercises actual UI module without browser dependencies.
// Real Safari layout and offline installation still require device testing.
class Element {
    constructor() {
        this.value=''; this.children=[]; this.events={}; this.style={};
        this.textContent=''; this.className=''; this.disabled=false;
        this.classList={add:name=>{this.className+=' '+name;}};
    }
    append(...children) {this.children.push(...children);}
    replaceChildren(...children) {this.children=children;this.textContent='';}
    addEventListener(event,fn) {this.events[event]=fn;}
    setAttribute(key,value) { (this.attributes ??= {})[key]=value; }
    focus() { this.events.focus?.(); }
    checkValidity() {return true;}
    fire(event) {return this.events[event]({target:this,preventDefault(){}});}
    click() {}
    remove() {}
}
const html=readFileSync('index.html','utf8');
const nodes=Object.fromEntries([...html.matchAll(/\sid="([^"]+)"/g)].map(m=>[m[1],new Element()]));
nodes.chartAxis.value='c'; nodes.chartMetric.value='required';
const map=new Map();
const documentEvents={};
Object.defineProperty(globalThis,'document',{configurable:true,value:{
    getElementById:id=>nodes[id],createElement:()=>new Element(),body:new Element(),addEventListener:(k,v)=>{documentEvents[k]=v;}
}});
Object.defineProperty(globalThis,'window',{configurable:true,value:{
    localStorage:{getItem:k=>map.get(k),setItem:(k,v)=>map.set(k,v)},setTimeout:fn=>fn()
}});
Object.defineProperty(globalThis,'navigator',{configurable:true,value:{clipboard:{writeText:async text=>{map.set('clipboard',text);}}}});
await import('../ui.mjs');

test('UI initializes from config and renders',()=>{
    for (const [k,v] of Object.entries(DEFAULTS)) assert.equal(Number(nodes[k].value),v);
    assert.equal(nodes.results.children.length,9);
    assert.equal(nodes.storageResults.children.length,3);
    assert.ok(nodes.chart.children.length>=8);
    assert.match(nodes.status.textContent,/exceeds/);
});
test('camera preset and compression preset change real inputs',()=>{
    nodes.cameraPreset.value='2'; nodes.cameraPreset.fire('change');
    assert.equal(nodes.w.value,'1920'); assert.equal(nodes.h.value,'1080'); assert.equal(nodes.b.value,'8');
    nodes.compressionPreset.value='0'; nodes.compressionPreset.fire('change');
    assert.equal(nodes.c.value,'1');
    nodes.f.fire('reset'); assert.equal(nodes.c.value,'3'); assert.equal(nodes.w.value,'1024');
});
test('save, load, delete and reset configuration',()=>{
    nodes.c.value='5'; nodes.cameras.value='2'; nodes.profileName.value='Test';
    nodes.saveProfile.fire('click'); assert.match(nodes.profileMessage.textContent,/Saved/);
    nodes.f.fire('reset'); assert.equal(nodes.c.value,'3');
    nodes.savedProfile.value='Test'; nodes.loadProfile.fire('click');
    assert.equal(nodes.c.value,'5'); assert.equal(nodes.cameras.value,'2');
    nodes.deleteProfile.fire('click'); assert.match(nodes.profileMessage.textContent,/deleted/);
    nodes.f.fire('reset'); assert.equal(nodes.cameras.value,'1');
});
test('blank overhead and invalid link are rejected; chart updates',()=>{
    nodes.o.value=''; nodes.f.fire('input'); assert.match(nodes.results.textContent,/valid/);
    nodes.f.fire('reset'); nodes.l.value='0'; nodes.f.fire('input'); assert.match(nodes.results.textContent,/valid/);
    nodes.f.fire('reset'); nodes.chartAxis.value='hours'; nodes.chartMetric.value='storageGB';
    nodes.chartMetric.fire('change'); assert.match(nodes.chartTitle.textContent,/storage/);
    assert.ok(nodes.chart.children.length>=7);
});

test('navigation, buffer and comparison use live configuration',()=>{
    nodes.navStorage.fire('click'); assert.equal(nodes.storagePanel.hidden,false);
    nodes.capacity.value='1'; nodes.capacity.fire('input'); assert.match(nodes.bufferStatus.textContent,/exceeded/);
    nodes.f.fire('reset'); assert.match(nodes.bufferStatus.textContent,/sufficient/);
    nodes.profileName.value='Compare'; nodes.saveProfile.fire('click');
    nodes.compareProfile.value='Compare'; nodes.compareProfile.fire('change');
    assert.equal(nodes.compareResults.children.length,8);
    nodes.navCompare.fire('click'); assert.equal(nodes.comparePanel.hidden,false);
});
test('export, share and import UI handlers',async()=>{
    nodes.f.fire('reset');
    nodes.exportResults.fire('click'); assert.match(nodes.resultsMessage.textContent,/prepared/);
    await nodes.shareResults.fire('click'); assert.match(nodes.resultsMessage.textContent,/copied/);
    assert.match(map.get('clipboard'),/Peak buffer/);
    nodes.exportConfig.fire('click'); assert.match(nodes.exchangeStatus.textContent,/prepared/);
    const config={schema:1,values:{...DEFAULTS,c:7},profiles:[],buffer:{outage:0,capacity:64}};
    nodes.importConfig.files=[{size:100,text:async()=>JSON.stringify(config)}];
    await nodes.importConfig.fire('change'); assert.match(nodes.exchangeStatus.textContent,/imported/);
    assert.equal(nodes.c.value,'7');
    nodes.importConfig.files=[{size:10,text:async()=>'{'}];
    await nodes.importConfig.fire('change'); assert.match(nodes.exchangeStatus.textContent,/failed/);
    nodes.f.fire('reset');
});

test('every input has contextual examples and every calculation has an equation',()=>{
    for (const id of [...Object.keys(DEFAULTS), ...Object.keys(BUFFER_DEFAULTS), 'cameraPreset','compressionPreset','profileName','savedProfile','importConfig','chartAxis','chartMetric','compareProfile']) {
        assert.ok(INPUT_HELP[id].description);
        assert.ok(INPUT_HELP[id].examples);
        assert.equal(nodes['help-'+id].attributes['data-help-key'],id);
    }
    for (const item of Object.values(OUTPUT_HELP)) {
        assert.ok(item.equation);
        assert.ok(item.symbols);
    }
});
test('help mouse hover, tap, keyboard and close behavior',()=>{
    const width=nodes['help-w'];
    width.events.pointerenter({pointerType:'mouse'});
    assert.equal(nodes.helpPanel.hidden,false);
    assert.match(nodes.helpTitle.textContent,/width/i);
    assert.ok(nodes.helpBody.children.some(p=>p.textContent.includes('Common examples')));
    documentEvents.keydown({key:'Escape'});
    assert.equal(nodes.helpPanel.hidden,true);
    assert.equal(width.attributes['aria-expanded'],'false');
    width.events.pointerenter({pointerType:'touch'});
    assert.equal(nodes.helpPanel.hidden,true);
    width.fire('click');
    assert.equal(nodes.helpPanel.hidden,false);
    nodes.closeHelp.fire('click');
    assert.equal(nodes.helpPanel.hidden,true);
    width.focus();
    assert.equal(nodes.helpPanel.hidden,false);
    documentEvents.click({target:{}});
    assert.equal(nodes.helpPanel.hidden,true);
    nodes['help-status'].fire('click');
    assert.ok(nodes.helpBody.children.some(p=>p.textContent.includes('Required Mbps')));
    nodes.navStorage.fire('click');
    assert.equal(nodes.helpPanel.hidden,true);
    nodes.navCalculate.fire('click');
});
