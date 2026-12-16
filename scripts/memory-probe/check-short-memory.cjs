'use strict';
const assert=require('node:assert/strict'),vm=require('node:vm'),{execFileSync}=require('node:child_process');
const path=require('node:path');
const {configuration,processSample,resourcesOf}=require('./short-facility-memory.cjs');
const {installVboProbe}=require('./playwright-vbo-probe.cjs');
async function main(){
  const html=process.argv[2];
  const config=configuration(['--html',html,'--verify-inputs']);
  assert.deepEqual(config.plan.dprs,[1,2]);assert.equal(config.plan.rounds,3);
  assert.deepEqual(config.plan.closeMs,[0,2000,15000]);
  assert.equal(config.plan.scenario,'fish-town-market-town');
  const other=configuration(['--html',html,'--verify-inputs','--dpr','2','--audio','--stock']);
  assert.deepEqual(other.plan.dprs,[2]);assert.equal(other.plan.rounds,1);
  assert.equal(other.plan.scenario,'cabinet-audio-only');assert.equal(other.plan.diagnosticProbe,false);
  assert.throws(()=>configuration(['--html',html,'--verify-inputs','--rounds','7']));
  assert.throws(()=>configuration(['--html',__filename,'--verify-inputs']),/must be the exact/);
  // The ID selectors come from the exact packaged HTML, not a simulated page.
  for(const marker of ['modeFreeLink','wakeUpStartBtn','quayFishing','fishCast','onomichi-fishing-scene',
    'junMarketBuy','junMarketCanvas','locPachinko','sitMachineBtn','pachiFloorBtn','M09'])
    assert.ok(config.bytes.includes(Buffer.from(marker)),marker+' not in pinned HTML');
  const message=JSON.parse(execFileSync(process.execPath,[path.join(__dirname,'short-facility-memory.cjs'),
    '--html',html,'--verify-inputs'],{encoding:'utf8'}));
  assert.equal(message.browser,'not started');
  const noCdp=await processSample(null,'blocked CDP session');
  assert.equal(noCdp.status,'unavailable');
  const noOs=await processSample({send:async()=>({processInfo:[{type:'renderer',id:2147483647,cpuTime:0}]})});
  assert.equal(noOs.classes.renderer.status,'unavailable');assert.equal(noOs.classes.gpu.status,'unavailable');
  const raw=resourcesOf({app:{domCanvas:[{width:10,height:2,visible:true,inSubview:false}],knownCanvas:[
    {connected:false,nominalOneColorBytes:12}
  ]}},false);
  assert.equal(raw.canvas.nominalOneRgba8BackingBytes.total,80);
  assert.equal(raw.canvas.nominalTrackedDetachedBytes,12);assert.equal(raw.pcm.status,'unavailable');

  class Gl {
    constructor(){this.canvas={id:'stub',isConnected:true,getClientRects:()=>[1]};}
    bindBuffer(){return 'native-bind';}
    bufferData(){return 'native-data';}
    bufferSubData(){return 'native-sub';}
    deleteBuffer(){return 'native-delete';}
    isContextLost(){return this.lost===true;}
  }
  Gl.prototype.STATIC_DRAW=35044;Gl.prototype.DYNAMIC_DRAW=35048;Gl.prototype.STREAM_DRAW=35040;
  const s={WebGLRenderingContext:Gl};s.window=s;
  vm.runInNewContext('('+installVboProbe.toString()+')()',s);
  const g=new Gl(), first={},second={};
  const xs=()=>s.__JUN_VBO_OBSERVE.snapshot();
  assert.equal(xs().status,'no-context-sampled');
  assert.equal(g.bindBuffer(34962,first),'native-bind');
  assert.equal(g.bufferData(34962,new Float32Array(16),g.STATIC_DRAW),'native-data');
  g.bindBuffer(34963,second);
  g.bufferData(34963,128,g.DYNAMIC_DRAW);
  assert.equal(g.bufferSubData(34963,0,new Uint16Array(32),4,8),'native-sub');
  let row=xs().rows[0];
  assert.equal(row.currentRequestedBytes,192);assert.equal(row.cumulativeSubmitBytes,208);
  assert.equal(row.byUsage.static,64);assert.equal(row.byUsage.dynamic,128);
  assert.equal(g.deleteBuffer(first),'native-delete');
  assert.equal(xs().rows[0].currentRequestedBytes,128);
  g.lost=true;assert.equal(xs().rows[0].currentRequestedBytes,null);
  g.lost=false;assert.equal(xs().rows[0].explicitDeletes,1);
  const unsupported={WeakRef:undefined};unsupported.window=unsupported;
  vm.runInNewContext('('+installVboProbe.toString()+')()',unsupported);
  assert.equal(unsupported.__JUN_VBO_OBSERVE.snapshot().status,'unavailable');
  console.log('SHORT_MEMORY_STATIC_OK: exact ffc23bb input, options, no-RSS reasons, canvas/PCM separation, logical VBO add/update/delete/lost; browser not started');
}
main().catch(err=>{console.error(err);process.exitCode=1;});
