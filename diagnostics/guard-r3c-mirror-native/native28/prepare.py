"""Read-only exact four-product reconstruction for a future authorized GH diagnostic.
New ON/OFF are exact sealed actual clean output via 76 source-derived witnesses.
Recreate only old-OFF already sealed exact product in a new runner temp directory.
Do not run locally as part of static self-check.
"""
from pathlib import Path
import json,base64,sys,os,shutil,subprocess,hashlib
from exact_common import h,obj,meta,tree,web,inverse_web,one,stable
D=Path(__file__).resolve().parent;B=Path(os.environ['GITHUB_WORKSPACE'])/'base';T=Path(os.environ['RUNNER_TEMP']);W=T/'guard-r3c-products'
MAIN='214b5829a455bee6fe786fda422f807f45c08986';TREE='7fd9168a2bd9bef29e769016bc5126ac4e4a9938';PROD='9657769d525cbad263f246ea7254c3ccd95018c1'
assert os.environ['GITHUB_ACTIONS']=='true'and os.environ['GUARD_R3C_NATIVE_GO']==MAIN+':'+PROD
assert not W.exists() and shutil.disk_usage(T).free>=2*1024**3;W.mkdir()
j=lambda n:json.loads((D/n).read_bytes());J=lambda x:(json.dumps(x,ensure_ascii=False,indent=2)+'\n').encode();compact=lambda x:json.dumps(x,ensure_ascii=False,separators=(',',':')).encode()
base=j('old-on-map.json');proof=j('prior-four.json');final=j('actual-four.json');assert tree(base)==TREE and len(base)==436 and proof['officialMain']==MAIN and proof['officialTree']==TREE
assert all(proof[k]for k in ['allFourActualCleanIndependent','allFourLocalV0ReadbackExact','all482PerModeExact'])and not proof['actualBrowser']and not proof['publication']
assert subprocess.check_output(['git','-C',str(B),'rev-parse','HEAD']).decode().strip()==MAIN
assert subprocess.check_output(['git','-C',str(B),'rev-parse','HEAD^{tree}']).decode().strip()==TREE
assert all(meta(B/k)==v for k,v in base.items())
test=(B/'scripts/save-cross-tab.cjs').read_bytes();assert h(test)==proof['oldOriginalTestSHA']=='b3f0f24a5f24228d920404fbf561aeac6d08b4eaa25213082ba59224daf2b065'
anchors=j('rebound-source-anchors.json');assert len(anchors)==8 and sum(x['anchors']for x in anchors.values())==98
src0=j('source-on-map436.json');src1=j('source-off-map436.json')
def record(b,m='100644'):return {'mode':m,'blob':obj('blob',b),'sha256':h(b),'bytes':len(b)}
for n,a in anchors.items():
 original=(B/n).read_bytes();ls=original.splitlines(keepends=True)
 for op in reversed(a['edits']):
  x,y=op['oldStart'],op['oldEnd'];o=base64.b64decode(op['oldB64']);v=base64.b64decode(op['newB64']);assert b''.join(ls[x:y])==o;ls[x:y]=v.splitlines(keepends=True)
 b=b''.join(ls);assert record(b)==src0[n]==src1[n]==a['after']
 ls=b.splitlines(keepends=True)
 for op in reversed(a['edits']):
  x,y=op['newStart'],op['newEnd'];o=base64.b64decode(op['oldB64']);v=base64.b64decode(op['newB64']);assert b''.join(ls[x:y])==v;ls[x:y]=o.splitlines(keepends=True)
 assert b''.join(ls)==original
assert src0=={**base,**{n:a['after']for n,a in anchors.items()}}
oldoff=j('old-off-map.json');assert src1=={**oldoff,**{n:a['after']for n,a in anchors.items()}}
assert tree(src0)=='7edc5282ad5c6bec9464a31bede514ad15c91c6e' and tree(src1)=='ff8de2fb7b1050f38a1e1571b0b4a2eeb38f0177'
ops=j('product-ops.json');assert len(ops)==76
def project(blob):
 positions=[]
 for op in ops:
  w=base64.b64decode(op['witness']);pre=base64.b64decode(op['pre']);o=base64.b64decode(op['old']);n=base64.b64decode(op['new'])
  assert blob.count(w)==1;start=blob.index(w)+len(pre);end=start+len(o);assert blob[start:end]==o;positions.append((start,end,o,n))
 positions.sort();assert all(positions[i][1]<=positions[i+1][0]for i in range(len(positions)-1))
 out=blob;delta=0;rev=[]
 for a,b,o,n in positions:rev.append((a+delta,a+delta+len(n),o,n));delta+=len(n)-len(o)
 for a,b,o,n in reversed(positions):out=out[:a]+n+out[b:]
 check=out
 for a,b,o,n in reversed(rev):assert check[a:b]==n;check=check[:a]+o+check[b:]
 assert check==blob;return out
row=lambda b:{'bytes':len(b),'sha256':h(b),'sri':'sha256-'+base64.b64encode(hashlib.sha256(b).digest()).decode()}
rev=lambda g:h(compact({n:v for n,v in g.items()if n!='service-worker.js'}))[:24].encode()
def dest(mode,s):
 d=W/mode;(d/'scripts').mkdir(parents=True);(d/'index.html').write_bytes(s);(d/'scripts/save-cross-tab.cjs').write_bytes(test)
read_on=lambda n:(B/n).read_bytes()
oldnames=set(j('old-on-web46-map.json'));assert len(oldnames)==46
C=T/'guard-r3c-old-off-clean';C.mkdir()
for k,v in base.items():
 p=C/k;p.parent.mkdir(parents=True,exist_ok=True);shutil.copy2(B/k,p);assert meta(p)==v
env=os.environ.copy();env.pop('JUN_FREE_FINANCE_PHASE2_TEST',None);env['JUN_FREE_FINANCE']='0'
for cmd in [['node','src/build.js'],['node','src/build_web.js','--out',str(C/'web-verified')],['node','scripts/verify-web-release.cjs','--offline-only','--committed-dir',str(C/'web-verified')]]:
 subprocess.run(cmd,cwd=C,env=env,check=True,timeout=180)
assert all(meta(C/k)==v for k,v in base.items()if k not in ('index.html','junsei-simulator.html'))
read_off=lambda n:(C/'web-verified'/n).read_bytes()
reports={}
for mode,read,src in [('on',read_on,src0),('off',read_off,src1)]:
 o=j('old-'+mode+'-map.json');n=j('new-'+mode+'-map.json');p0=proof['modes']['old-'+mode];p1=proof['modes']['new-'+mode]
 assert tree(o)==p0['productTree']and tree(n)==p1['productTree']and len(o)==len(n)==436
 m,names=web(read);st,rt,r=inverse_web(read,m);assert len(names)==46
 assert all(record(read(k),o[k]['mode'])==j('old-'+mode+'-web46-map.json')[k]for k in names)
 assert h(st)==p0['standaloneSHA']and h(r)==p0['runtimeSHA']and len(r)==p0['runtimeBytes']
 if mode=='off':
  assert st==(C/'index.html').read_bytes()==(C/'junsei-simulator.html').read_bytes()
  actual={**{k:meta(C/k)for k in base if k not in oldnames},**{k:meta(C/'web-verified'/k)for k in names}};assert actual==o
 else:assert o==base
 dest('old-'+mode,st);newst=project(st);newr=project(r)
 name='assets/jun-web/runtime-'+h(newr)[:20]+'.js';g=m['generated'];I,SW=read('index.html'),read('service-worker.js')
 a=rt.encode()+b'" integrity="'+g[rt]['sri'].encode();b=name.encode()+b'" integrity="'+row(newr)['sri'].encode();I1=one(I,a,b)
 g1={name if k==rt else k:(row(newr)if k==rt else row(I1)if k in ('index.html','junsei-simulator.html')else v)for k,v in g.items()if k!='service-worker.js'}
 SW1=one(one(SW,rt.encode(),name.encode()),rev(g),rev(g1));g1['service-worker.js']=row(SW1)
 m1=dict(m,offlineSha256=h(newst),offlineGitBlobSha1=obj('blob',newst),bytes=len(newst),roundTripSha256=h(newst),generated=g1)
 changed={name:newr,'index.html':I1,'junsei-simulator.html':I1,'service-worker.js':SW1,'web-manifest.json':J(m1)}
 def rd(k):return changed[k]if k in changed else read(k)
 mm,nn=web(rd);ss,rr,bb=inverse_web(rd,mm);assert ss==newst and rr==name and bb==newr and stable(mm)==stable(m)and len(nn)==46
 assert h(newst)==p1['standaloneSHA']and h(newr)==p1['runtimeSHA']and len(newr)==p1['runtimeBytes']<8388608
 assert all(record(rd(k),n[k]['mode'])==j('new-'+mode+'-web46-map.json')[k]for k in nn)
 whole={**{k:v for k,v in src.items()if k not in names},**{k:record(rd(k),n[k]['mode'])for k in nn}};assert whole==n and len([k for k in o.keys()|n.keys()if o.get(k)!=n.get(k)])==14
 dest('prior-'+mode,newst);reports['old-'+mode]={**p0,'exact':True};reports['prior-'+mode]={**p1,'exact':True,'reverse76':True,'wholeStandaloneInverse':True,'source98Exact':True}
 # Rebind the complete previously measured R3c source leaf, not a partial replacement.
 k='src/free-save-gate.js';ob=(D/'prior-free-save-gate.js').read_bytes();nb=(D/'mirror-free-save-gate.js').read_bytes();assert record(ob)==n[k]==src[k]
 st2=one(newst,ob,nb);r2=one(newr,ob,nb);assert one(st2,nb,ob)==newst and one(r2,nb,ob)==newr
 p2=final['modes']['new-'+mode];latest=j('mirror-'+mode+'-map436.json');assert tree(latest)==p2['productTree']and len(latest)==436
 nm2='assets/jun-web/runtime-'+h(r2)[:20]+'.js';I2=one(I1,name.encode()+b'" integrity="'+g1[name]['sri'].encode(),nm2.encode()+b'" integrity="'+row(r2)['sri'].encode())
 g2={nm2 if q==name else q:(row(r2)if q==name else row(I2)if q in ('index.html','junsei-simulator.html')else v)for q,v in g1.items()if q!='service-worker.js'}
 SW2=one(one(SW1,name.encode(),nm2.encode()),rev(g1),rev(g2));g2['service-worker.js']=row(SW2)
 m2=dict(m1,offlineSha256=h(st2),offlineGitBlobSha1=obj('blob',st2),bytes=len(st2),roundTripSha256=h(st2),generated=g2)
 extra={nm2:r2,'index.html':I2,'junsei-simulator.html':I2,'service-worker.js':SW2,'web-manifest.json':J(m2)}
 def rd2(q):return extra[q]if q in extra else rd(q)
 mm2,nn2=web(rd2);ss2,rr2,bb2=inverse_web(rd2,mm2);assert ss2==st2 and rr2==nm2 and bb2==r2 and stable(mm2)==stable(mm)and len(nn2)==46
 assert h(st2)==p2['standaloneSHA']and len(st2)==p2['standaloneBytes']and h(r2)==p2['runtimeSHA']and len(r2)==p2['runtimeBytes']<8388608
 assert all(record(rd2(q),latest[q]['mode'])==j('mirror-'+mode+'-web46.json')[q]for q in nn2)
 whole2={**{q:v for q,v in n.items()if q not in nn},k:record(nb),**{q:record(rd2(q),latest[q]['mode'])for q in nn2}};assert whole2==latest
 assert len([q for q in n.keys()|latest.keys()if n.get(q)!=latest.get(q)])==7 and sum(1 for q in nn&nn2 if rd(q)==rd2(q))==41
 dest('new-'+mode,st2);reports['new-'+mode]={**p2,'exact':True,'reverse76Prior':True,'wholeSourceLeafInverse':True,'wholeStandaloneInverse':True,'source98Plus1Exact':True}
bound={'main':MAIN,'currentTree':TREE,'all4Exact':True,'all2Exact':True,'priorControlExact':True,'modes':reports,'originalTestExact':h(test),'noProductSourceWrites':True}
(W/'bound.json').write_bytes(J(bound));print(json.dumps(bound))
