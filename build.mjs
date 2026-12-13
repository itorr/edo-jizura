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

function save(path, data) {
    if (!existsSync(path) || !readFileSync(path).equals(data)) writeFileSync(path,data);
}
mkdirSync('dist/widgets',{recursive:true});
const html = `<!doctype html><meta charset="utf-8"><style>body{margin:0;overflow:hidden}canvas{display:block;width:100vw;height:100vh}</style>
<body><canvas></canvas><script>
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
const {version} = JSON.parse(read('package.json'));
const percent = {type:'number',min:0,max:100,step:1,unit:'%'};
const ja = '暗夜 紅信号 警戒 紅紫 紙と墨 暗色HUD 薄荷端末 標本 交通 青写真 紅色 色分解 廃墟 深夜録画 呪いの手紙 桜 深海 夕焼け 森の手帖 蒸気波 新聞 80年代 クラフト紙 飴 蛍光 墨と朱 金夜'.split(' ');
assert.equal(ja.length,Object.keys(styles).length);
assert.deepEqual(Object.keys(styles),Object.keys(J.STYLES));
const widget = {
    componentId:'edo.jizura', componentVersion:version,
    version:1, width, height, captureFps:30, capabilities:['lyrics'],
    name:{zh:'JIZURA', en:'JIZURA', ja:'JIZURA'},
    parameters:[
        {...dimension,key:'canvasWidth',viewport:'width',default:width,label:{zh:'画布宽度',en:'Width',ja:'画布幅'}},
        {...dimension,key:'canvasHeight',viewport:'height',default:height,label:{zh:'画布高度',en:'Height',ja:'画布高'}},
        {key:'translation',type:'boolean',default:true,label:{zh:'显示翻译',en:'Translation',ja:'訳文表示'}},
        {key:'centerFree',type:'boolean',default:false,label:{zh:'中央留空',en:'Clear Center',ja:'中央を空ける'}},
        {key:'theme',type:'select',default:'all',label:{zh:'主题范围',en:'Themes',ja:'配色'},options:[
            {value:'all',label:{zh:'全部',en:'All',ja:'すべて'}},
            {value:'soft',label:{zh:'柔和',en:'Soft',ja:'柔らかい'}},
            {value:'neon',label:{zh:'霓虹',en:'Neon',ja:'ネオン'}},
            {value:'ink',label:{zh:'纸墨',en:'Ink',ja:'紙と墨'}},
            {value:'dark',label:{zh:'暗调',en:'Dark',ja:'暗色'}},
            {value:'fixed',label:{zh:'固定主题',en:'Fixed',ja:'固定'}},
        ]},
        {key:'themeIndex',type:'number',min:1,max:27,step:1,default:1,label:{zh:'固定主题编号',en:'Theme No.',ja:'配色番号'}},
        {key:'interval',type:'number',min:1,max:32,step:1,default:1,label:{zh:'每几行切换',en:'Lines per Theme',ja:'切替行数'}},
        {...percent,key:'motion',default:70,label:{zh:'动效强度',en:'Motion',ja:'動き'}},
        {...percent,key:'glitch',default:55,label:{zh:'故障效果',en:'Glitch',ja:'乱れ'}},
        {...percent,key:'chroma',default:70,label:{zh:'色差强度',en:'Chroma',ja:'色ずれ'}},
        {...percent,key:'decor',default:50,label:{zh:'装饰密度',en:'Decor',ja:'装飾量'}},
        {...percent,key:'density',default:55,label:{zh:'分镜密度',en:'Cut Density',ja:'分割頻度'}},
        {key:'fps',type:'number',min:6,max:30,step:1,default:12,label:{zh:'动画帧率',en:'Motion FPS',ja:'毎秒コマ数'}},
        {key:'translationSize',type:'number',min:50,max:200,step:5,default:100,unit:'%',label:{zh:'译文字号',en:'Text Size',ja:'訳文サイズ'}},
        {...percent,key:'translationY',min:10,max:99,default:95,label:{zh:'译文纵向位置',en:'Text Y',ja:'訳文位置'}},
        {key:'translationColor',type:'color',default:'#ffffff',label:{zh:'译文颜色',en:'Text Color',ja:'訳文色'}},
        {key:'seed',type:'number',min:0,max:9999,step:1,default:0,label:{zh:'随机种子',en:'Seed',ja:'乱数種'}},
        ...Object.entries(styles).map(([id,[zh,en]],i)=>({
            key:'use_'+id, type:'boolean', default:true,
            group:{zh:'主题开关',en:'Themes',ja:'配色選択'},
            label:{zh:(i+1)+' '+zh,en:(i+1)+' '+en,ja:(i+1)+' '+ja[i]},
        })),
    ], html,
};
const name = 'JIZURA-v'+version+'.widget.edo';
const bytes = Buffer.from(JSON.stringify(widget)+'\n');
const installed = Buffer.byteLength(JSON.stringify({...widget,values:Object.fromEntries(
    widget.parameters.map(p=>[p.key,p.type==='boolean'?false:p.default]))},null,2));
assert(installed<=1048576,String(installed));
save('dist/widgets/'+name,bytes);
const files = {[name]:bytes};
save('dist/edo-jizura-v'+version+'.zip',zipSync(files,{level:1,mtime:new Date(2026,0,1)}));
console.log(name, bytes.length, 'bytes');
