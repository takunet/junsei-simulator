'use strict';
// Execute the exact official unchanged switch test, but launch Chromium through
// the same denying proxy and background-network restrictions as related QA.
// Never alter the official test's input events, assertions, clock or result.
const A=require('node:assert/strict'),p=require('node:path'),fs=require('node:fs');
const [script,origin]=process.argv.slice(2);A.ok(p.isAbsolute(script));A.equal(p.basename(script),'harbor-pinball-switches.cjs');
A.match(origin,/^http:\/\/127\.0\.0\.1:[0-9]+$/);
const {chromium}=require('playwright');
const launch=chromium.launch.bind(chromium);
chromium.launch=opts=>{
 const o=opts||{};A.ok(!o.proxy);
 return launch({...o,headless:true,proxy:{server:origin,bypass:'<-loopback>'},
  args:[...(o.args||[]),'--no-sandbox','--disable-webgl','--disable-dev-shm-usage','--disable-quic','--disable-background-networking','--force-webrtc-ip-handling-policy=disable_non_proxied_udp']});
};
A.ok(fs.statSync(script).isFile());
require(script);
