'use strict';
// After independent exact-build proof is obtained and pinned, no build performed here.
// Usage: CONFIG BUILD_RECEIPT RECEIPT_SHA VERIFIED_PROOF PROOF_SHA OUT
const fs=require('node:fs'),A=require('node:assert/strict'),crypto=require('node:crypto');
const sha=b=>crypto.createHash('sha256').update(b).digest('hex'),[config,receiptPath,receiptSHA,proofPath,proofSHA,out]=process.argv.slice(2);
A.match(receiptSHA||'',/^[a-f0-9]{64}$/);A.match(proofSHA||'',/^[a-f0-9]{64}$/);
const receiptBytes=fs.readFileSync(receiptPath),proofBytes=fs.readFileSync(proofPath);
A.equal(sha(receiptBytes),receiptSHA);A.equal(sha(proofBytes),proofSHA);
const cfg=JSON.parse(fs.readFileSync(config)),r=JSON.parse(receiptBytes),p=JSON.parse(proofBytes);
const old='b75c09b5334a4c2f33ac8242a4cec33d93cfbdab',tree='b43cc5be4caa541e82d47b21e7b73dface9ec5aa';
A.equal(cfg.baseCommit,old);A.equal(r.baseCommit,old);A.equal(r.baseTree,tree);A.equal(p.base,old);A.equal(p.tree,r.productTree);
A.equal(p.status,'BUILD_ONLY_ARTIFACT_EXACT');A.ok(p.same407&&p.all413&&p.allWeb46&&p.standaloneRuntimeSourceInverseExact&&p.card29FXIndicatorsSlotCSSExact&&p.ledger29Pass);
A.equal(r.reviewedSourceArchiveSHA,'9638e1bbda0166baadc5ebc8d2e4aa5b5a398be43b0702b37e234995f9a2fb98');
const sourceSHA={old:'25feda6be0d0b4436393ebe97c4296d8e8989358679c0c21972b41a741e5643c',next:'5f7d9ed2ede2d07ee3749aaaf48803799a763c8ad522cde9441a2def436c40ca'};
A.equal(r.sourceBeforeSHA,sourceSHA.old);A.equal(r.sourceAfterSHA,sourceSHA.next);
const {exactBuild,checkMatrix}=require('./r6-lib.cjs');checkMatrix();const sides={};
for(const side of ['old','next']){
 const c=cfg[side],isOld=side==='old';
 A.equal(c.tree,isOld?tree:r.productTree);
 A.equal(c.singleSHA,isOld?r.standalone.oldSHA:r.standalone.newSHA);
 A.equal(c.runtimeSHA,r.projection[isOld?'old':'new'].sha256);
 A.equal(c.manifestSHA,isOld?r.oldManifestSHA:r.newManifestSHA);
 const b=exactBuild(side,c);A.equal(b.proof.source,sourceSHA[side]);A.equal(b.allow.size,46);sides[side]={tree:c.tree,proof:b.proof,opportunity:b.opportunity.proof};
}
const binding={officialMain:old,officialTree:tree,sourceSHA,...sides,inverseStandaloneExact:true,rawBuildVerified:true,receiptSHA,proofSHA,scope:'fresh exact byte proof, old R5 NG remains NG; not a natural result'};
const bytes=Buffer.from(JSON.stringify(binding,null,2)+'\n');fs.writeFileSync(out,bytes,{flag:'wx'});console.log(JSON.stringify({bindingSHA:sha(bytes),tree:r.productTree,sourceSHA,probePatches:[sides.old.opportunity.patchCount,sides.next.opportunity.patchCount]}));
