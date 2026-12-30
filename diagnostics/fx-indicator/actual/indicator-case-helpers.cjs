'use strict';
const A=require('node:assert/strict'),O=require('./indicator-oracle.cjs'),P=require('./preference-proof.cjs'),{buttonKind,assertNativeNoSubmit}=require('./native-button-proof.cjs'),sleep=ms=>new Promise(r=>setTimeout(r,ms));
// Test helper for real Playwright fixtures. Never calls child/private commands,
// invokes trading handlers directly, changes clocks or writes save state.
async function hitLocator(page,loc,{scroll=true,min=44}={}){
 if(scroll)await loc.scrollIntoViewIfNeeded();const b=await loc.boundingBox();
 const inside=await loc.evaluate(e=>{const r=e.getBoundingClientRect(),t=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);return {w:r.width,h:r.height,hit:t===e||e.contains(t),disabled:e.disabled??false,type:e.type??null,id:e.id||null,tag:e.tagName,typeAttribute:e.getAttribute('type'),formAttribute:e.getAttribute('form'),formOwner:!!e.form,formAncestor:!!e.closest('form')}});
 const outer=b&&await page.evaluate(v=>{const h=document.elementFromPoint(v.x+v.width/2,v.y+v.height/2);return {id:h?.id,tag:h?.tagName}},b);
 A.ok(inside.hit&&!inside.disabled&&inside.w>=min&&inside.h>=min&&outer?.id==='junTradeFrame'&&outer?.tag==='IFRAME',JSON.stringify({inside,outer}));
 return {...inside,outer};
}
async function nativeButton(page,frame,id,{touch=true,scroll=true}={}){
 const l=frame.locator('#'+id),proof=await hitLocator(page,l,{scroll});
 const kind=buttonKind(proof);
 // Passive capture only. Never preventDefault, stopPropagation or call a private handler.
 await frame.evaluate(()=>{const events=[],listener=e=>events.push({trusted:e.isTrusted,target:e.target?.tagName??null,id:e.target?.id??null});document.addEventListener('submit',listener,true);window.__indicatorSubmitObserver={events,listener}});
 let events;try{if(touch)await l.tap();else await l.click()}finally{events=await frame.evaluate(()=>{const x=window.__indicatorSubmitObserver;document.removeEventListener('submit',x.listener,true);delete window.__indicatorSubmitObserver;return x.events})}
 A.equal(assertNativeNoSubmit(proof,events),kind);return {...proof,buttonKind:kind,submitEvents:events};
}
async function openSettings(page,frame,focus,touch=true){
 const id=focus?'indicatorFocusSettings':'indicatorSettings';await frame.waitForFunction(id=>!document.getElementById(id).disabled,id);const proof=await nativeButton(page,frame,id,{touch,scroll:true});await frame.locator('#indicatorDialog[open]').waitFor();return proof
}
async function settingField(page,frame,id,value,{touch=true}={}){
 const l=frame.locator('#'+id);if(await l.inputValue()===String(value))return;await hitLocator(page,l);if(touch)await l.tap();else await l.click();
 if(await l.evaluate(e=>e.tagName==='SELECT'))await l.selectOption(String(value));else await l.fill(String(value));
 A.equal(await l.inputValue(),String(value));
}
async function settingCheckbox(page,frame,id,want,touch=true){
 const l=frame.locator('#'+id);if(await l.isChecked()===want)return;
 const label=l.locator('..');await hitLocator(page,label);if(touch)await label.tap();else await label.click();A.equal(await l.isChecked(),want)
}
async function applySettings(page,frame,config,touch=true){
 await settingField(page,frame,'indMode',config.mode,{touch});
 for(const [id,wanted]of [['indSma',config.sma],['indEma',config.ema],['indBands',config.bands]])await settingCheckbox(page,frame,id,wanted,touch);
 const s=config.settings;
 for(const [id,value]of [['indSmaPeriods',s.sma.join(',')],['indEmaPeriods',s.ema.join(',')],['indBBPeriod',s.bands.period],['indBBDev',s.bands.multiple],['indRSIPeriod',s.rsi],['indMACDFast',s.macd.fast],['indMACDSlow',s.macd.slow],['indMACDSignal',s.macd.signal]])await settingField(page,frame,id,value,{touch});
 if(config.styles){const details=frame.locator('#indStyleDetails');if(!await details.evaluate(e=>e.open)){const summary=details.locator('summary');await hitLocator(page,summary);if(touch)await summary.tap();else await summary.click()}
  for(const k of P.STYLE){const color=frame.locator('#indColor_'+k);if(await color.inputValue()!==config.styles[k].color)await settingField(page,frame,'indColor_'+k,config.styles[k].color,{touch});A.equal(await color.inputValue(),config.styles[k].color);if(P.LINE.includes(k)){const width=frame.locator('#indWidth_'+k);if(await width.inputValue()!==String(config.styles[k].width))await settingField(page,frame,'indWidth_'+k,config.styles[k].width,{touch});A.equal(await width.inputValue(),String(config.styles[k].width))}}
 }
 const result=await nativeButton(page,frame,'indicatorApply',{touch});await frame.locator('#indicatorDialog').waitFor({state:'hidden'});A.ok((await frame.locator('#indicatorPreferenceStatus').textContent()).includes('端末に設定を保存済み'));return result
}
async function awaitReady(frame,timeout=20000){
 await frame.waitForFunction(()=>{const s=document.getElementById('indicatorReadout').textContent;return /確定足|形成中|未算出/.test(s)&&!/計算中|取得できません/.test(s)},{},{timeout});
}
async function readSelection(frame){
 return frame.evaluate(()=>{const d=id=>document.getElementById(id);return {pair:d('pair').value,minutes:Number(d('frame').value),mode:d('indMode').value,ohlc:d('ohlc').textContent,ohlcTitle:d('ohlc').title,status:d('indicatorCurrentStatus').textContent,items:Array.from(d('indicatorCurrent').children,e=>e.textContent),readout:d('indicatorReadout').textContent,latest:d('latest').disabled,modal:d('indicatorDialog').open}})
}
function selectedTick(E,ui,mode,accountTick){
 const shown=mode==='price'?ui.ohlc:ui.ohlcTitle;
 const full=shown.match(/(\d{4})[-/](\d{2})[-/](\d{2})[ T](\d{2}):(\d{2})/),short=shown.match(/(\d{2})[/-](\d{2})[ T](\d{2}):(\d{2})/);
 A.ok(full||short,'chart lacks actual selected bar time');
 let year,month,day,hour,minute;
 if(full){[,year,month,day,hour,minute]=full.map(Number)}
 else{[,month,day,hour,minute]=short.map(Number);year=new Date((E.EPOCH+accountTick*E.STEP+9*3600)*1000).getUTCFullYear()}
 const calc=y=>(Date.UTC(y,month-1,day,hour-9,minute)/1000-E.EPOCH)/E.STEP;
 let tick=calc(year);if(!full&&tick>accountTick)tick=calc(year-1);
 A.ok(Number.isSafeInteger(tick)&&tick>=0&&tick<=accountTick&&tick%(ui.minutes*60/E.STEP)===0);return tick
}
async function matchNumeric({E,page,frame,save,config,touch=true,mode=config.mode,focus=false,deadlineMs=25000}){
 await awaitReady(frame,deadlineMs);await openSettings(page,frame,focus,touch);
 const until=Date.now()+deadlineMs;let last;
 do{
  const old=await save(page),a=old.junTradeV1,ui=await readSelection(frame),next=await save(page);
  if(a.rev!==next.junTradeV1.rev||!ui.modal||!/(確定足|形成中)/.test(ui.status)){await sleep(100);continue}
  const tick=selectedTick(E,ui,mode,a.tick),size=ui.minutes*60/E.STEP,end=Math.min(a.tick,tick+size-1);
  const frameData=O.canonicalFromZero(E,a,{pair:ui.pair,minutes:ui.minutes,endTick:end}),v=O.oracle(frameData,config.settings).at(-1);
  A.equal(v.tick,tick);const want=O.expectedDetail(v,config,E.digits(ui.pair));
  last={ui,tick,end,accountTick:a.tick,account:structuredClone(a),rev:a.rev,want,rawOracle:v,config,historyAnchorTick:0};
  if(ui.status.includes(want.status)&&JSON.stringify(ui.items)===JSON.stringify(want.rows.map(x=>x.dialogText))){
   await nativeButton(page,frame,'indicatorCancel',{touch});await frame.locator('#indicatorDialog').waitFor({state:'hidden'});return last;
  }
  await sleep(100)
 }while(Date.now()<until);
 throw Error('independent indicator readout does not equal scoped fixed-origin OHLC '+JSON.stringify(last))
}
// Actual screen value visibility: text tokens cannot be counted as visible
// just because they exist in a hidden readout or clipped ellipsis.
async function visibleIndicatorValues(frame,values){
 return frame.evaluate(tokens=>{
  const ids=['ohlc','indicatorReadout','indicatorFocusReadout'],labels=window.__indicatorCanvasEvidence?.()?.labels??[];
  function textVisible(e,token){
   if(!e||e.hidden||getComputedStyle(e).display==='none'||getComputedStyle(e).visibility!=='visible')return false;
   const walker=document.createTreeWalker(e,NodeFilter.SHOW_TEXT);let node;
   const clip=e.getBoundingClientRect(),style=getComputedStyle(e),scratch=document.createElement('canvas').getContext('2d');scratch.font=style.font;const right=clip.right-(style.textOverflow==='ellipsis'&&e.scrollWidth>e.clientWidth?scratch.measureText('…').width:0);
   while(node=walker.nextNode()){
    const at=node.data.indexOf(token);if(at<0)continue;
    const r=document.createRange();r.setStart(node,at);r.setEnd(node,at+token.length);
    const boxes=[...r.getClientRects()];
    if(boxes.length&&boxes.every(b=>b.left>=clip.left-1&&b.right<=right+1&&b.top>=clip.top-1&&b.bottom<=clip.bottom+1&&b.left>=-1&&b.right<=innerWidth+1&&b.top>=-1&&b.bottom<=innerHeight+1))return true;
   }return false
  }
  return tokens.map(token=>({token,visibleBy:ids.filter(id=>textVisible(document.getElementById(id),token)),canvas:labels.some(l=>l.text.includes(token)&&l.left>=0&&l.right<=document.getElementById('chart').clientWidth+1&&l.top>=-1&&l.bottom<=document.getElementById('chart').clientHeight+1)}))
 },values)
}
async function readConfig(frame){return frame.evaluate(({keys,line})=>{const d=id=>document.getElementById(id),n=id=>Number(d(id).value),period=id=>d(id).value.split(',').map(Number),styles=Object.fromEntries(keys.map(k=>[k,line.includes(k)?{color:d('indColor_'+k).value,width:Number(d('indWidth_'+k).value)}:{color:d('indColor_'+k).value}]));return {mode:d('indMode').value,sma:d('indSma').checked,ema:d('indEma').checked,bands:d('indBands').checked,settings:{sma:period('indSmaPeriods'),ema:period('indEmaPeriods'),bands:{period:n('indBBPeriod'),multiple:n('indBBDev')},rsi:n('indRSIPeriod'),macd:{fast:n('indMACDFast'),slow:n('indMACDSlow'),signal:n('indMACDSignal')}},styles}}, {keys:P.STYLE,line:P.LINE})}
async function verifyRestored({page,frame,config,focus,touch,before}){const after=await P.capture(page);await openSettings(page,frame,focus,touch);A.deepEqual(await readConfig(frame),config);A.ok((await frame.locator('#indicatorPreferenceStatus').textContent()).includes('端末に設定を保存済み'));await nativeButton(page,frame,'indicatorCancel',{touch});await frame.locator('#indicatorDialog').waitFor({state:'hidden'});const final=await P.capture(page);P.checkNoWrites(after,final);return P.checkRestore(before,final,config)}
module.exports={readConfig,verifyRestored,hitLocator,nativeButton,openSettings,settingField,settingCheckbox,applySettings,awaitReady,readSelection,selectedTick,matchNumeric,visibleIndicatorValues};
