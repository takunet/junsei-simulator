"""Run frozen 12-case original driver once, with no replay/retries/renormalization; raw output cap."""
import os,time,subprocess as sp,signal,datetime,json,hashlib
from pathlib import Path
D=Path(__file__).resolve().parent
R=Path(os.environ['RUNNER_TEMP']).resolve()/'card29-actual';Q=R/'raw'
assert os.environ.get('CARD_ACTUAL_GO')=='parent-approved-card29-exact-12'
assert (Q/'preflight.json').is_file() and json.loads((Q/'preflight.json').read_bytes())['productTree']=='0dc4dcb1abd5a7de4c6d3b0a3db6818b7870f0e9'
A=Path(os.environ['CARD_ACTUAL_BASE']).resolve();base='35fbd3468ee2c67b9d57418c93f1c0962b9a18c9'
def main():
 r=sp.check_output(['git','-C',str(A),'ls-remote','--exit-code','origin','refs/heads/main'],timeout=45).decode().strip().splitlines();assert len(r)==1
 sha,ref=r[0].split('\t');assert ref=='refs/heads/main';return sha
assert main()==base
jst=lambda:datetime.datetime.now(datetime.timezone(datetime.timedelta(hours=9))).isoformat()
limits={'totalBytes':32*1024**2,'individualBytes':8*1024**2,'wallSeconds':3000,'caseSeconds':240}
def measure():
 sizes={str(f.relative_to(Q)):f.stat().st_size for f in Q.rglob('*')if f.is_file()}
 return dict(total=sum(sizes.values()),largest=max(sizes.values(),default=0),files=len(sizes),sizes=sizes)
def too_big(m):return m['total']>limits['totalBytes'] or m['largest']>limits['individualBytes']
env=os.environ.copy();env.update(CARD_WEB=str(R/'web'),CARD_SINGLE=str(R/'single'),CARD_WEB_SHA='2b10ff3944c0f13fc8904a3fd14c1bb1653f00e21be281e4224107994491c31a',CARD_SINGLE_SHA='c4d73336f01ea1d1cd640ffaa73b174329144760065c988c8a741b5545a3c9f3',QA_DIR=str(Q))
start=jst();t0=time.monotonic();reason=None;child=sp.Popen(['bash',str(D/'driver/run.sh')],env=env,start_new_session=True)
while child.poll() is None:
 m=measure()
 if too_big(m) or time.monotonic()-t0>limits['wallSeconds']:
  reason='raw-output-cap'if too_big(m)else'wall-time-cap';os.killpg(child.pid,signal.SIGTERM)
  try:child.wait(timeout=10)
  except sp.TimeoutExpired:os.killpg(child.pid,signal.SIGKILL);child.wait()
  break
 time.sleep(.8)
exit_code=child.returncode
m=measure();actual_main=main()
summary={'startJST':start,'endJST':jst(),'runnerExit':exit_code,'limits':limits,'measurements':m,'termination':reason,'officialMainAtFinish':actual_main,'officialBase':base,'productTree':'0dc4dcb1abd5a7de4c6d3b0a3db6818b7870f0e9','rawUntruncated':reason is None and not too_big(m),'pass':False}
if (Q/'exit-summary.json').is_file():summary['cases']=json.loads((Q/'exit-summary.json').read_bytes())
rows=summary.get('cases',[])
expected=['natural-web-320','natural-web-390','natural-web-1365','natural-single-320','natural-single-390','natural-single-1365','fixed-web-390','fixed-single-390','transition-web','transition-single','pack-sw-missing-second-cache-part','pack-sw-same-length-corrupt-second-cache-part']
summary['pass']=exit_code==0 and reason is None and not too_big(m) and actual_main==base and [r.get('name')for r in rows]==expected and all(r.get('exit')==0 and r.get('pass') is True for r in rows)
(R/'summary').mkdir(exist_ok=True)
(R/'summary'/'actual-summary.json').write_text(json.dumps(summary,indent=2)+'\n')
print(json.dumps(summary,ensure_ascii=False))
if not summary['pass']:raise SystemExit(1)
