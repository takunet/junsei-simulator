"""Future CI read-only head/base admission. Explicit binding JSON is intentionally absent."""
import argparse,hashlib,json,os,re,subprocess,tempfile
from pathlib import Path
def need(c,m):
 if not c:raise RuntimeError(m)
def git(p,*a):return subprocess.check_output(['git','-C',str(p),*a])
def tree(p):
 out={}
 for r in git(p,'ls-tree','-r','-z','--full-tree','HEAD').split(b'\0'):
  if not r:continue
  head,path=r.split(b'\t',1);mode,kind,h=head.decode().split();name=path.decode()
  need(kind=='blob' and name not in out,'unexpected official/diagnostic Git entry')
  out[name]={'mode':mode,'gitBlobSHA1':h}
 return out
def validate_fresh_stdout(expected,data):
 need(re.fullmatch(r'[0-9a-f]{40}',expected) is not None,'invalid bound official commit')
 need(data==(expected+'\trefs/heads/main\n').encode('ascii'),'official main no/multiple/mismatched rows; stop')
def fresh_official_main(expected):
 # A new empty HOME and cwd; no credentials, tokens, proxy or Git config inherited.
 with tempfile.TemporaryDirectory(prefix='r70s-fresh-guard-',dir=os.environ['RUNNER_TEMP']) as clean:
  env={'PATH':'/usr/bin:/bin','HOME':clean,'LC_ALL':'C','GIT_CONFIG_NOSYSTEM':'1','GIT_CONFIG_GLOBAL':'/dev/null','GIT_CONFIG_SYSTEM':'/dev/null','GIT_TERMINAL_PROMPT':'0'}
  r=subprocess.run(['/usr/bin/git','-c','credential.helper=','-c','http.extraHeader=','-c','http.followRedirects=false','ls-remote','--exit-code','https://github.com/takunet/junsei-simulator.git','refs/heads/main'],cwd=clean,env=env,capture_output=True,timeout=45,check=False)
  need(r.returncode==0,'official main read failed; stop before acquisition')
  validate_fresh_stdout(expected,r.stdout)
 return expected
def main():
 ap=argparse.ArgumentParser();ap.add_argument('--phase',choices=['acquire-only','build-only'],required=True);ap.add_argument('--head',type=Path,required=True);ap.add_argument('--base',type=Path,required=True);z=ap.parse_args()
 need(os.environ.get('GITHUB_ACTIONS')=='true','actual admission CI-only')
 head=z.head.resolve();base=z.base.resolve();d=head/'diagnostics/r70s-ci';a=json.loads((d/'approved-admission.json').read_text())
 need(a.get('officialBound') is True and a.get('independentGO') is True and a.get('product') is False and a['phase']==z.phase,'missing approved isolated admission')
 ev=json.loads(Path(os.environ['GITHUB_EVENT_PATH']).read_text())['pull_request'];tag='acquire' if z.phase=='acquire-only' else 'build'
 need(ev['draft'] and ev['head']['repo']['full_name']==os.environ['GITHUB_REPOSITORY'] and ev['head']['ref']=='diagnostic/r70s-'+tag and ev['base']['ref']=='diagnostic/r70s-'+tag+'-base','wrong PR scope')
 need(git(head,'rev-parse','HEAD').decode().strip()==ev['head']['sha'],'wrong head')
 need(git(base,'rev-parse','HEAD').decode().strip()==a['officialMain']==ev['base']['sha'],'wrong base')
 need(git(base,'rev-parse','HEAD^{tree}').decode().strip()==a['officialTree'],'wrong official tree')
 bt,ht=tree(base),tree(head);need(len(bt)==a['officialLeafCount'] and all(ht.get(p)==v for p,v in bt.items()),'official product leaf changed')
 added=set(ht)-set(bt);expected=a['addedPayload']
 self_path='diagnostics/r70s-ci/approved-admission.json'
 need(added==set(expected)|{self_path},'unexpected added diagnostic leaf')
 need(all(p.startswith('diagnostics/r70s-ci/') or p==a['singleWorkflowPath'] for p in added),'diagnostic added outside isolated scope')
 for p,x in expected.items():
  need(ht[p]=={k:x[k]for k in ('mode','gitBlobSHA1')},'added Git leaf differs '+p)
  f=head/p;need(f.is_file() and hashlib.sha256(f.read_bytes()).hexdigest()==x['sha256'],'added file SHA differs '+p)
 live=fresh_official_main(a['officialMain']) # repeat immediately before next acquisition step
 print(json.dumps({'freshMainBeforeAcquisition':live,'phase':z.phase,'base':a['officialMain'],'officialTree':a['officialTree'],'officialLeafCount':len(bt),'addedOnly':len(added),'head':ev['head']['sha'],'allProductLeavesEqual':True,'selfHashExternallyBoundByExactHeadRequired':True,'product':False}))
if __name__=='__main__':main()
