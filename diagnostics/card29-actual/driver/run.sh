#!/usr/bin/env bash
# Run after official candidate artifact has been verified. Does not build, write Git, or publish.
set -euo pipefail
: "${CARD_WEB:?exact candidate Web tree}" "${CARD_SINGLE:?exact reconstructed standalone tree}" "${CARD_WEB_SHA:?pinned index.html sha256}" "${CARD_SINGLE_SHA:?pinned exact standalone sha256}" "${QA_DIR:?distinct QA output}"
HERE=$(cd "$(dirname "$0")"; pwd)
export QA_DIR
mkdir -p "$QA_DIR"
# Guard the released bundle and matching source before any expensive browser work.
node - "$CARD_WEB" "$CARD_SINGLE" "$CARD_WEB_SHA" "$CARD_SINGLE_SHA" <<'JS'
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),assert=require('node:assert/strict');
const [web,single,ws,ss]=process.argv.slice(2),sha=x=>crypto.createHash('sha256').update(x).digest('hex'),read=(r,p)=>fs.readFileSync(path.join(r,p));
for(const [r,s] of [[web,ws],[single,ss]]) {assert.match(s,/^[0-9a-f]{64}$/);assert.equal(sha(read(r,'index.html')),s);assert.equal(sha(read(r,'docs/setouchi-legends/index.html')),'754132c6e799915deecc09defa1af9e498e932aa428120485b9de23a173e124a');assert.equal(sha(read(r,'docs/setouchi-legends/ledger.test.cjs')),'99a16dd3928691c347d5978d91e4e0ad4841a73e9584dff66cae3ee7a40a3619')}
const m=JSON.parse(read(web,'web-manifest.json')),p=m.cardPack;
assert.equal(p.chunks.length,2);assert.equal(p.bytes,1978211);assert.equal(p.sha256,'754132c6e799915deecc09defa1af9e498e932aa428120485b9de23a173e124a');
const parts=p.chunks.map(x=>{const b=read(web,x.path);assert.equal(b.length,x.bytes);assert.equal(sha(b),x.sha256);return b});assert.equal(sha(Buffer.concat(parts)),p.sha256);
JS
run(){
 local tag=$1 file=$2 rc=0
 date -u +%FT%T.%NZ > "$QA_DIR/$tag-start.utc"
 timeout --signal=INT --kill-after=10s 240s node "$HERE/$file" > "$QA_DIR/$tag.log" 2>&1 || rc=$?
 printf '%s\n' "$rc" > "$QA_DIR/$tag.exit"
 date -u +%FT%T.%NZ > "$QA_DIR/$tag-end.utc"
 tail -10 "$QA_DIR/$tag.log"
}
export FORMAT CARD_ROOT CARD_EXPECTED_DOCUMENT_SHA CARD_WIDTH CARD_DRAW
for FORMAT in web single; do
 if [[ $FORMAT == web ]]; then CARD_ROOT=$CARD_WEB; CARD_EXPECTED_DOCUMENT_SHA=$CARD_WEB_SHA; else CARD_ROOT=$CARD_SINGLE; CARD_EXPECTED_DOCUMENT_SHA=$CARD_SINGLE_SHA; fi
 CARD_DRAW=natural
 for CARD_WIDTH in 320 390 1365; do
  run "$CARD_DRAW-$FORMAT-$CARD_WIDTH" expansion-browser.cjs
 done
 CARD_DRAW=fixed
 CARD_WIDTH=390
 run "$CARD_DRAW-$FORMAT-$CARD_WIDTH" expansion-browser.cjs
 run "transition-$FORMAT" transition-browser.cjs
done
export CARD_ROOT=$CARD_WEB PACK_FAULT
for PACK_FAULT in missing-second-cache-part same-length-corrupt-second-cache-part; do
 run "pack-sw-$PACK_FAULT" pack-sw-failure-browser.cjs
done
node - "$QA_DIR" <<'JS'
const fs=require('node:fs'),p=process.argv[2],assert=require('node:assert/strict');
const names=['natural-web-320','natural-web-390','natural-web-1365','natural-single-320','natural-single-390','natural-single-1365','fixed-web-390','fixed-single-390','transition-web','transition-single','pack-sw-missing-second-cache-part','pack-sw-same-length-corrupt-second-cache-part'];
const rows=names.map(n=>{const raw=(n.startsWith('natural-')||n.startsWith('fixed-')?'expansion-'+n:n.startsWith('transition-')?n+'-390':n)+'.json';let pass=false;try{pass=JSON.parse(fs.readFileSync(p+'/'+raw,'utf8')).pass===true}catch{}return {name:n,exit:+fs.readFileSync(p+'/'+n+'.exit','utf8'),raw,pass}});
fs.writeFileSync(p+'/exit-summary.json',JSON.stringify(rows,null,2));console.log(rows);assert.equal(rows.filter(x=>x.exit===0&&x.pass).length,12);
JS
