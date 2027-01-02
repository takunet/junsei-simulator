'use strict';
// Free now completes exclusive admission before exposing the interactive Core.
// Existing save assertions must wait for the actual resolved profile, not a delay.
async function waitForSaveCore(page){
 await page.waitForFunction(()=>{
  const mode=new URLSearchParams(location.search).get('mode')==='free'?'free':'story';
  return window.__JUN_CORE?.mode===mode&&!document.getElementById('junFreeSaveAdmission');
 },null,{timeout:16000});
}
module.exports=waitForSaveCore;
