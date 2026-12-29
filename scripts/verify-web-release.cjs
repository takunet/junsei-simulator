'use strict';
// After node src/build.js, certify the offline game and exact committed Web distribution.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),os=require('node:os'),crypto=require('node:crypto'),cp=require('node:child_process');
const root=path.resolve(__dirname,'..');const argv=process.argv.slice(2);let committed=null,out=null,offlineOnly=false;
for(let i=0;i<argv.length;i++){
 const v=argv[i];
 if(v==='--offline-only'){assert(!offlineOnly);offlineOnly=true;}
 else if(v==='--committed-dir'){assert(!committed&&argv[i+1]);committed=path.resolve(argv[++i]);}
 else if(v==='--out'){assert(!out&&argv[i+1]);out=path.resolve(argv[++i]);}
 else throw Error('Unknown option '+v);
}
const digest=(b,algo='sha256')=>crypto.createHash(algo).update(b).digest('hex');
const fromHead=rel=>committed?fs.readFileSync(path.join(committed,rel)):cp.execFileSync('git',['show','HEAD:'+rel],{cwd:root,maxBuffer:20*1024*1024});
const raw=fromHead('web-manifest.json'),manifest=JSON.parse(raw);
assert.equal(manifest.schemaVersion,1);assert.match(manifest.offlineSha256,/^[0-9a-f]{64}$/);assert.match(manifest.offlineGitBlobSha1,/^[0-9a-f]{40}$/);
assert.equal(manifest.roundTripSha256,manifest.offlineSha256);
for(const n of ['index.html','junsei-simulator.html']){
 const bytes=fs.readFileSync(path.join(root,n));
 assert.equal(bytes.length,manifest.bytes,n+' offline length');
 assert.equal(digest(bytes),manifest.offlineSha256,n+' offline sha256');
 const blob=Buffer.concat([Buffer.from('blob '+bytes.length+'\0'),bytes]);
 assert.equal(digest(blob,'sha1'),manifest.offlineGitBlobSha1,n+' offline git blob');
}
if(offlineOnly){assert(!out);console.log('WEB_OFFLINE_EXACT_OK '+manifest.offlineSha256);process.exit(0);}
if(!out)out=fs.mkdtempSync(path.join(os.tmpdir(),'junsei-web-'));
cp.execFileSync(process.execPath,[path.join(root,'src/build_web.js'),'--out',out],{cwd:root,stdio:'inherit'});
const rebuilt=fs.readFileSync(path.join(out,'web-manifest.json'));
assert(raw.equals(rebuilt),'generated release manifest differs from committed manifest; rebuild and stage Web outputs');
const all={...manifest.generated,...manifest.staticFiles};assert.deepEqual(Object.keys(manifest.staticFiles).sort(),['icon-192.png','icon-512.png','manifest.webmanifest','og-card.png','sound-check.html']);
const generatedNames=Object.keys(manifest.generated);
assert(generatedNames.every(n=>/^(?:index\.html|junsei-simulator\.html|service-worker\.js|assets\/jun-web\/(?:[A-Za-z0-9-]+-[0-9a-f]{20}\.js|cardpack-[0-9]{3}-[0-9a-f]{20}\.bin))$/.test(n)),'invalid generated paths');
const spec=require('../src/setouchi_card_pack').validate(manifest.cardPack);
assert.deepEqual(generatedNames.filter(n=>n.endsWith('.bin')).sort(),spec.chunks.map(x=>x.path).sort());
for(const x of spec.chunks){const m=manifest.generated[x.path];assert.equal(m?.bytes,x.bytes);assert.equal(m?.sha256,x.sha256);assert.equal(m?.sri,'sha256-'+Buffer.from(x.sha256,'hex').toString('base64'));}
for(const n of ['index.html','junsei-simulator.html','service-worker.js'])assert(Object.hasOwn(manifest.generated,n),n);
for(const [n,meta] of Object.entries(all)){
 const b=fs.readFileSync(path.join(out,n));const checked=fromHead(n);
 assert.equal(b.length,meta.bytes,n+' length');assert.equal(digest(b),meta.sha256,n+' expected digest');assert(checked.equals(b),n+' differs from committed Web bytes');
}
const expected=generatedNames.filter(n=>n.startsWith('assets/jun-web/')).sort();
const actual=committed?fs.readdirSync(path.join(committed,'assets/jun-web')).map(n=>'assets/jun-web/'+n).sort():cp.execFileSync('git',['ls-tree','-r','--name-only','HEAD','assets/jun-web'],{cwd:root,encoding:'utf8'}).trim().split('\n').filter(Boolean).sort();
assert.deepEqual(actual,expected,'unmanifested or missing committed runtime assets');
assert(fromHead('index.html').equals(fromHead('junsei-simulator.html')),'Web twins differ');
console.log('WEB_RELEASE_EXACT_OK '+manifest.offlineSha256+' '+generatedNames.length+' generated files');
