"""Non-product fixture, explicit final approval, no repo mutation, guard raw remains on failure."""
import hashlib,json,os,subprocess,sys
from pathlib import Path
from datetime import datetime,timezone,timedelta
D=Path(__file__).resolve().parent;R=D.parents[1];O=Path(os.environ['RUNNER_TEMP'])/'shiogane-atomic-fixture-guard.json';BASE='6b5dab715a332a49f5a0701e6aeb0707b7105a34';BT='0dc4dcb1abd5a7de4c6d3b0a3db6818b7870f0e9'
JST=lambda:datetime.now(timezone(timedelta(hours=9))).isoformat();h=lambda b:hashlib.sha256(b).hexdigest();git=lambda *a:subprocess.check_output(['git','-C',str(R),*a],timeout=30).decode().strip()
q={'scope':'non-product isolated official clock fixture preflight guard; no game, no paid action','startJST':JST(),'pass':False}
def save():O.write_text(json.dumps(q,indent=2)+'\n')
save()
try:
 a=json.loads((D/'approval.json').read_bytes());assert a['approved'] is True and a['independentGo'] is True and a['mainObservedBeforeGO']==a['baseCommit']==BASE and a['baseTree']==BT and a['approvedAtJST'] and a['fixtureOnly'] is True
 for n,x in a['freezeSHAs'].items():assert h((D/n).read_bytes())==x,n
 assert set(a['freezeSHAs'])=={'atomic-clock.cjs','fixture-runner.cjs','guard.py','fixture.workflow.template.yml','base-all-blobs.json'}
 assert git('rev-parse','HEAD')==os.environ['SHIOGANE_DIAGNOSTIC_HEAD']
 assert git('rev-parse','HEAD^')==BASE and git('rev-parse',BASE+'^{tree}')==BT
 before=git('ls-remote','--heads','https://github.com/takunet/junsei-simulator.git','refs/heads/main').split()[0];assert before==BASE
 rows={}
 for line in subprocess.check_output(['git','-C',str(R),'ls-tree','-rz','HEAD'],timeout=30).split(b'\0'):
  if not line:continue
  meta,p=line.split(b'\t',1);mode,typ,blob=meta.decode().split();assert typ=='blob';rows[p.decode()]={'mode':mode,'blob':blob}
 old=json.loads((D/'base-all-blobs.json').read_bytes());assert len(old)==413 and all(rows[n]=={'mode':x['mode'],'blob':x['blob']}for n,x in old.items());expected={str((D/n).relative_to(R))for n in a['freezeSHAs']}|{str((D/'approval.json').relative_to(R)),'.github/workflows/shiogane-atomic-clock-fixture.yml'};assert set(rows)-set(old)==expected and len(rows)==413+len(expected)
 q.update({'pass':True,'officialMainBefore':before,'officialPathsRetained':len(old),'diagnosticPaths':len(expected),'diagnosticTree':git('rev-parse','HEAD^{tree}'),'head':git('rev-parse','HEAD'),'fixtureOnly':True})
except Exception as e:q['error']=repr(e);raise
finally:q['endJST']=JST();save()
