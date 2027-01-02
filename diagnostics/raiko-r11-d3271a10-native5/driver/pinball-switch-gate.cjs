'use strict';
const A=require('node:assert/strict'),fs=require('node:fs'),p=require('node:path'),crypto=require('node:crypto'),{spawn}=require('node:child_process');
const sha=b=>crypto.createHash('sha256').update(b).digest('hex');
async function run(cfg,a,host,W){
 const started=new Date().toISOString(),before=host.denied.length;
 const names=['scripts/harbor-pinball-switches.cjs','src/harbor_pinball.css','src/harbor_pinball_core.js','src/harbor_pinball_art.js','src/harbor_pinball.js'];
 A.deepEqual(Object.keys(a.pinballSwitch).sort(),names.slice().sort());
 const productDir=p.dirname(p.resolve(cfg.next.scripts)),oldDir=p.dirname(p.resolve(cfg.old.scripts));
 for(const n of names){
  for(const root of [productDir,oldDir]){const b=fs.readFileSync(p.join(root,n));A.equal(sha(b),a.pinballSwitch[n].sha256,n);A.equal(b.length,a.pinballSwitch[n].bytes,n);}
 }
 const official=p.join(productDir,names[0]);
 const result=await new Promise(resolve=>{
  let stdout=[],stderr=[],so=0,se=0,overflow=false,timedOut=false,error=null,done=false;
  const proc=spawn(process.execPath,[p.join(__dirname,'pinball-switch-fenced.cjs'),official,host.origin],{cwd:productDir,shell:false,stdio:['ignore','pipe','pipe']});
  const finish=(code,signal)=>{if(done)return;done=true;clearTimeout(timer);resolve({code,signal,timedOut,overflow,error,stdout:Buffer.concat(stdout),stderr:Buffer.concat(stderr)})};
  function append(dest,data,isErr){if(isErr)se+=data.length;else so+=data.length;if(so+se>1024*1024){overflow=true;proc.kill('SIGKILL');return;}dest.push(data)}
  proc.stdout.on('data',d=>append(stdout,d,false));proc.stderr.on('data',d=>append(stderr,d,true));proc.once('error',e=>{error=String(e);finish(null,null)});proc.once('close',finish);
  const timer=setTimeout(()=>{timedOut=true;proc.kill('SIGKILL')},90000);
 });
 const out=W.save('related-harbor-pinball-switch-stdout.txt',result.stdout),err=W.save('related-harbor-pinball-switch-stderr.txt',result.stderr);
 const text=result.stdout.toString('utf8');
 const flags=['fastTap','pauseStops','canceled','launched','fits','exit'].map(k=>[k,new RegExp('\\b'+k+':\\s*true\\b').test(text)]);
 const observed=Object.fromEntries(flags);
 const ok=result.code===0&&!result.timedOut&&!result.overflow&&!result.error&&host.denied.length===before&&text.includes('PINBALL_SWITCHES_OK')&&flags.every(([,v])=>v);
 return {status:ok?'PINBALL_SWITCHES_PASS':'PINBALL_SWITCHES_NG',scope:'original unchanged official browser switch fixture; not main-game natural play',started,ended:new Date().toISOString(),exitCode:result.code,signal:result.signal,timedOut:result.timedOut,overflow:result.overflow,error:result.error,observed,deniedBefore:before,deniedAfter:host.denied.length,stdout:out,stderr:err,exactOriginalSHA:a.pinballSwitch[names[0]].sha256};
}
module.exports={run};
