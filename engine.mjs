import {readFileSync, readdirSync} from 'node:fs';
import {createCanvas} from '@napi-rs/canvas';
export const read = file => readFileSync(file,'utf8');
export const engine = readdirSync('upstream/src').filter(f=>/^(0\d|11[pq]).*\.js$/.test(f))
    .sort().map(f=>read('upstream/src/'+f)).join('\n;\n').replaceAll('@VERSION@','0.14.0');

// Run the same planner and drawing code on native Skia canvases without a browser.
export const J = Function('makeCanvas',engine.replace('const J = (window.J = window.J || {});','const J = {};')
    .replaceAll("document.createElement('canvas')",'makeCanvas(1,1)')+'\nreturn J;')(createCanvas);
