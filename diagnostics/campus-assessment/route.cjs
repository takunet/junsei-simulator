'use strict';
const assert=require('node:assert/strict');
function streetLedger(a,b){
 const left=a.cashLedger||[],right=b.cashLedger||[];assert(left.length<=24&&right.length<=24);
 let overlap=Math.min(left.length,right.length);
 while(overlap&&JSON.stringify(left.slice(-overlap))!==JSON.stringify(right.slice(0,overlap)))overlap--;
 const added=right.slice(overlap);assert.deepEqual([...left,...added].slice(-24),right,'street ledger rewrite');
 let balance=a.walletYen;for(const e of added){assert(Number.isSafeInteger(e.delta)&&Number.isSafeInteger(e.balance));balance+=e.delta;assert.equal(e.balance,balance);}
 assert.equal(balance,b.walletYen,'street ledger must account for actual wallet delta');return added;
}
const economic=['walletYen','lifeSavings','cashLedger','junDebt','sandCreditYen','balls','heldPrizes','junTradeV1'];
async function snap(p){return p.evaluate(()=>{const s=JSON.parse(JSON.stringify(window.__JUN_CORE.getSave()));delete s.lastSavedAt;return s;});}
async function observe(p){await p.evaluate(()=>{if(window.__campusTimeTrace)throw Error('duplicate observer');const h=window.__JUN_RPG,orig=h.advanceTimeSlot;const rows=[];window.__campusTimeTrace=rows;
 const take=()=>{const s=JSON.parse(JSON.stringify(window.__JUN_CORE.getSave()));delete s.lastSavedAt;return s;};
 h.advanceTimeSlot=function(...args){const x={args:args.slice(),before:take()};rows.push(x);try{return Reflect.apply(orig,this,args)}finally{x.after=take();}};
});}
function actionEvidence({before,after,edge,action,spec,course}){
 assert.equal(edge.args[0],1);const a=edge.before,b=edge.after;
 for(const k of economic){assert.deepEqual(a[k],before[k],'university should not mutate '+k);assert.deepEqual(after[k],b[k],'street attribution '+k);}
 assert.equal(a.day,before.day);assert.equal(a.rpg.timeSlot,before.rpg.timeSlot);
 assert.equal(a.rpg.hp,before.rpg.hp-(action==='attend'?10:8));
 const clean=x=>{const y=structuredClone(x);for(const k of ['hp','campus','credits','diary'])delete y.rpg[k];return y;};
 assert.deepEqual(clean(a),clean(before),'unrelated save changed before street clock');assert.deepEqual(after,b,'persist must not change body after real street clock');assert.deepEqual(a.rpg.campus.records[spec.otherId],before.rpg.campus.records[spec.otherId],'existing other course record');
 const record=a.rpg.campus.records[course.id];if(action==='attend'){assert.equal(record.meetings.length,2);assert.equal(a.rpg.credits,before.rpg.credits);}
 else {assert.equal(record.score,spec.score);assert.equal(record.attempts,1);assert.equal(record.passed,spec.score>=2?before.day:0);assert.equal(a.rpg.credits,before.rpg.credits+(spec.score>=2?course.credits:0));}
 assert.equal(b.rpg.timeSlot,before.rpg.timeSlot+1);assert.deepEqual(after.rpg.campus,a.rpg.campus);
 // Independently check *actual* ledger/balance after the street clock, never require a random-life delta to vanish.
 const delta=(b.walletYen||0)-(a.walletYen||0),ledger=b.cashLedger||[];
 const streetEntries=streetLedger(a,b);if(delta){assert(ledger.length>0);assert.equal(ledger.at(-1).balance,b.walletYen);}
 return {action,day:before.day,slot:before.rpg.timeSlot,streetDelta:delta,streetEntries,streetLedgerBefore:a.cashLedger,streetLedgerAfter:b.cashLedger,before,preStreet:a,postStreet:b,after};
}
// run in an isolated context loaded by the owning preflight with this fixture, no production/real-user save.
// required gate adapters must return explicit evidence and enforce full V5/IDB, foreign request checks, screenshot saving.
async function runRoute(p,side,spec,hooks){
 assert(['old','next'].includes(side));for(const n of ['strictSave','exitAndReload','capture','assertClean'])assert.equal(typeof hooks[n],'function',n);
 const {width,course,score,courseId}=spec,l=id=>p.locator('#'+id),tap=async id=>{const x=l(id);await x.waitFor({state:'visible'});assert(await x.isEnabled(),id);if(width<600)await x.tap();else await x.click();};
 const input=async x=>{await x.waitFor({state:'visible'});if(width<600)await x.tap();else await x.click();};
 const route=[];await tap('navWarpBtn');await tap('locUniv');await l('campusScheduleHeading').waitFor({state:'visible'});await observe(p);
 const start=await snap(p);assert.equal(start.day,8);assert.equal(start.rpg.timeSlot,spec.initial.rpg.timeSlot);assert.equal(start.rpg.credits,spec.initial.rpg.credits);
 const beforeSave=await hooks.strictSave(p,'campus-entry',start);
 const edge=async(i)=>{const rows=await p.evaluate(()=>window.__campusTimeTrace);assert.equal(rows.length,i+1);return rows[i];};
 if(spec.path==='lecture'){
  assert(await l('campusAssessment-'+courseId).isDisabled());
  await tap('campusAttendBtn');await l('campusLectureHeading').waitFor({state:'visible'});assert((await l('campusLectureHeading').innerText()).includes(course.title));
  await tap('campusLectureWindowSeat');await tap('campusLectureStartBtn');await tap('campusLectureSkipBtn');await tap('campusLectureConfirmBtn');await l('campusLectureResultBackBtn').waitFor({state:'visible'});
  route.push(actionEvidence({before:start,after:await snap(p),edge:await edge(0),action:'attend',spec,course}));
  await tap('campusLectureResultBackBtn');await l('campusScheduleHeading').waitFor({state:'visible'});
 }
 await tap('campusAssessment-'+courseId);await l('campusAssessmentHeading').waitFor({state:'visible'});
 const before=await snap(p);assert.equal(await l('campusAssessmentReceipt').count(),0);
 if(spec.width===320){
  await tap('campusSubmitBtn');assert(await l('campusAssessmentForm').isVisible());assert.equal(await l('campusAssessmentForm').evaluate(e=>e.checkValidity()),false);
  assert.deepEqual(await snap(p),before);await tap('campusAssessmentBackBtn');assert.deepEqual(await snap(p),before);await tap('campusAssessment-'+courseId);
 }
 for(const [i,answer] of spec.answers.entries()){const radio=p.locator('input[name="campus-answer-'+i+'"][value="'+answer+'"]');await input(radio.locator('..'));assert(await radio.isChecked());}
 assert(await l('campusAssessmentForm').evaluate(e=>e.checkValidity()));await tap('campusSubmitBtn');
 const label=side==='next'?'campusAssessmentReceipt':'campusScheduleHeading';await l(label).waitFor({state:'visible'});
 const after=await snap(p);route.push(actionEvidence({before,after,edge:await edge(route.length),action:'assessment',spec,course}));
 assert.equal(await l('campusAssessmentForm').count(),0);assert.equal(after.rpg.credits,spec.expected.credits);
 const status=await l('campusStatus').innerText();assert(status.includes(course.title)&&status.includes(score+'/3'));assert.equal(await l('campusStatus').getAttribute('role'),'status');
 // R2 keeps the genuine overview visible and operable below the receipt.
 const schedule=l('campusScheduleHeading');await schedule.waitFor({state:'visible'});
 const target=l('campusAssessment-'+courseId);await target.waitFor({state:'visible'});
 assert.equal(await target.count(),1);assert.equal(await target.isDisabled(),true);
 const overviewState=await p.evaluate(()=>{
  const by=id=>document.getElementById(id),state=id=>{const el=by(id);return el?{disabled:!!el.disabled,text:el.textContent.trim(),one:document.querySelectorAll('#'+id).length===1}:null};
  return {schedule:by('campusScheduleHeading')?.textContent,grade:[...document.querySelectorAll('[data-campus-course]')].map(c=>state('campusAssessment-'+c.dataset.campusCourse)),today:state('campusAttendBtn'),graduation:state('campusGraduationReviewBtn'),tomorrow:state('campusTomorrowBtn'),statusCount:document.querySelectorAll('#campusStatus').length};
 });
 assert.equal(overviewState.grade.length,6);assert(overviewState.grade.every(x=>x?.one));assert(overviewState.tomorrow?.one);assert.equal(overviewState.statusCount,1);
 if(after.rpg.credits>=50){assert(overviewState.graduation?.one);}else assert.equal(overviewState.graduation,null);
 let ux=null;
 if(side==='next'){
  assert.equal(await l('campusAssessmentScore').innerText(),score+' / 3');assert.equal(await l('campusAssessmentMark').innerText(),score>=2?'合格':'不合格');
  assert.equal(await l('campusAssessmentNextLectureBtn').count(),spec.expected.nextLecture?1:0);
  const rows=l('campusAssessmentReview').locator('li');assert.equal(await rows.count(),3);
  for(let i=0;i<3;i++){const [q,choices,right]=course.questions[i],a=spec.answers[i],text=await rows.nth(i).innerText();
   assert(text.includes(q)&&text.includes('あなたの回答：'+choices[a]));assert(text.includes(a===right?'○ 正解':'× 不正解'));
   if(a!==right)assert(text.includes('正答：'+choices[right]));else assert(!text.includes('正答：'));
  }
  ux=await l('campusAssessmentReceipt').evaluate(n=>{const g=n.getBoundingClientRect();return {width:innerWidth,client:n.clientWidth,scroll:n.scrollWidth,left:g.left,right:g.right,buttons:[...n.querySelectorAll('button')].map(b=>({id:b.id,w:b.getBoundingClientRect().width,h:b.getBoundingClientRect().height})),role:document.activeElement?.id};});
  assert(ux.left>=-1&&ux.right<=ux.width+1&&ux.scroll<=ux.client+1);assert(ux.buttons.every(v=>v.w>=44&&v.h>=44));assert.equal(ux.role,'campusStatus');
 }else assert.equal(await l('campusAssessmentReceipt').count(),0);
 const screenshot=await hooks.capture(p,side,spec);assert(screenshot);
 const afterSave=await hooks.strictSave(p,'after-graded',after);
 if(spec.action==='next'){
  await tap(side==='next'?'campusAssessmentNextLectureBtn':'campusAttendBtn');await l('campusLectureHeading').waitFor({state:'visible'});assert((await l('campusLectureHeading').innerText()).includes(spec.expected.nextLecture));assert.deepEqual(await snap(p),after);
  await tap('campusLectureExitBtn');await l('campusScheduleHeading').waitFor({state:'visible'});
 }else if(side==='next'){await tap('campusAssessmentResultBackBtn');await l('campusScheduleHeading').waitFor({state:'visible'});}
 assert.deepEqual(await snap(p),after);assert.equal(await p.evaluate(()=>window.__campusTimeTrace.length),route.length);
 await tap('subViewBackBtn');await p.locator('#rpgSubView.open').waitFor({state:'hidden'});assert.deepEqual(await snap(p),after);
 const reload=await hooks.exitAndReload(p,after);assert(reload);await hooks.assertClean(p);
 return {side,form:spec.form,width,courseId,score,action:spec.action,beforeSave,afterSave,route,ux,screenshot,reload,overviewState};
}
module.exports={snap,observe,streetLedger,actionEvidence,runRoute};