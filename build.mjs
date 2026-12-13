import { mkdirSync, writeFileSync, existsSync, readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { gzipSync } from 'node:zlib';
import { zipSync } from 'fflate';
import assert from 'node:assert/strict';
import { engine, J, read } from './engine.mjs';

const revision = '46a33b7efda08eab72c14e458394f6350959a798';
assert.equal(execFileSync('git',['-C','upstream','rev-parse','HEAD'],{encoding:'utf8'}).trim(),revision);
const styles = JSON.parse(read('styles.json'));
assert.deepEqual(Object.keys(styles).sort(), Object.keys(J.STYLES).sort());
import {transformSync} from 'esbuild';
const payload = gzipSync(transformSync([engine,read('player.js'),read('host.js')].join('\n;\n'),{minify:true,target:'es2022'}).code,{level:9}).toString('base64');
const files = {};
function save(path, data) {
    if (!existsSync(path) || !readFileSync(path).equals(data)) writeFileSync(path,data);
}
mkdirSync('dist/widgets',{recursive:true});
for (const [style,[zh,en]] of Object.entries(styles)) {
    const html = `<!doctype html><meta charset="utf-8"><style>body{margin:0;overflow:hidden}canvas{display:block;width:100vw;height:100vh}</style>
<body data-style="${style}"><canvas></canvas><script>
/* ${read('LICENSE')} */
(async()=>{
    const bytes = Uint8Array.from(atob('${payload}'), c=>c.charCodeAt(0));
    const stream = new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'));
    const script = document.createElement('script');
    script.textContent = await new Response(stream).text();
    document.head.append(script);
})();
</script></body>`;
    const width = 1920, height = 1080;
    const dimension = {type:'number',min:64,max:2048,step:1,unit:'px'};
    const widget = {
        version:1, width, height, captureFps:30, capabilities:['lyrics'],
        name:{zh:'JIZURA · '+zh, en:'JIZURA · '+en, ja:'JIZURA · '+J.STYLES[style].name},
        parameters:[
            {...dimension,key:'canvasWidth',viewport:'width',default:width,label:{zh:'画布宽度',en:'Width',ja:'画布幅'}},
            {...dimension,key:'canvasHeight',viewport:'height',default:height,label:{zh:'画布高度',en:'Height',ja:'画布高'}},
            {key:'translation',type:'boolean',default:true,label:{zh:'显示翻译',en:'Translation',ja:'訳文表示'}},
            {key:'centerFree',type:'boolean',default:false,label:{zh:'中央留空',en:'Clear Center',ja:'中央を空ける'}},
            {key:'seed',type:'number',min:0,max:9999,step:1,default:0,label:{zh:'随机种子',en:'Seed',ja:'乱数種'}},
        ], html,
    };
    const name = 'JIZURA-'+zh+'.widget.edo';
    const bytes = Buffer.from(JSON.stringify(widget)+'\n');
    assert(bytes.length<=1048576,String(bytes.length));
    save('dist/widgets/'+name,bytes);
    files[name] = bytes;
}
save('dist/edo-jizura-v0.14.0.zip',zipSync(files,{level:1,mtime:new Date(2026,0,1)}));
console.log(Object.keys(files).length,'widgets, max bytes', Math.max(...Object.values(files).map(b=>b.length)));
