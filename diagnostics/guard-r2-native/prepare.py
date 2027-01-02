"""Reconstruct exact old/new normal+light products from user-authorized existing checkout.
New actual pinned product is not rebuilt: three exact reversible anchors transform old products.
Old-off is rebuilt in an isolated checkout copy only to recover its already verified exact bytes.
"""
from pathlib import Path
import json,hashlib,base64,sys,os,shutil,subprocess,datetime
from exact_common import h,obj,meta,tree,web,inverse_web,one,stable
D=Path(__file__).resolve().parent;B=Path(os.environ['GITHUB_WORKSPACE'])/'base';T=Path(os.environ['RUNNER_TEMP']);W=T/'guard-r2-products'
MAIN='d3271a102e5af299964fca2a31aa93a22f686788';BASE='216c31d65c960d791eb761074185ab8a60c5f75b';SRC='d69fdf3cdf1906a84e2e46fc96d56be9f404b227'
assert os.environ['GITHUB_ACTIONS']=='true'and os.environ['GUARD_R2_NATIVE_GO']==MAIN+':852f61bae18a3b407b85892fe4f8ab8c2d75da21'
assert not W.exists() and shutil.disk_usage(T).free>=2*1024**3;W.mkdir()
j=lambda n:json.loads((D/n).read_bytes());J=lambda x:(json.dumps(x,ensure_ascii=False,indent=2)+'\n').encode();compact=lambda x:json.dumps(x,ensure_ascii=False,separators=(',',':')).encode()
base=j('old-on-map.json');src=j('source-only-map.json');proof=j('actual-four-proof.json');assert tree(base)==BASE and tree(src)==SRC and len(base)==len(src)==436
assert subprocess.check_output(['git','-C',str(B),'rev-parse','HEAD']).decode().strip()==MAIN
assert subprocess.check_output(['git','-C',str(B),'rev-parse','HEAD^{tree}']).decode().strip()==BASE
assert all(meta(B/k)==v for k,v in base.items())
assert all(proof[k]for k in ['allFourActualLocalCleanIndependent','bothNewLibraryV0Readback','sameShared41','sourceOutsideThreeAnchorsExact']) and not proof['actualBrowser'] and not proof['publication']
anchors=j('anchors.json');ops=[(q['old'].encode(),q['new'].encode())for q in [anchors['core'],*anchors['ferry']]]
def apply(b,lo):
 for a,x in lo:b=one(b,a,x)
 return b
undo=lambda b:apply(b,[(x,a)for a,x in reversed(ops)])
row=lambda b:{'bytes':len(b),'sha256':h(b),'sri':'sha256-'+base64.b64encode(hashlib.sha256(b).digest()).decode()}
rev=lambda g:h(compact({n:v for n,v in g.items()if n!='service-worker.js'}))[:24].encode()
record=lambda b,m='100644':{'mode':m,'blob':obj('blob',b),'sha256':h(b),'bytes':len(b)}
core0=(B/'src/pachinko_base.html').read_bytes();ferry0=(B/'src/onomichi_ferry.js').read_bytes()
core1=apply(core0,ops[:1]);ferry1=apply(ferry0,ops[1:]);assert apply(core1,[(ops[0][1],ops[0][0])])==core0
assert apply(ferry1,[(b,a)for a,b in reversed(ops[1:])])==ferry0
assert record(core1)==src['src/pachinko_base.html']and record(ferry1)==src['src/onomichi_ferry.js']
assert src=={**base,'src/pachinko_base.html':record(core1),'src/onomichi_ferry.js':record(ferry1)}
test=(B/'scripts/save-cross-tab.cjs').read_bytes();assert h(test)=='b3f0f24a5f24228d920404fbf561aeac6d08b4eaa25213082ba59224daf2b065'
def dest(mode,s):
 d=W/mode;(d/'scripts').mkdir(parents=True);(d/'index.html').write_bytes(s);(d/'scripts/save-cross-tab.cjs').write_bytes(test)
def read_old_on(n):return (B/n).read_bytes()
old_web0=set(j('old-on-web46-map.json'))
# Actual old normal product is the current official checkout. Older light variant was
# previously independently built and sealed; re-create it with the existing builder.
C=T/'guard-r2-old-off-clean';C.mkdir()
for k,v in base.items():
 p=C/k;p.parent.mkdir(parents=True,exist_ok=True);shutil.copy2(B/k,p);assert meta(p)==v
env=os.environ.copy();env.pop('JUN_FREE_FINANCE_PHASE2_TEST',None);env['JUN_FREE_FINANCE']='0'
for cmd in [['node','src/build.js'],['node','src/build_web.js','--out',str(C/'web-verified')],['node','scripts/verify-web-release.cjs','--offline-only','--committed-dir',str(C/'web-verified')]]:
 subprocess.run(cmd,cwd=C,env=env,check=True,timeout=180)
oldoff=j('old-off-map.json');assert all(meta(C/k)==v for k,v in base.items() if k not in ('index.html','junsei-simulator.html'))
read_old_off=lambda n:(C/'web-verified'/n).read_bytes()
reports={}
for mode,read in [('on',read_old_on),('off',read_old_off)]:
 o=j('old-'+mode+'-map.json');n=j('new-'+mode+'-map.json');assert len(o)==len(n)==436
 p0=proof['modes']['old-'+mode];p1=proof['modes']['new-'+mode];assert tree(o)==p0['productTree']and tree(n)==p1['productTree']
 m,names=web(read);single,rt,rb=inverse_web(read,m);assert len(names)==46 and {k:h(read(k))for k in names}==p0['web46SHA']
 assert h(single)==p0['standaloneSHA'] and h(rb)==p0['runtimeSHA']
 if mode=='off':
  assert single==(C/'index.html').read_bytes()==(C/'junsei-simulator.html').read_bytes()
  old_actual={**{k:meta(C/k)for k in base if k not in old_web0},**{k:meta(C/'web-verified'/k)for k in names}}
  assert old_actual==o
 else:assert o==base
 dest('old-'+mode,single)
 s1=apply(single,ops);r1=apply(rb,ops);assert undo(s1)==single and undo(r1)==rb
 name='assets/jun-web/runtime-'+h(r1)[:20]+'.js';g=m['generated'];I,SW=read('index.html'),read('service-worker.js')
 a=rt.encode()+b'" integrity="'+g[rt]['sri'].encode();b=name.encode()+b'" integrity="'+row(r1)['sri'].encode();I1=one(I,a,b)
 g1={name if k==rt else k:(row(r1)if k==rt else row(I1)if k in ('index.html','junsei-simulator.html')else v)for k,v in g.items()if k!='service-worker.js'}
 SW1=one(one(SW,rt.encode(),name.encode()),rev(g),rev(g1));g1['service-worker.js']=row(SW1)
 m1=dict(m,offlineSha256=h(s1),offlineGitBlobSha1=obj('blob',s1),bytes=len(s1),roundTripSha256=h(s1),generated=g1)
 changed={name:r1,'index.html':I1,'junsei-simulator.html':I1,'service-worker.js':SW1,'web-manifest.json':J(m1)}
 def rd(k):return changed[k]if k in changed else read(k)
 mm,nn=web(rd);ss,rr,bb=inverse_web(rd,mm);assert ss==s1 and rr==name and bb==r1 and stable(mm)==stable(m) and len(nn)==46
 assert h(s1)==p1['standaloneSHA']and h(r1)==p1['runtimeSHA']and len(r1)==p1['runtimeBytes']<=8388608
 assert {k:h(rd(k))for k in nn}==p1['web46SHA']
 whole={**{k:v for k,v in src.items() if k not in old_web0},**{k:record(rd(k),n[k]['mode'])for k in nn}};assert whole==n
 assert sorted(k for k in set(o)|set(n)if o.get(k)!=n.get(k))==p1['onlyUnion8']
 dest('new-'+mode,s1)
 reports['old-'+mode]={**p0,'readExact':True};reports['new-'+mode]={**p1,'readExact':True,'threeExactAnchors':True,'all436Exact':True,'allWeb46Exact':True,'wholeStandalone':True}
bound={'main':MAIN,'currentTree':BASE,'sourceOnlyTree':SRC,'all4Exact':True,'modes':reports,'guardR2ActualLocalCleanRebound':True,'noSourceChangedOnGitHub':True,'originalTestExact':h(test)}
(W/'bound.json').write_bytes(J(bound));print(json.dumps(bound))
