'use strict';
const A=require('node:assert/strict');
// Existing P1 buttons proven untyped and outside any form in the exact
// prior/current source. No newly introduced control may use this exception.
const legacy=new Set(['theme','past','latest','newer','zoomout','zoomin','short','long','close','reserveBuy','reserveSell','reserveExit','reserveLoad','reserveCancel','deposit','withdraw','showReference','hideReference']);
function buttonKind(p){
 A.ok(p&&p.tag==='BUTTON',JSON.stringify(p));
 if(p.type==='button'&&typeof p.typeAttribute==='string'&&p.typeAttribute.toLowerCase()==='button')return 'explicit-safe-button';
 A.ok(legacy.has(p.id)&&p.type==='submit'&&p.typeAttribute===null&&p.formAttribute===null&&p.formOwner===false&&p.formAncestor===false,'button default submit is not a proven legacy form-free button: '+JSON.stringify(p));
 return 'legacy-implicit-form-free';
}
function assertNativeNoSubmit(proof,events){const kind=buttonKind(proof);A.ok(Array.isArray(events));A.deepEqual(events,[],'native activation submitted a form');return kind}
function verifyEarlyCancel(x){A.ok(x&&x.cancel&&x.dialogClosed);A.equal(x.hit.id,'long');A.equal(x.cancelHit.id,'cancelOrder');A.equal(assertNativeNoSubmit(x.hit,x.hit.submitEvents),x.hit.buttonKind);A.equal(assertNativeNoSubmit(x.cancelHit,x.cancelHit.submitEvents),'explicit-safe-button');A.deepEqual(x.before,x.after);A.equal(x.before.seq,x.seq);A.equal(x.before.position,null);A.ok(Array.isArray(x.before.journal));return true}
module.exports={buttonKind,assertNativeNoSubmit,verifyEarlyCancel,legacyIds:[...legacy]};
