'use strict';
const A=require('node:assert/strict'),fs=require('node:fs'),crypto=require('node:crypto'),{norm}=require('./reload-proof.cjs'),Storage=require('./storage-browser.cjs');
module.exports=async function({E,t,p,ctx,url,report,funs}){
 const {seed,enter,save,foreign,fullFinance,F}=funs,fixture=JSON.parse(fs.readFileSync(__dirname+'/story-handoff-fixture.json','utf8')),expected=JSON.parse(fixture.raw);
 A.equal(crypto.createHash('sha256').update(fixture.raw).digest('hex'),fixture.headSHA256);E.validate(expected);
 await seed(p,expected);const foreign0=await foreign(p);await enter(p,url);
 A.equal(await p.locator('#openJunTradeBtn').count(),0);A.equal(await p.locator('#junTradeFrame').count(),0);
 const x=await Storage.stableFour(p,F,report,'feature OFF actual full V5'),body=JSON.parse(x.raw[0]),live=await save(p);
 A.deepEqual(fullFinance(body),fullFinance(expected));A.deepEqual(norm(body),norm(expected));A.deepEqual(norm(live),norm(body));A.deepEqual(await foreign(p),foreign0);
 report.checks.off={actual:true,disabled:true,raw4:x.raw,completeV5SameExceptMetadata:true,foreignUnchanged:true};
};
