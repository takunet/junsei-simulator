"""Formal actual-only preparation. Reuse remote build artifact; NO build or generated-code modification."""
from project import *
import os,shutil,subprocess as sp,datetime,zipfile
D=Path(__file__).resolve().parent
jst=lambda:datetime.datetime.now(datetime.timezone(datetime.timedelta(hours=9))).isoformat()
start=jst();approval=json.loads((D/'actual-approval.json').read_bytes());assert approval['approved'] is True
A=Path(os.environ['CARD_ACTUAL_BASE']).resolve();R=Path(os.environ['RUNNER_TEMP']).resolve()/'card29-actual'
assert R.exists()and shutil.disk_usage(R.parent).free>=1073741824+250*1024**2
base=approval['officialCommit'];bt=approval['officialTree'];pt=approval['productTree']
assert base=='35fbd3468ee2c67b9d57418c93f1c0962b9a18c9'==approval['mainObservedBeforeGO']==os.environ['CARD_ACTUAL_BASE_COMMIT']
assert bt=='61a18f45c32810b3736bc9cffef53e71ba92721d' and pt=='0dc4dcb1abd5a7de4c6d3b0a3db6818b7870f0e9'
git=lambda *a:sp.check_output(['git','-C',str(A),*a],timeout=45).decode().strip()
def main():
 r=git('ls-remote','--exit-code','origin','refs/heads/main').splitlines();assert len(r)==1
 x,y=r[0].split('\t');assert y=='refs/heads/main';return x
assert git('rev-parse','HEAD')==base and git('rev-parse','HEAD^{tree}')==bt and main()==base
for k,v in approval['driverSHA'].items():assert h((D/'driver'/k).read_bytes())==v
for k,v in approval['wrapperSHA'].items():assert h((D/k).read_bytes())==v
for k,v in approval['buildEvidenceSHA'].items():assert h((D/k).read_bytes())==v
raw=R/'remote-build-original.zip';assert raw.stat().st_size==11095573 and h(raw.read_bytes())==approval['rawBuildSHA']=='d1594eb378120d64e075c4c7ceb8aa759410a67c201c876fb168f8bb8750b0ea'
E=R/'prior-evidence';assert not E.exists()
with zipfile.ZipFile(raw)as z:
 assert not z.testzip()
 names=set(f.filename for f in z.infolist()if not f.is_dir())
 assert len(names)==21 and all(not n.startswith('/') and all(x not in ('..','.','')for x in n.split('/'))for n in names)
 mf=json.loads(z.read('artifact-manifest.json'))
 assert mf==json.loads((D/'artifact-manifest.json').read_bytes()) and names==set(mf)|{'artifact-manifest.json'}
 for k,v in mf.items():b=z.read(k);assert len(b)==v['bytes']and h(b)==v['sha256']
 z.extractall(E)
for n in ['base-all-blobs.json','projected-all-blobs.json','projection-proof.json','projected-web-manifest.json','build-receipt.json','artifact-manifest.json']:
 assert (D/n).read_bytes()==(E/n).read_bytes()
assert (D/'build-approval.json').read_bytes()==(E/'approval.json').read_bytes()
b=json.loads((E/'base-all-blobs.json').read_bytes());c=json.loads((E/'projected-all-blobs.json').read_bytes());receipt=json.loads((E/'build-receipt.json').read_bytes())
assert len(b)==len(c)==413 and tree(b)==bt and tree(c)==pt
assert receipt['officialCommit']==base==receipt['remoteMainAtStart']==receipt['remoteMainAtFinish'] and receipt['productTree']==pt
actual={}
for entry in sp.check_output(['git','-C',str(A),'ls-tree','-rz','HEAD']).split(b'\0'):
 if entry:
  k,n=entry.decode().split('\t',1);mode,kind,blob=k.split();assert kind=='blob';actual[n]=(mode,blob)
assert actual=={k:(v['mode'],v['blob'])for k,v in b.items()} and {k:meta(A/k)for k in b}==b
delta={k for k in b.keys()|c.keys()if b.get(k)!=c.get(k)};assert len(delta)==12 and sum(b.get(k)==c[k]for k in c)==404
assert {str(f.relative_to(E/'product'))for f in (E/'product').rglob('*')if f.is_file()}==delta&c.keys()
files={k:E/'product'/k if k in delta else A/k for k in c}
assert {k:meta(f)for k,f in files.items()}==c
oldread=lambda n:(A/n).read_bytes();read=lambda n:files[n].read_bytes()
m0,w0=web(oldread);s0,r0path,r0=inverse_web(oldread,m0)
m1,w1=web(read);s1,r1path,r1=inverse_web(read,m1)
assert len(w0)==len(w1)==46
assert h(s0)=='54cde5744d94a55a08882c30e59dbb3b95dac881347ec0983e11d8a35f39f4d7' and len(s0)==40257251
assert h(s1)=='c4d73336f01ea1d1cd640ffaa73b174329144760065c988c8a741b5545a3c9f3' and len(s1)==40743223
assert h(r1)=='61393c79fd174e1c3d510c88abcd483031617398214f47348752b6f7ad46fe58' and len(r1)==7839618
assert h(read('index.html'))=='2b10ff3944c0f13fc8904a3fd14c1bb1653f00e21be281e4224107994491c31a'
projected,removed,pm,ps,pr=project(oldread,read('docs/setouchi-legends/index.html'))
assert all(read(k)==v for k,v in projected.items())and removed==set(b)-set(c) and ps==s1 and pr==r1
reverse,_,om,osingle,ort=project(read,oldread('docs/setouchi-legends/index.html'))
assert all(oldread(k)==v for k,v in reverse.items())and osingle==s0 and ort==r0
# Exact Web directory with all 413 retained leaves; single exact actual embedded distribution
# and source paths for read-only harness. Hard links avoid space-heavy copying of official files.
W=R/'web';S=R/'single';W.mkdir();S.mkdir()
for k,f in files.items():
 out=W/k;out.parent.mkdir(parents=True,exist_ok=True)
 try:os.link(f,out)
 except OSError:shutil.copy2(f,out)
assert {k:meta(W/k)for k in c}==c and len(list(p for p in W.rglob('*')if p.is_file()))==413
# Single contains standalone HTML and the identical non-Web source/static assets; never a Web runtime.
for k in c.keys()-w1:
 out=S/k;out.parent.mkdir(parents=True,exist_ok=True)
 try:os.link(W/k,out)
 except OSError:shutil.copy2(W/k,out)
for k in m1['staticFiles']:
 out=S/k;out.parent.mkdir(parents=True,exist_ok=True)
 try:os.link(W/k,out)
 except OSError:shutil.copy2(W/k,out)
(S/'index.html').write_bytes(s1)
os.link(S/'index.html',S/'junsei-simulator.html')
assert h((S/'index.html').read_bytes())==h((S/'junsei-simulator.html').read_bytes())==h(s1)
assert not (S/'service-worker.js').exists()and not (S/'web-manifest.json').exists()
assert {k:meta(A/k)for k in b}==b and main()==base
Q=R/'raw';Q.mkdir(exist_ok=True)
pre={'startJST':start,'completeJST':jst(),'officialCommit':base,'officialTree':bt,'productTree':pt,'remoteMainAtStartAndEnd':base,'rawBuildArchiveSHA':h(raw.read_bytes()),'rawBuildEntries21':True,'artifactManifest20SHA':True,'all413Exact':True,'unchanged404':True,'changed12':True,'bothWeb46':True,'oldSingleSHA':h(s0),'newSingleSHA':h(s1),'newWebMainSHA':h(read('index.html')),'newRuntimeSHA':h(r1),'roundTripExactBoth':True,'noBuild':True,'browserStarted':False}
(Q/'preflight.json').write_bytes(pretty(pre))
print(json.dumps(pre,ensure_ascii=False))
