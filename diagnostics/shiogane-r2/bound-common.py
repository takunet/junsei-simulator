"""Shared exact input contract for separate approved build-only and actual-browser jobs."""
from project import *
import os,subprocess as sp,shutil
from hashlib import sha256
D=Path(__file__).resolve().parent
BASE='835afe194082e3be0c18b1daf7e528fade90fb58';BT='0cfffc607e56873ae5caad44ab921001918925be';PT='fcf801246c75bae38370b4d69afa21e7d46ba6e9'
JST=lambda:datetime.datetime.now(datetime.timezone(datetime.timedelta(hours=9))).isoformat()
def git(A,*args):return sp.check_output(['git','-C',str(A),*args],timeout=45).decode().strip()
def remote_main(A):
 r=git(A,'ls-remote','--exit-code','origin','refs/heads/main').splitlines()
 assert len(r)==1
 sha,ref=r[0].split('\t');assert ref=='refs/heads/main' and re.fullmatch('[0-9a-f]{40}',sha)
 return sha
def exact_inputs(approval,phase):
 assert approval['phase']==phase and approval['approved'] is True and approval['independentGo'] is True
 assert approval['cardOfficialCI19Confirmed'] is True and approval['cardOfficialPagesConfirmed'] is True
 assert approval['mainObservedBeforeGO']==BASE and approval['baseCommit']==BASE and approval['baseTree']==BT and approval['productTree']==PT
 assert approval.get('approvedAtJST') and approval.get('cardCIActualRun') and approval.get('cardPagesActualRun')
 assert os.environ['SHIOGANE_EXACT_BASE_COMMIT']==BASE
 for n,w in approval['freezeSHAs'].items():
  assert Path(n).name==n and h((D/n).read_bytes())==w,n
 required={'base-all-blobs.json','projected-all-blobs.json','projection-proof.json','projected-web-manifest.json','game_center.js','before-region.txt','after-region.txt','cabinet-only.patch','project.py','exact_common.py','bound-common.py'}
 assert required<=set(approval['freezeSHAs'])
 A=Path(os.environ['SHIOGANE_EXACT_BASE']).resolve()
 assert git(A,'rev-parse','HEAD')==BASE and git(A,'rev-parse','HEAD^{tree}')==BT and remote_main(A)==BASE
 old=json.loads((D/'base-all-blobs.json').read_bytes());new=json.loads((D/'projected-all-blobs.json').read_bytes());proof=json.loads((D/'projection-proof.json').read_bytes())
 assert len(old)==len(new)==413 and tree(old)==BT and tree(new)==PT
 assert proof['baseCommit']==BASE and proof['baseTree']==BT and proof['candidateProjectedTree']==PT
 obs={}
 for q in sp.check_output(['git','-C',str(A),'ls-tree','-rz','HEAD'],timeout=45).split(b'\0'):
  if q:
   a,n=q.decode().split('\t',1);mo,kind,b=a.split();assert kind=='blob';obs[n]=(mo,b)
 assert obs=={n:(r['mode'],r['blob'])for n,r in old.items()}
 assert {n:meta(A/n)for n in old}==old
 read=lambda n:(A/n).read_bytes()
 region0=(D/'before-region.txt').read_bytes();region1=(D/'after-region.txt').read_bytes()
 source=read('src/game_center.js');target=(D/'game_center.js').read_bytes()
 assert one(source,region0,region1)==target and one(target,region1,region0)==source
 assert dm(target)==new['src/game_center.js']
 blobs,rm,m,s,rt=project(read,region0,region1)
 expect=dict(old)
 for n in rm:del expect[n]
 for n,b in blobs.items():expect[n]=dm(b)
 expect['src/game_center.js']=dm(target)
 assert expect==new and pretty(m)==(D/'projected-web-manifest.json').read_bytes()
 m0,n0=web(read);s0,rt0name,rt0=inverse_web(read,m0)
 assert h(s0)==proof['oldStandalone']['sha'] and len(s0)==proof['oldStandalone']['bytes']
 assert h(s)==proof['projectedStandalone']['sha'] and len(s)==proof['projectedStandalone']['bytes']
 assert h(rt0)==proof['runtime']['oldSHA'] and h(rt)==proof['runtime']['newSHA']
 assert m['cardPack']==m0['cardPack'] and len(n0)==46
 return A,old,new,proof,blobs,rm,m,s0,s,rt
