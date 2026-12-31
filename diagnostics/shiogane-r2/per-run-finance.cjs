'use strict';
const assert=require('node:assert/strict');
function terminalPrefix(p,t){assert(Array.isArray(t)&&Number.isSafeInteger(p.terminalCount)&&p.terminalCount>=0&&p.terminalCount<=t.length);return t.slice(0,p.terminalCount);}
function validateTerminals(rows,total,labels){
 let sum=0;const ids=new Set(),map=new Map();for(const t of rows){assert(Number.isSafeInteger(t.id)&&!ids.has(t.id));ids.add(t.id);map.set(t.id,t);
 assert(t.y>292&&typeof t.side==='boolean'&&t.side===(t.x<84||t.x>276));assert(Array.isArray(t.credits)&&t.credits.length<=1,'at most one real gainMedals per physical terminal');
 const delta=t.after-t.before,cs=t.credits;assert(Number.isSafeInteger(delta)&&delta>=0&&delta===cs.reduce((v,x)=>v+x.n,0));const cashOK=(n)=>{const rec=cs[0];assert(n===0?!cs.length:cs.length===1&&rec.before===t.before&&rec.after===t.after&&rec.n===n);assert.equal(delta,n);};
 if(t.side)cashOK(0);else if(t.kind==='medal')cashOK(t.fever?2:1);else if(t.kind==='red10')cashOK(10);else if(t.kind==='jp')cashOK(t.jpBefore===6?Math.floor(t.pool/3):0);else if(t.kind==='ball'){assert([1,2,3,5,8].includes(delta));cashOK(delta);}else{assert(['orb','chain','fever'].includes(t.kind));cashOK(0);}sum+=delta;
 }assert.equal(sum,total,'every observed unit of actual collection attributed to one unique legal terminal');
 for(const l of labels){const t=map.get(l.id);assert(t&&t.kind===l.kind&&t.x===l.x&&t.y===l.y&&t.step===l.step);if(/^\+\d+$/.test(l.label))assert.equal(t.after-t.before,Number(l.label.slice(1)));if(l.label==='×')assert(t.side);}
}
module.exports={terminalPrefix,validateTerminals};