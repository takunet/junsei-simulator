// No browser launch. Exercises the production subview navigation functions
// with a deterministic DOM/history/renderer lifecycle double.
'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const src=fs.readFileSync(path.resolve(process.argv[2]||'src/rpg_hub.js'),'utf8');
const avatar=fs.readFileSync(path.resolve(path.dirname(process.argv[2]||'src/rpg_hub.js'),'avatar_studio.js'),'utf8');
const production=src.slice(src.indexOf('  function openSubView('),src.indexOf('  function enterPachinkoCabinet('));
assert.match(avatar,/returnHome \? \{ returnTo: returnHome, backLabel: '← 自宅へ戻る' \}/);
assert.match(src,/if \(!freeLife\(\)\) \{\s*window\.__JUN_AVATAR\?\.openAvatarStudio\(\);/);
assert.match(src,/roomView: apartment\?\.snapshot\(\) \?\? roomView/);
assert.match(src,/if \(action === 'dress'\) openRoomWardrobe/);
assert.match(src,/body\.scrollTop = resume\?\.scroll \?\? 0/);
assert.match(src,/if \(activeSubReturn\) closeSubView\(\);\s*else if \(history\.state/);
const labels={};
let opened=false,keyHandler,focused='initial',currentRenderer=0,mounts=0,disposes=0,bgm=[];
const body={contains:()=>false};
const view={dataset:{},classList:{contains:()=>opened,add(){opened=true;},remove(){opened=false;}},
 addEventListener(name,fn){assert.equal(name,'keydown');keyHandler=fn;}};
const opener={isConnected:true,focus(){focused='opener';}};
const history={state:null,pushes:0,clears:0,pushState(value){this.state=value;this.pushes++},
 replaceState(value){this.state=value;this.clears++}};
const document={activeElement:opener,body:{},getElementById(id){
 if(id==='subViewBody')return body;
 if(id==='rpgSubView')return view;
 if(id==='rpgEventModal')return null;
 return labels[id]||=(id==='subViewTitle'?{focus(){focused='title'}}:{});
}};
let afterPaint=[];
const core={getSave:()=>({walletYen:100000,rpg:{timeSlot:0}}),
 sfx:{playSceneBgm(name){bgm.push(name)}}};
const context=vm.createContext({history,document,core,ensureRpgState:s=>s.rpg,
 renderHub(){},renderSoftGuide(){},requestAnimationFrame(fn){afterPaint.push(fn)}});
const {open,close}=vm.runInContext(`
 let activeSubCleanup=null, activeSubReturn=null, subViewReturnFocus=null;
 ${production}
 ({open:openSubView,close:closeSubView});
`,context);
const ready=()=>{for(const fn of afterPaint.splice(0))fn()};
function room(){
 open('坂の上の自宅 ｜ 六畳一間',()=>{
  assert.equal(currentRenderer,0,'new room renderer must wait for old disposal');
  currentRenderer++;mounts++;
 },()=>{currentRenderer--;disposes++});
}
const backLabel=()=>labels.subViewBackBtn.textContent;
function wardrobe(){
 open('順ちゃんの着替え',()=>assert.equal(currentRenderer,0),null,{returnTo:room,backLabel:'← 自宅へ戻る'});
 assert.equal(backLabel(),'← 自宅へ戻る');assert.equal(currentRenderer,0);
}
room();ready();assert.equal(history.pushes,1);assert.equal(currentRenderer,1);assert.equal(focused,'title');
for(let i=0;i<4;i++){
 wardrobe();ready();
 const before=history.pushes;
 if(i===1){
   let consumed=false,stopped=false;
   keyHandler({key:'Escape',preventDefault(){consumed=true},stopPropagation(){stopped=true}});
   assert.equal(consumed,true);assert.equal(stopped,true);
 }else if(i===2){
   history.state=null; // the real same-document browser pop has already occurred
   close();
 }else close();        // both optimistic avatar confirmation and header contextual back
 ready();
 assert.equal(labels.subViewTitle.textContent,'坂の上の自宅 ｜ 六畳一間');
 assert.equal(backLabel(),'← 街へ戻る');assert.equal(history.state.junSub,true);
 assert.equal(history.pushes,before+Number(i===2),'no extra entries except restoring the parent after browser Back');
 assert.equal(currentRenderer,1);assert.equal(mounts-disposes,1);
}
wardrobe();
open('地図',()=>{},null);ready();
assert.equal(currentRenderer,0,'unrelated replacement must not reopen the room');
close();
assert.equal(opened,false);assert.equal(currentRenderer,0);assert.equal(mounts,disposes);
assert.equal(focused,'opener');
open('順ちゃんの着替え',()=>{},null);ready();
assert.equal(backLabel(),'← 街へ戻る');
close();assert.equal(opened,false,'street and title do not acquire a room return');
assert.ok(bgm.includes('apartment')&&bgm.includes('town_day'));
console.log('HOME_WARDROBE_STATIC_OK confirmed return, header, Escape, history pop, replacement, and one active renderer');
