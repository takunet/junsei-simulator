"""Separately approved build-only of the 2D material on exact *official* FX indicators. No browser or Git write. Existing checkout only; no new dependencies."""
import pathlib,subprocess as sp,json,hashlib,os,time,datetime,shutil
from project import *
D=pathlib.Path(__file__).resolve().parent
A=pathlib.Path(os.environ['SHIOGANE_EXACT_BASE']).resolve();ago=json.loads((D/'after-fx-build-approval.json').read_bytes())
assert os.environ.get('SHIOGANE_BUILD_GO')=='root-approved-material-after-fx-build-only'
assert ago['approved'] is True and ago['independentGo'] is True and ago['phase']=='after-fx-build-only'
assert all(ago[k] is True for k in ['mainCI19Confirmed','pages3Confirmed','publicHTTPS46Confirmed','oldInverseConfirmed'])
baseCommit=ago['baseCommit'];baseTree=ago['baseTree'];FX='0cfffc607e56873ae5caad44ab921001918925be'
assert re.fullmatch('[0-9a-f]{40}',baseCommit)and baseCommit!='6b5dab715a332a49f5a0701e6aeb0707b7105a34' and baseTree==FX
assert ago['mainObservedBeforeGO']==baseCommit==os.environ['SHIOGANE_EXACT_BASE_COMMIT'] and type(ago['mainCIActualRun']) is int and type(ago['pagesActualRun']) is int and ago['approvedAtJST']
must={'project.py','exact_common.py','before-region.txt','after-region.txt','game_center.js','material-purity.json','cabinet-only.patch','fx-all-blobs.json','fx-web-manifest.json','after-fx-partial-proof.json','partial-projected-all-blobs.json','after-fx-build-only.py','after-fx-build.workflow.template.yml'};assert set(ago['freezeSHAs'])==must
for n,d in ago['freezeSHAs'].items():assert pathlib.Path(n).name==n and h((D/n).read_bytes())==d,n
jst=lambda:datetime.datetime.now(datetime.timezone(datetime.timedelta(hours=9))).isoformat()
git=lambda *args:sp.check_output(['git','-C',str(A),*args],timeout=45).decode().strip()
remote=lambda:git('ls-remote','--exit-code','origin','refs/heads/main').split('\t')[0]
start=jst();assert git('rev-parse','HEAD')==remote()==baseCommit and git('rev-parse','HEAD^{tree}')==baseTree
old=json.loads((D/'fx-all-blobs.json').read_bytes());partial=json.loads((D/'partial-projected-all-blobs.json').read_bytes());pre=json.loads((D/'after-fx-partial-proof.json').read_bytes());assert len(old)==len(partial)==413 and tree(old)==FX and h((D/'fx-all-blobs.json').read_bytes())==pre['base413MapSHA256']
observed={}
for q in sp.check_output(['git','-C',str(A),'ls-tree','-rz','HEAD'],timeout=45).split(b'\0'):
 if q:
  a,n=q.decode().split('\t',1);mo,kind,b=a.split();assert kind=='blob';observed[n]=(mo,b)
assert observed=={n:(r['mode'],r['blob'])for n,r in old.items()}
assert {n:meta(A/n)for n in old}==old
read=lambda n:(A/n).read_bytes()
assert read('web-manifest.json')==(D/'fx-web-manifest.json').read_bytes()
before=(D/'before-region.txt').read_bytes();after=(D/'after-region.txt').read_bytes();target=(D/'game_center.js').read_bytes()
purity=json.loads((D/'material-purity.json').read_bytes());assert purity['canonicalMatch'] and purity['beforeSourceSHA']==h(read('src/game_center.js')) and purity['afterSourceSHA']==h(target)
assert one(read('src/game_center.js'),before,after)==target and one(target,after,before)==read('src/game_center.js')
m0,n0=web(read);s0,rtold,rt0=inverse_web(read,m0)
blobs,rm,m,s,rt=project(read,before,after);assert rm=={pre['removedRuntime']} and h(rt)==pre['newRuntimeSHA256'] and len(rt)==pre['newRuntimeBytes'] and len(s)==pre['expectedStandaloneBytes']
assert all(m[k]==m0[k]for k in ['resourceCounts','staticFiles','cardPack']);assert m['generated']==pre['expectedGenerated']
new=dict(old)
for n in rm:del new[n]
for n,b in blobs.items():new[n]=dm(b)
new['src/game_center.js']=dm(target)
assert new.keys()==partial.keys() and all(new[k]==v for k,v in partial.items()if v is not None) and len(new)==413
for n,v in pre['metadataUnaffected'].items():assert new[n]==old[n]==v
assert new['src/rpg_styles.css']==old['src/rpg_styles.css'] and new['src/pachinko_base.html']==old['src/pachinko_base.html'];candidateTree=tree(new);delta={k for k in old.keys()|new.keys()if old.get(k)!=new.get(k)}
assert len(delta)==7 and sum(old.get(k)==v for k,v in new.items())==407 and set(delta)==set(blobs)|rm|{'src/game_center.js'}
assert remote()==baseCommit
R=pathlib.Path(os.environ['RUNNER_TEMP']).resolve()/'shiogane-after-fx-build';assert not R.exists() and shutil.disk_usage(R.parent).free>=2**30+400*1024**2
C0=R/'baseline';C=R/'offline';W=R/'web';E=R/'evidence';E.mkdir(parents=True)
def cp(a,b):b.parent.mkdir(parents=True,exist_ok=True);shutil.copy2(a,b)
for n in old:cp(A/n,C0/n);cp(A/n,C/n)
cp(D/'game_center.js',C/'src/game_center.js')
def run(c,args,name):
 env=os.environ.copy();env.pop('JUN_FREE_FINANCE_PHASE2_TEST',None);env.pop('JUN_FREE_FINANCE',None)
 with(E/name).open('w')as log:sp.run(args,cwd=c,stdout=log,stderr=sp.STDOUT,env=env,timeout=180,check=True)
run(C0,['node','src/build.js'],'base-build.log');run(C0,['node','scripts/verify.js'],'base-verify.log')
assert (C0/'index.html').read_bytes()==(C0/'junsei-simulator.html').read_bytes()==s0
run(C,['node','src/build.js'],'candidate-build.log');run(C,['node','scripts/verify.js'],'candidate-verify.log')
run(C,['node','docs/setouchi-legends/ledger.test.cjs'],'card-ledger-regression.log')
run(C,['node','src/build_web.js','--out',str(W)],'candidate-web.log')
run(C,['node','scripts/verify-web-release.cjs','--offline-only','--committed-dir',str(W)],'candidate-web-verify.log')
m1,nweb=web(lambda n:(W/n).read_bytes());ss,rr,rrb=inverse_web(lambda n:(W/n).read_bytes(),m1)
assert ss==s==(C/'index.html').read_bytes()==(C/'junsei-simulator.html').read_bytes()and rrb==rt and len(nweb)==len(n0)==46
assert (W/'web-manifest.json').read_bytes()==pretty(m)
actual={n:meta((W if n in nweb else C)/n)for n in new};assert actual==new and tree(actual)==candidateTree
assert all(not(W/n).exists()for n in rm)and old=={n:meta(A/n)for n in old} and remote()==baseCommit
for n in delta:
 if n in actual:cp((W if n in nweb else C)/n,E/'product'/n)
proof={'scope':'actual official after-FX exact 2D material-only, complete source+web inverse verified before independent actual build','baseCommit':baseCommit,'baseTree':baseTree,'candidateProjectedTree':candidateTree,'files':413,'allActualInputBytesRehashed':True,'officialMergedAll413ModeBlobBytesExact':True,'sourceChangeOnly':'src/game_center.js','unchanged407':True,'sourceInverseExact':True,'allWeb46InverseExact':True,'cardPack29Unchanged':True,'financeP1Unchanged':True,'financeIndicatorsPreservedSource':True,'oldStandalone':{'sha':h(s0),'bytes':len(s0)},'projectedStandalone':{'sha':h(s),'bytes':len(s),'inverseExact':True},'runtime':{'oldSHA':h(rt0),'newSHA':h(rt),'bytes':len(rt),'headroom':8*2**20-len(rt),'inverseExact':True},'changedPaths':{n:{'old':old.get(n),'new':new.get(n)} for n in sorted(delta)}}
for name,val in {'base-all-blobs.json':old,'projected-all-blobs.json':new,'projection-proof.json':proof,'projected-web-manifest.json':m}.items():(E/name).write_bytes(pretty(val))
for n in ['after-fx-build-approval.json','after-fx-partial-proof.json','material-purity.json']:cp(D/n,E/n)
r={'scope':'actual official isolated build-only, FX indicator sources untouched; no browser/product Git writes','startJST':start,'endJST':jst(),'officialCommit':baseCommit,'officialTree':baseTree,'remoteMainAtStart':baseCommit,'remoteMainAtFinish':baseCommit,'productTree':candidateTree,'all413Exact':True,'unchanged407':True,'changedPaths':sorted(delta),'allWeb46':True,'card29P1SourceByteExact':True,'fxIndicatorSourceByteExact':True,'baselineStandaloneSHA':h(s0),'baselineStandaloneBytes':len(s0),'standaloneSHA':h(s),'standaloneBytes':len(s),'runtimeSHA':h(rt),'runtimeBytes':len(rt),'manifestSHA':h((W/'web-manifest.json').read_bytes()),'originalBaseStillExact':True}
(E/'build-receipt.json').write_bytes(pretty(r));(E/'artifact-manifest.json').write_bytes(pretty({str(f.relative_to(E)):{'bytes':f.stat().st_size,'sha256':h(f.read_bytes())}for f in E.rglob('*')if f.is_file()}));assert sum(f.stat().st_size for f in E.rglob('*')if f.is_file())<32*1024**2
print(json.dumps(r,ensure_ascii=False))
