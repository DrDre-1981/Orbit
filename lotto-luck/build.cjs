// node build.cjs        writes index.html (one self-contained file)
// node build.cjs test   runs the checks
// Standard library only. No packages, network or keys.
'use strict';
const fs=require('node:fs'),path=require('node:path'),{spawnSync}=require('node:child_process');
const full=rel=>path.join(__dirname,rel);
const read=rel=>fs.readFileSync(full(rel),'utf8');
const base64=rel=>fs.readFileSync(full(rel)).toString('base64');
const rows=JSON.parse(read('src/draws.json'));
const engine=read('src/engine.js').replace('__DRAW_DATA__',()=>'[\n  '+rows.map(r=>JSON.stringify(r)).join(',\n  ')+'\n]')
 +'\n'+read('src/ticket-set.js');
const fonts=[
 ['DM Sans','DMSans_400Regular.woff',400,null],
 ['DM Sans','DMSans_700Bold.woff',700,'DM-Sans-OFL.txt'],
 ['Manrope','Manrope_700Bold.woff',700,'Manrope-OFL.txt']
].map(([family,file,weight,license])=>(license?'/* '+read('assets/'+license).trim()+' */\n':'')+
 `@font-face{font-family:'${family}';font-style:normal;font-weight:${weight};src:url(data:font/woff;base64,${base64('assets/'+file)}) format('woff');font-display:swap}\n`).join('');
function build(){
 const css=read('src/style.css').replace('__SKY__',()=>'url("data:image/svg+xml;base64,'+base64('assets/sky.svg')+'")');
 return read('src/shell.html').replace('__FONTS__',()=>fonts).replace('__CSS__',()=>css)
  .replace('__ENGINE__',()=>engine).replace('__UI__',()=>read('src/ui.js'));
}
if(process.argv[2]==='test'){
 const source='"use strict";\nconst assert=require("node:assert/strict");\n'+engine+'\n'+read('test/single.js')+'\n'+read('test/ticket-set.js');
 const r=spawnSync(process.execPath,['--input-type=commonjs','-'],{input:source,encoding:'utf8',stdio:['pipe','inherit','inherit']});
 process.exit(r.status??1);
}
fs.writeFileSync(full('index.html'),build());
console.log('Wrote index.html');
