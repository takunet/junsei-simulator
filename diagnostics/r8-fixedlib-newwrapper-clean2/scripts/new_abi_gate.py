"""Artifact-only new binding ABI comparison; no Wasm instantiate, no native physics."""
import re,collections,hashlib
from inspect_wasm import parse,embedded,wat_counts,module_policy
from phase2_contract import need
from frozen_archive import meta
NEW_SYMBOLS={
 '_emscripten_bind_R70OwnerPoseSnapshot_R70OwnerPoseSnapshot_1':{'params':['0x7f'],'results':['0x7f']},
 '_emscripten_bind_R70OwnerPoseSnapshot_GetBufferAddress_0':{'params':['0x7f'],'results':['0x7f']},
 '_emscripten_bind_R70OwnerPoseSnapshot_GetBufferSize_0':{'params':['0x7f'],'results':['0x7f']},
 '_emscripten_bind_R70OwnerPoseSnapshot_Capture_2':{'params':['0x7f','0x7f','0x7f'],'results':['0x7f']},
 '_emscripten_bind_R70OwnerPoseSnapshot___destroy___0':{'params':['0x7f'],'results':[]}}
def insertion_only(old,new):
 need(len(new)>len(old),'generated candidate did not append expected binding')
 i=0
 while i<len(old) and old[i]==new[i]:i+=1
 delta=len(new)-len(old);add=new[i:i+delta]
 need(new[:i]+new[i+delta:]==old and b'R70OwnerPoseSnapshot'in add,'old generated binding altered outside one new interface block')
 return {'offset':i,'removedCandidateBytes':delta,'additionSHA256':hashlib.sha256(add).hexdigest(),'legacyInverseExact':True}
def public_map(js,abi):
 s=js.decode('utf-8')
 expr=r'Module\.(_emscripten_(?:bind|enum)_[A-Za-z0-9_]+)\s*=\s*([A-Za-z_$][A-Za-z0-9_$]*)\.([A-Za-z_$][A-Za-z0-9_$]*)'
 rows=re.findall(expr,s);names=[x[0]for x in rows];aliases=[x[2]for x in rows]
 need(len(rows)==len(set(names))==len(set(aliases)) and set(names)==set(re.findall(r'Module\.(_emscripten_(?:bind|enum)_[A-Za-z0-9_]+)',s)),'incomplete/ambiguous public binding aliases')
 export={x['name']:x for x in abi['exports']}
 need(all(n in export and export[n]['kind']==0 for n in aliases),'public binding alias is not Wasm function export')
 result={n:{'alias':a,'signature':export[a]['signature']}for n,_,a in rows}
 rest=[x for x in abi['exports']if x['name']not in aliases]
 return result,rest
def signatures_gate(old,new,restold,restnew,abio,abin):
 need(len(old)==5122 and set(new)==set(old)|set(NEW_SYMBOLS) and len(new)==5127,'expected old5122 + new5 public binding names')
 need(all(old[n]['signature']==new[n]['signature']for n in old),'old public binding signature changed')
 need(all(new[n]['signature']==v for n,v in NEW_SYMBOLS.items()),'new binding arity/ABI differs')
 need(abio['memories']==abin['memories']==[{'kind':'defined','flags':1,'min':2048,'max':2048,'shared':False,'memory64':False}],'fixed nonshared wasm32 memory policy')
 need(abio['imports']==abin['imports']and len(abio['imports'])==14,'new external import or import ABI change')
 def sig(rows):
  import json
  return collections.Counter(json.dumps({k:v for k,v in x.items()if k!='name'},sort_keys=True)for x in rows)
 need(len(restold)==len(restnew)==4 and sig(restold)==sig(restnew),'non-binding export ABI changed')
 return True
def wat_fn(wat,alias):
 # Pinned Binaryen top-level pretty-print, no code execution.
 ms=re.findall(r'(?m)^ \(export "'+re.escape(alias)+r'" \(func (\$[^\s()]+)\)\)\s*$',wat)
 need(len(ms)==1,'missing/ambiguous WAT export reference');return ms[0]
def wat_functions(wat):
 # Pinned Binaryen pretty-print top-level entries in a single linear scan.
 marks=[m.start()for m in re.finditer(r'(?m)^ \(',wat)];out={}
 for i,start in enumerate(marks):
  m=re.match(r' \(func (\$[^\s()]+)(?:\s|\))',wat[start:start+160])
  if not m:continue
  name=m.group(1);end=marks[i+1]if i+1<len(marks)else len(wat);need(name not in out,'duplicate WAT function');out[name]=wat[start:end]
 return out
def wat_reachable(fns,root,limit=128,depth=4):
 queue=[(root,0)];seen=set();rows=[]
 while queue:
  name,d=queue.pop(0)
  if name in seen or name not in fns:continue
  seen.add(name)
  if len(seen)>limit:break
  b=fns[name];rows.append((name,d,b))
  if d<depth:
   for k in re.findall(r'\(call (\$[^\s()]+)',b):
    if k not in seen:queue.append((k,d+1))
 return rows
def validate_wat_new(wat,mapping):
 fns=wat_functions(wat)
 si=wat_fn(wat,mapping['_emscripten_bind_R70OwnerPoseSnapshot_GetBufferSize_0']['alias'])
 sb=wat_reachable(fns,si,8,2);need(any(re.search(r'\(i32.const 327712\)',b)for _,_,b in sb),'missing actual mailbox 327712 constant')
 cap=wat_fn(wat,mapping['_emscripten_bind_R70OwnerPoseSnapshot_Capture_2']['alias']);rows=wat_reachable(fns,cap)
 promotions=[]
 for n,d,b in rows:
  a=len(re.findall(r'\(f64\.promote_f32\b',b));v=len(re.findall(r'\(f64x2\.promote_low_f32x4\b',b))
  if a or v:promotions.append({'function':n,'depth':d,'scalarPromotions':a,'simdPromotions':v,'bodySHA256':meta(b.encode())['sha256']})
 need(promotions and any(re.search(r'\((?:f64|v128|i64)\.store\b',b)for _,_,b in rows),'new capture disassembly lacks bounded promotion/store evidence')
 return {'actualSizeExport':si,'actualCaptureExport':cap,'boundedCallFunctionsObserved':len(rows),'promotionEvidence':promotions,'sourcePrecisionStaticAssertCompiledRequired':True,'signed0AndAllStateBitsRequireSeparateActualNativeTest':True}
def check_generated(oldg,newg):
 expect={'build/glue.cpp','build/glue.cpp.bak','build/glue.js','build/glue.o','build/jolt.idl','dist/jolt-physics.wasm-compat.js','dist/types.d.ts'}
 need(expect<=set(newg)and expect<=set(oldg),'missing expected generated candidate files')
 textual={n:insertion_only(oldg[n],newg[n])for n in ('build/glue.cpp','build/glue.cpp.bak','build/glue.js','build/jolt.idl','dist/types.d.ts')}
 types=newg['dist/types.d.ts'].decode()
 need(re.search(r'class R70OwnerPoseSnapshot\s*\{\s*constructor\(inSystem: PhysicsSystem\);\s*GetBufferAddress\(\): number;\s*GetBufferSize\(\): number;\s*Capture\(inCount: number, inSequence: number\): number;\s*\}',types),'new generated TypeScript declarations differ')
 cpp=newg['build/glue.cpp'].decode()
 need(all(re.search(r'EMSCRIPTEN_KEEPALIVE\s+'+re.escape(s[1:])+r'\s*\(',cpp)for s in NEW_SYMBOLS),'new generated C++ binding symbol missing')
 need(newg['build/glue.o']!=oldg['build/glue.o'],'compiled new glue unchanged unexpectedly')
 return textual
def verify(old4,oldg,new4,newg):
 need(all(n in new4 and new4[n]!=b for n,b in old4.items()),'expected new four changed bytes not observed')
 need(embedded(old4['B.wasm-compat.js'])==old4['B.wasm']and embedded(new4['B.wasm-compat.js'])==new4['B.wasm'],'embedded JS/Wasm mismatch')
 ao=parse(old4['B.wasm']);an=parse(new4['B.wasm']);module_policy(old4['B.wasm-compat.js'],ao);module_policy(new4['B.wasm-compat.js'],an)
 mo,ro=public_map(old4['B.wasm-compat.js'],ao);mn,rn=public_map(new4['B.wasm-compat.js'],an);signatures_gate(mo,mn,ro,rn,ao,an)
 w=new4['B.wat'].decode('utf8');wc=wat_counts(w);need(wc['instructionsSIMD']>0 and wc['instructionsAtomic']==0 and not wc['memorySharedText'],'new SIMD/nonshared WAT policy')
 textual=check_generated(oldg,newg)
 need(newg['dist/jolt-physics.wasm-compat.js']==new4['B.wasm-compat.js']and newg['dist/types.d.ts']==new4['B.types.d.ts'],'new generated actual artifacts distinct from output copy')
 return {'legacyAll5122PublicSignatureExact':True,'new5PublicSignatureExact':NEW_SYMBOLS,'oldImports14Exact':True,'nonBindingExport4SignaturesExact':True,'memoryFixed2048PagesNonshared':True,'actualNewSIMDWAT':wc,'newPublicAliasMap':{n:mn[n]for n in NEW_SYMBOLS},'oldPublicAliasRenumberingPermittedNoSignatureChange':True,'allGeneratedLegacyTextsExactAfterRemovalOfOnlyNewBlock':textual,'newFourChangedExpected':{n:meta(v)for n,v in new4.items()},'structuralWAT':validate_wat_new(w,mn),'nativeWorldExecuted':False,'numericBitEqualityNotYetTested':True}
