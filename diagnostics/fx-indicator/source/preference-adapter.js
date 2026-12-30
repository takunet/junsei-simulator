/* Parent only: one browser presentation preference key, never V5/IDB/session save. */
function makeIndicatorPreferenceAdapter(win,PREF){
 'use strict';const key='jun_trade_indicator_prefs_v1';
 const fail=()=>({status:'unavailable'});
 function read(){try{const raw=win.localStorage.getItem(key);if(raw===null)return {status:'empty'};if(typeof raw!=='string'||raw.length>PREF.MAX_BYTES)return {status:'invalid'};try{return {status:'saved',preference:PREF.pack(PREF.unpack(JSON.parse(raw)))}}catch{return {status:'invalid'}}}catch{return fail()}}
 function write(preference){const canonical=PREF.pack(PREF.unpack(preference)),raw=JSON.stringify(canonical);if(raw.length>PREF.MAX_BYTES)return {status:'invalid'};try{const store=win.localStorage;if(store.getItem(key)!==raw)store.setItem(key,raw);return store.getItem(key)===raw?{status:'saved'}:fail()}catch{return fail()}}
 return Object.freeze({read,write});
}
