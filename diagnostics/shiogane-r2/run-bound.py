"""Exactly one AB12 runner under real time/cap; no replay, no retries, main pinned through finish."""
import pathlib,subprocess as sp,time,os,signal,json,hashlib,datetime
D=pathlib.Path(__file__).resolve().parent
R=pathlib.Path(os.environ['RUNNER_TEMP']).resolve()/'shiogane-r2-actual';I=R/'input';Q=R/'raw';M=R/'summary'
BASE='b75c09b5334a4c2f33ac8242a4cec33d93cfbdab';PT='81a95f58a5da269ed344220007f5fa03da173b2b'
assert os.environ.get('SHIOGANE_ACTUAL_GO')=='root-approved-cabinet-r2-exact-ab12'
pre=json.loads((M/'preflight.json').read_bytes());assert pre['officialCommit']==BASE and pre['candidateTree']==PT and pre['actualBuildBothStandaloneSHAExact'] and not Q.exists()
A=pathlib.Path(os.environ['SHIOGANE_EXACT_BASE']).resolve()
def main():
 rows=sp.check_output(['git','-C',str(A),'ls-remote','--exit-code','origin','refs/heads/main'],timeout=45).decode().strip().splitlines()
 assert len(rows)==1;sha,ref=rows[0].split('\t');assert ref=='refs/heads/main';return sha
assert main()==BASE
sha=lambda f:hashlib.sha256(f.read_bytes()).hexdigest()
assert sha(I/'base.html')==pre['baselineStandaloneSHA'] and sha(I/'candidate.html')==pre['candidateStandaloneSHA']
jst=lambda:datetime.datetime.now(datetime.timezone(datetime.timedelta(hours=9))).isoformat()
start=jst();t0=time.monotonic();reason=None
child=sp.Popen(['node',str(D/'runner.cjs'),str(I/'base.html'),str(I/'candidate.html'),str(Q),str(I/'binding.json')],start_new_session=True)
cap=160*1024**2
def measure():
 files={str(f.relative_to(Q)):f.stat().st_size for f in Q.rglob('*')if f.is_file()}
 return sum(files.values()),len(files)
while child.poll()is None:
 used,count=measure()
 # The runner reserves 64KiB and bounds its emergency ticket to 16KiB;
 # meta files are bounded to 32KiB combined, still within 160MiB.
 if used>cap-32*1024 or time.monotonic()-t0>420:
  reason='raw-cap'if used>cap-32*1024 else 'wall-cap';os.killpg(child.pid,signal.SIGTERM)
  try:child.wait(timeout=5)
  except sp.TimeoutExpired:os.killpg(child.pid,signal.SIGKILL);child.wait()
  break
 time.sleep(.75)
used,count=measure();endMain=main();receiptFile=Q/'receipt.json'
receipt=json.loads(receiptFile.read_bytes())if receiptFile.exists()else {}
emergency=(Q/'emergency-ng.json').exists()
result={'startJST':start,'endJST':jst(),'runnerExit':child.returncode,'termination':reason,'officialCommit':BASE,'officialMainAtFinish':endMain,'candidateTree':PT,'rawBytes':used,'rawFiles':count,'receiptSHA':sha(receiptFile)if receiptFile.exists()else None,'emergencyNG':emergency,'ordinary':len(receipt.get('ordinary',[])),'paid':len(receipt.get('sessions',[])),'pairs':len(receipt.get('comparisons',[])),'pass':False,'naturalObservationStatus':receipt.get('naturalObservationStatus'),'naturalByVersion':receipt.get('naturalByVersion')}
result['pass']=child.returncode==0 and reason is None and endMain==BASE and not emergency and receipt.get('stage')=='pass'and result['ordinary']==0 and result['paid']==3 and result['pairs']==0 and all(x['status']=='pass'for x in receipt['ordinary']+receipt['sessions']+receipt['comparisons']) and receipt.get('outputBytes')==used
b=(json.dumps(result,indent=2)+'\n').encode();assert len(b)+(M/'preflight.json').stat().st_size<=32*1024
assert used+len(b)+(M/'preflight.json').stat().st_size<=cap
(M/'actual-summary.json').write_bytes(b);print(json.dumps(result,ensure_ascii=False))
if not result['pass']:raise SystemExit(1)
