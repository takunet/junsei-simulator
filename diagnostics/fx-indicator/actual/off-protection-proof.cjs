'use strict';const A=require('node:assert/strict'),crypto=require('node:crypto'),sha=s=>crypto.createHash('sha256').update(s).digest('hex');
const KEY='junchan_gamble_rpg_v7::free_life_v1';
function verifyLinkedOff({before,after,guard,trace,foreignBefore,foreignAfter}){
 A.ok(guard.visible&&guard.title==='金融または新形式の保存を保護中'&&guard.exportVisible&&guard.financeFrame===0&&guard.tradeButton===0&&guard.gameCore===false);
 A.ok(before.raw.length===4&&after.raw.length===4&&before.raw.every(s=>s===before.raw[0])&&after.raw.every((s,i)=>s===before.raw[i]));
 A.deepEqual(before.raw.map(sha),before.sha);A.deepEqual(after.raw.map(sha),after.sha);for(const s of [before,after]){A.ok(s.begin===s.ordinal&&s.quietReadCount>=2&&s.quietObservedMs>=600)}
 A.ok(after.document>before.document&&after.ordinal===0&&guard.document===after.document);A.deepEqual(foreignBefore,foreignAfter);
 const writes=trace.filter(v=>v.document===after.document&&['ls','idb'].includes(v.store));A.deepEqual(writes,[]);
 // The only Free storage operations may be synthetic initialization in the
 // earlier qa-seed doc; not just zero in the later screen window.
 const initial=trace.filter(v=>['ls','idb'].includes(v.store));A.ok(initial.every(v=>v.document===before.document&&[KEY,KEY+'::backup'].includes(v.key)&&v.raw===before.raw[0]));
 for(const k of [KEY,KEY+'::backup']){A.equal(initial.filter(v=>v.key===k&&v.store==='ls'&&v.op==='set').length,1);A.equal(initial.filter(v=>v.key===k&&v.store==='idb'&&v.op==='put'&&v.phase==='issued').length,1);A.equal(initial.filter(v=>v.key===k&&v.store==='idb'&&v.op==='put'&&v.phase==='complete').length,1)}A.equal(initial.length,6);
 return {protectedLinked:true,completeFourRawByteEqual:true,newProtectedDocumentFreeWrites:0,foreignUnchanged:true};
}
function verifyUnlinkedOff({guard,before,after,foreignBefore,foreignAfter,assetBaseline,assetFinal}){
 A.ok(guard.gameCore&&guard.capabilityAvailable&&guard.financeEnabled===false&&guard.financeFrame===0&&guard.tradeButton===0&&guard.protectionScreen===false);
 for(const d of [before,after]){A.ok(d.raw.length===4&&d.raw[0]===d.raw[2]&&d.raw[1]===d.raw[3]&&d.begin===d.ordinal&&d.quietReadCount>=2);A.deepEqual(d.raw.map(sha),d.sha)}
 A.ok(after.document>before.document);for(const raw of [after.raw[0],after.raw[1]]){A.ok(typeof raw==='string');let s=JSON.parse(raw);if(s.format==='junsei:linked-free:previous-v5:1'){A.ok(typeof s.previousFreeV5==='string');s=JSON.parse(s.previousFreeV5)}A.ok(!Object.hasOwn(s,'junTradeV1')&&!Object.hasOwn(s,'junTradeLinkV1')&&!Object.hasOwn(s,'junTradeTickWall'))}
 A.deepEqual(assetBaseline,assetFinal);A.deepEqual(foreignBefore,foreignAfter);return {normalUnlinkedFree:true,financeDisabled:true,accountExtensionNotCreated:true,existingAssetsUnchanged:true,foreignUnchanged:true};
}
module.exports={verifyLinkedOff,verifyUnlinkedOff};
