'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),crypto=require('node:crypto');
const root=__dirname;
const base=name=>path.join(root,name),txt=name=>fs.readFileSync(base(name),'utf8');
const sha=s=>crypto.createHash('sha256').update(s).digest('hex');
const loop=txt('tower-loop.cjs');
if(process.argv[2])assert.deepEqual(Buffer.from(loop),fs.readFileSync(process.argv[2]),'the bundled loop must match the fixed original byte for byte');
const js=[loop,txt('scripted-adapter.js'),txt('canary.js')];
for(const file of js)assert.ok(!/<\/script/i.test(file));
const css=txt('canary.css');assert.ok(!/<\/style/i.test(css));
const html=txt('template.html').replace('/*INJECT_CSS*/',()=>css).replace('/*INJECT_RUNTIME*/',()=>[
  '(() => { const module={exports:{}};\n',loop,
  '\nglobalThis.__JUN_TOWER_CANARY_LOOP=Object.freeze(module.exports); })();\n',
  js[1],'\n',js[2]
].join(''));
fs.writeFileSync(base('index.html'),html,'utf8');
console.log('SHIOGANE_CANARY_BUILD_OK',JSON.stringify({bytes:Buffer.byteLength(html),loopSha256:sha(loop),htmlSha256:sha(html)}));
