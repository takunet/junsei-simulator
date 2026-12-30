'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),crypto=require('node:crypto');
const CLOCK_VERSION='1.62.1',CLOCK_SOURCE_SHA='0e8d166c8cacb661eb4cfbca70a35c406062a9cbfd8069122c130a8dd47b1cc5',CLOCK_START=1767333660000,NAV_LIMIT=1200000;
const sha=b=>crypto.createHash('sha256').update(b).digest('hex');
function loadOfficial(){
 const version=require('playwright-core/package.json').version;assert.equal(version,CLOCK_VERSION,'exact official Playwright patch');const file=path.join(path.dirname(require.resolve('playwright-core/package.json')),'lib/coreBundle.js'),buffer=fs.readFileSync(file),bundle=buffer.toString('utf8');
 const anchor=bundle.indexOf('// packages/injected/src/clock.ts'),start=bundle.lastIndexOf("source = '",anchor),end=bundle.indexOf("';\n",start);assert(start>=0&&anchor>start&&end>anchor,'packaged official clock source');
 // Evaluate only the packaged escaped source STRING literal. Its exact contents then must match the independently read SHA.
 const source=vm.runInNewContext(bundle.slice(start+'source = '.length,end+1),{}, {timeout:1000});assert.equal(typeof source,'string');assert.equal(sha(source),CLOCK_SOURCE_SHA,'official injected clock byte SHA');assert(!/<\/script|<!--/i.test(source),'safe diagnostic script embedding');
 assert(source.includes('function install(globalObject, config = {})')&&source.includes('function inject(globalObject, browserName)')&&source.includes('controller.resume();'));
 return {source,sourceSHA:CLOCK_SOURCE_SHA,version,bundleSHA:sha(buffer)};
}
function bootstrap(official,elapsed,navOrdinal){
 assert(official.version===CLOCK_VERSION&&sha(official.source)===CLOCK_SOURCE_SHA);assert(Number.isSafeInteger(elapsed)&&elapsed>=0&&elapsed<=NAV_LIMIT&&Number.isSafeInteger(navOrdinal)&&navOrdinal>=0&&navOrdinal<=10);
 // Atomic script before the non-product fixture's first executable app statement.
 // Use the exact official *install* implementation, never inject()/resume().
 // Only the official controller's ordinary paused runFor advances timers/RAF.
 const s=`(()=>{'use strict';const module={exports:{}};\n${official.source}\nconst _start=${CLOCK_START},_elapsed=${elapsed},_ordinal=${navOrdinal};\nconst _randomBefore=Math.random;\nconst _nativePerf=performance.now.bind(performance);\nconst _install=module.exports.install();\nconst _parts=_install(globalThis,{browserName:'chromium'}),_controller=_parts.clock;\n_controller.install(_start);\n// Both entries are synchronously queued and consumed before fixture execution.\n_controller.log('pauseAt',0,_start);\nif(_elapsed)_controller.log('runFor',0,_elapsed);\nconst _tick=_controller.performanceNow();\nconst _initial=Object.freeze({ordinal:_ordinal,elapsed:_elapsed,date:Date.now(),performance:performance.now(),origin:performance.timeOrigin,controllerTick:_tick,randomPreserved:Math.random===_randomBefore,sourceSHA:'${CLOCK_SOURCE_SHA}',version:'${CLOCK_VERSION}',driver:'official-controller-install-no-resume'});\nif(_initial.date!==_start+_elapsed||_initial.performance!==_elapsed||_initial.origin!==_start||_tick!==_elapsed||!_initial.randomPreserved)throw new Error('atomic official clock initial mismatch '+JSON.stringify(_initial));\nObject.defineProperty(globalThis,'__AB_ATOMIC_FIXTURE_CLOCK__',{value:Object.freeze({initial:_initial,nativeNow:_nativePerf,snapshot:()=>({date:Date.now(),performance:performance.now(),origin:performance.timeOrigin}),advance:async n=>{if(!Number.isSafeInteger(n)||n<0||n>10000)throw new Error('invalid fixture advance');await _controller.runFor(n);return {date:Date.now(),performance:performance.now(),origin:performance.timeOrigin};}}),configurable:false,writable:false});\n})();`;
 assert(!/<\/script|<!--/i.test(s));return s;
}
module.exports={loadOfficial,bootstrap,sha,CLOCK_START,CLOCK_SOURCE_SHA,CLOCK_VERSION,NAV_LIMIT};
