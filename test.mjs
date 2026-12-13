import { createCanvas } from '@napi-rs/canvas';
import { gunzipSync } from 'node:zlib';
import { unzipSync } from 'fflate';
import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';

const {version} = JSON.parse(readFileSync('package.json'));
const archive = unzipSync(readFileSync('dist/edo-jizura-v'+version+'.zip'));
const styles = JSON.parse(readFileSync('styles.json'));
const file = 'JIZURA-v'+version+'.widget.edo';
assert.deepEqual(Object.keys(archive),[file]);
const data = readFileSync('dist/widgets/'+file);
assert(data.equals(archive[file]) && data.length <= 1048576);
const w = JSON.parse(data);
assert.deepEqual([w.width,w.height,w.captureFps,w.capabilities],[1920,1080,30,['lyrics']]);
assert.equal(w.componentId,'edo.jizura');
assert.equal(w.componentVersion,version);
assert(Buffer.byteLength(JSON.stringify(w,null,2))<=1048576);
const payload = w.html.match(/atob\('([^']+)'/)[1];
const source = gunzipSync(Buffer.from(payload,'base64')).toString();
new Function(source);
const core = source.slice(0,source.indexOf('const player=createPlayer('))
    .replace('window.J=window.J||{}','{}')
    .replaceAll('document.createElement("canvas")','makeCanvas(1,1)');
const {J,createPlayer} = Function('makeCanvas',core+';return {J,createPlayer}')(createCanvas);
const plan = J.plan;
let calls = 0, active;
J.plan = project => {
    calls++;
    active = project.style;
    const result = plan(project);
    assert.equal(result.lines[0].text,project.lyrics);
    assert.equal(result.styleKey,project.style);
    return result;
};
const base = {enabled:true,connected:true,paused:true,line:'星空 / 光と影!',lineStartMs:1000,
    nextLineStartMs:4200,positionMs:2500,nextWordLine:{text:'Next',startMs:4200,endMs:6400}};
const canvas = createCanvas(320,180);
const player = createPlayer(J,canvas);
const seen = new Set();
let predicted;
for (let lineNumber=1; lineNumber<=27; lineNumber++) {
    const state = {...base,lineNumber};
    player.configure({});
    const pixels = () => canvas.getContext('2d').getImageData(0,0,canvas.width,canvas.height).data;
    player.update(state,0);
    player.render(0,320,180);
    const key = active;
    if (predicted) assert.equal(key,predicted);
    seen.add(key);
    const frame = pixels();
    const alpha = frame.filter((_,i)=>i%4===3);
    assert(alpha.includes(0) && alpha.some(a=>a>0 && a<255),key);
    player.render(1000,320,180);
    assert(pixels().every((v,i)=>v===frame[i]),key+' pause');
    const count = calls;
    player.update({...state,lineTranslation:'星光'},200);
    player.render(500,320,180);
    assert(!pixels().every((v,i)=>v===frame[i]));
    player.configure({translation:false});
    player.render(700,320,180);
    assert.equal(count,calls);
    player.update({...state,paused:false,positionMs:4170},800);
    player.render(850,320,180);
    assert.equal(count+1,calls);
    predicted = active;
    assert.notEqual(active,key);
    player.update({...state, positionMs:1600},860);
    player.render(865,320,180);
    assert.equal(count+2,calls);
    assert.equal(active,key);
    player.update({...state,title:'Other track'},866);
    player.render(868,320,180);
    assert.equal(count+3,calls);
    player.configure({centerFree:true,seed:12});
    player.render(870,180,320);
    player.update({connected:false},900);
    player.render(900,180,320);
    assert(!pixels().some(Boolean));
}
assert.deepEqual(seen,new Set(Object.keys(styles)));
function sample(lineNumber,settings) {
    player.configure(settings);
    player.update({...base,lineNumber},0);
    player.render(0,320,180);
    return active;
}
assert.equal(sample(1,{interval:4}),sample(4,{interval:4}));
assert.notEqual(active,sample(5,{interval:4}));
assert.equal(sample(6,{theme:'fixed',themeIndex:27}),'gold');
assert.equal(sample(7,{theme:'fixed',themeIndex:27}),'gold');
assert(['sakura','ocean','sunset','forest','vapor','candy'].includes(sample(1,{theme:'soft'})));
const switches = w.parameters.filter(p=>p.key.startsWith('use_'));
assert.equal(switches.length,27);
const off = Object.fromEntries(switches.map(p=>[p.key,false]));
const blank = () => !canvas.getContext('2d').getImageData(0,0,320,180).data.some(Boolean);
for (const id of Object.keys(styles)) {
    assert.equal(sample(1,{...off,['use_'+id]:true}),id);
    sample(1,off);
    assert(blank());
}
sample(1,{theme:'fixed',themeIndex:1,use_noir:false});
assert(blank());
for (let i=1;i<=27;i++) assert.notEqual(sample(i,{use_noir:false}),'noir');
assert(!blank());
console.log('Passed',Object.keys(styles).length,'styles');
