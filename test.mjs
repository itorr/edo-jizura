import { createCanvas } from '@napi-rs/canvas';
import { gunzipSync } from 'node:zlib';
import { unzipSync } from 'fflate';
import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';

const archive = unzipSync(readFileSync('dist/edo-jizura-v0.14.0.zip'));
const styles = JSON.parse(readFileSync('styles.json'));
let payload;
for (const [key,[zh]] of Object.entries(styles)) {
    const file = 'JIZURA-'+zh+'.widget.edo';
    const data = readFileSync('dist/widgets/'+file);
    assert(data.equals(archive[file]) && data.length <= 1048576);
    const w = JSON.parse(data);
    assert.deepEqual([w.width,w.height,w.captureFps,w.capabilities],[1920,1080,30,['lyrics']]);
    assert(w.html.includes('data-style="'+key+'"'));
    const blob = w.html.match(/atob\('([^']+)'/)[1];
    payload ??= blob;
    assert(blob === payload);
}
const source = gunzipSync(Buffer.from(payload,'base64')).toString();
new Function(source);
const core = source.slice(0,source.indexOf('const player=createPlayer('))
    .replace('window.J=window.J||{}','{}')
    .replaceAll('document.createElement("canvas")','makeCanvas(1,1)');
const {J,createPlayer} = Function('makeCanvas',core+';return {J,createPlayer}')(createCanvas);
const plan = J.plan;
let calls = 0;
J.plan = project => {
    calls++;
    const result = plan(project);
    assert.equal(result.lines[0].text,project.lyrics);
    assert.equal(result.styleKey,project.style);
    return result;
};
const state = {enabled:true,connected:true,paused:true,line:'星空 / 光と影!',lineStartMs:1000,
    nextLineStartMs:4200,positionMs:2500,nextWordLine:{text:'Next',startMs:4200,endMs:6400}};
for (const key of Object.keys(styles)) {
    const canvas = createCanvas(320,180);
    const player = createPlayer(J,key,canvas);
    const pixels = () => canvas.getContext('2d').getImageData(0,0,canvas.width,canvas.height).data;
    player.update(state,0);
    player.render(0,320,180);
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
    player.update({...state, positionMs:1600},860);
    player.render(865,320,180);
    assert.equal(count+2,calls);
    player.update({...state,title:'Other track'},866);
    player.render(868,320,180);
    assert.equal(count+3,calls);
    player.configure({centerFree:true,seed:12});
    player.render(870,180,320);
    player.update({connected:false},900);
    player.render(900,180,320);
    assert(!pixels().some(Boolean));
}
console.log('Passed',Object.keys(styles).length,'styles');
