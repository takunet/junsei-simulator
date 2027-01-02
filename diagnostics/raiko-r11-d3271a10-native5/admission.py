"""Future diagnostic admission only. Never invoke from static preparation.
Fresh main is checked before preparing the checkout and again immediately before the browser driver.
"""
from pathlib import Path
import hashlib,json,os,sys,subprocess
ROOT=Path(__file__).resolve().parent
MAIN='d3271a102e5af299964fca2a31aa93a22f686788'
REPO='takunet/junsei-simulator'
BASE_REF='diagnostic/raiko-r11-d3271a10-native5-r4-667-base'
HEAD_REF='diagnostic/raiko-r11-d3271a10-native5-r4-667'
SCOPES=['fixed-390-match3x','fixed-667-match3x','natural-390','natural-667','related']
h=lambda b:hashlib.sha256(b).hexdigest()
def validate(a,event,event_name,scope,pin,attempt,base_ref,head_ref):
 assert str(attempt)=='1' and a['authorizedRunAttempt']==1 and base_ref==BASE_REF and head_ref==HEAD_REF
 assert a['actualScopeAuthorization'] is not False and scope in a['actualScopeAuthorization']
 assert event_name=='pull_request' and event['action']=='opened' and scope in SCOPES and a['actualAdmissionVersion']=='R11-D327-ACTUAL5-v1' and a['independentStaticBinderGO'] is True
 assert a['officialCommit']==MAIN and a['officialTree']=='216c31d65c960d791eb761074185ab8a60c5f75b' and a['productTree']=='7fd9168a2bd9bef29e769016bc5126ac4e4a9938'
 assert a['formalBound'] and a['actual4CleanIndependentGO'] and a['rawBuildVerified'] and a['diagnosticOnly'] and a['noMergeNoPublish']
 p=event['pull_request'];assert p['draft'] is True and p['base']['repo']['full_name']==p['head']['repo']['full_name']==event['repository']['full_name']==REPO
 assert p['base']['ref']==BASE_REF and p['head']['ref']==HEAD_REF and p['base']['sha']==MAIN and len(p['head']['sha'])==40 and all(c in '0123456789abcdef' for c in p['head']['sha'])
def main():
 import argparse
 p=argparse.ArgumentParser();p.add_argument('--phase',required=True,choices=['pre-check','before-driver']);p.add_argument('--scope',required=True);p.add_argument('--approval',type=Path,required=True);p.add_argument('--pin',required=True);p.add_argument('--base-checkout',type=Path);p.add_argument('--diag-checkout',type=Path);a=p.parse_args()
 assert a.approval.name=='approval.json' and h(a.approval.read_bytes())==a.pin
 approval=json.loads(a.approval.read_bytes());event=json.loads(Path(os.environ['GITHUB_EVENT_PATH']).read_bytes())
 validate(approval,event,os.environ['GITHUB_EVENT_NAME'],a.scope,a.pin,os.environ['GITHUB_RUN_ATTEMPT'],os.environ['GITHUB_BASE_REF'],os.environ['GITHUB_HEAD_REF'])
 for n,sha in approval['pins'].items():
  f=(a.approval.parent/n).resolve();assert f.is_relative_to(a.approval.parent.resolve()) and h(f.read_bytes())==sha
 # Guard 1 and guard 2 both independently read live official main, not cached ref.
 x=subprocess.run(['git','ls-remote','--exit-code','https://github.com/'+REPO+'.git','refs/heads/main'],check=True,capture_output=True,text=True)
 assert x.stdout.split()==[MAIN,'refs/heads/main'],'official main changed; stop and rebind'
 if a.phase=='before-driver':
  assert a.base_checkout and a.diag_checkout
  for d,s in [(a.base_checkout,MAIN),(a.diag_checkout,event['pull_request']['head']['sha'])]:
   assert subprocess.run(['git','rev-parse','HEAD'],cwd=d,capture_output=True,text=True,check=True).stdout.strip()==s
 print(json.dumps({'phase':a.phase,'scope':a.scope,'officialMain':MAIN,'exact':True,'actualAuthorizationConfirmed':True}))
if __name__=='__main__':main()

