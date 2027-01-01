"""Exact formal Picker R1, diagnostic-only committed files, small harness and reused authorized R67 blob."""
import hashlib,json,os,subprocess,zipfile,stat,shutil,ast
from pathlib import Path
from datetime import datetime,timezone
H=lambda b:hashlib.sha256(b).hexdigest();D=Path(__file__).resolve().parent;repo=D.parents[1];base=Path(os.environ['FRONT24_BASE_CHECKOUT']).resolve();tmp=Path(os.environ['RUNNER_TEMP']).resolve();control=tmp/'front24-control';control.mkdir(exist_ok=True)
expected=(D/'expected-main.txt').read_text().strip();ad=json.loads((D/'main-ci-admission.json').read_bytes());ci=ad['mainCI'];pg=ad['pages'];http=ad['http']
assert expected=='10059c493de57c91f4e2fc8b56431f9ce53053de' and ad['bound'] is True and ad['independentFormalAdmission'] is True and ad['expectedHead']==expected and ad['expectedTree']=='1712c91d3d2b9b4b46c9647e086ff9da0d65f4a6' and ad['expectedLeaves']==436 and ci['headSha']==pg['headSha']==http['headSha']==expected
assert ci['workflowRunId']==53149020494 and ci['passed']==ci['total']==19 and ci['stepsPassed']==ci['stepsTotal']==209 and ci['failure']==ci['skip']==0 and ci['conclusion']=='success' and ci['proofSHA']=='bbb6559890b4125ccc9b377a58ad795d329b24fa67fb9e56f9a64872c6fdcd91'
assert pg['workflowRunId']==53149019557 and pg['passed']==pg['total']==3 and pg['failure']==pg['skip']==0 and pg['conclusion']=='success' and pg['proofSHA']=='fffbcf1a4db1842857f1ab1ca71efc29bc13196ce957fa4e4849fed39b136aba'
assert http['exact'] and http['web46']==46 and http['rootExact'] and http['reverseExact'] and http['docs']==3 and http['proofSHA']=='c54fb841f9db3397cfbbfdc0eaec52fde147c32d30582a78a0166a147d549c50'
assert ad['formalPublicationLibrarySHA']=='cc6f9feaf69110014a918c8577842f66afd1ec59d0ee919e772ecd2b7bd92a89' and ad['formalPublicationProofSHA']=='2e43e3c7004a5045669658948bdecb654eb9a4ae264486537603c775149e6c65'
git=lambda folder,*args:subprocess.check_output(['git','-C',str(folder),*args])
def tree(folder):
 out={}
 for raw in git(folder,'ls-tree','-r','-z','HEAD').split(b'\0'):
  if raw:
   meta,name=raw.split(b'\t',1);mode,kind,oid=meta.decode().split();out[name.decode()]={'mode':mode,'type':kind,'sha':oid}
 return out
actualBase=git(base,'rev-parse','HEAD').decode().strip();actualHead=git(repo,'rev-parse','HEAD').decode().strip();baseTree=git(base,'rev-parse','HEAD^{tree}').decode().strip();parents=[line.split()[1] for line in git(repo,'cat-file','-p','HEAD').decode().split('\n\n',1)[0].splitlines() if line.startswith('parent ')]
assert actualBase==expected==os.environ['FRONT24_EXPECTED_BASE'] and actualHead==os.environ['FRONT24_EXPECTED_HEAD'] and parents==[expected] and baseTree==ad['expectedTree']
a,t=tree(base),tree(repo);allowed={'.github/workflows/diagnostic-h-front24-ab.yml',*['diagnostics/h-front24-ab/'+n for n in ['harness.zip','r67-original-binder.zip','source-assets-admission.json','expected-main.txt','main-ci-admission.json','prepare.py','requirements.txt','environment-preflight.sh','namespace-entry.sh','preflight-smoke.py','run-isolated.sh','pack-artifacts.py']]}
diff={k for k in set(a)|set(t) if a.get(k)!=t.get(k)};assert len(a)==436 and len(t)==449 and diff==allowed and all(k not in a and t[k]['type']=='blob' and t[k]['mode']=='100644' for k in diff),'all 436 product leaves exact'
h=D/'harness.zip';z=D/'r67-original-binder.zip';srcAd=json.loads((D/'source-assets-admission.json').read_bytes())
assert h.stat().st_size==70927 and H(h.read_bytes())=='dd88cc6e0969604b702a8d017b3f2cc173ffe63f473ca1556edde850bdf739b9'
assert z.stat().st_size==srcAd['archiveBytes']==13061162 and hashlib.file_digest(z.open('rb'),'sha256').hexdigest()==srcAd['archiveSHA']=='995a934cf4c33e261c68c735d5e9751884648dacc2707c27655bf5ad114ba8da' and t['diagnostics/h-front24-ab/r67-original-binder.zip']['sha']==srcAd['archiveGitBlobSHA']=='0fb89c871f23648c9e4742b50a70b1bbfc6705e8'
dest=tmp/'front24-harness';roots=tmp/'front24-source-root';assert not dest.exists() and not roots.exists()
for p in [tmp,Path('/tmp')]:assert shutil.disk_usage(p).free>2**30+600*2**20
def safe(i):return not i.is_dir() and not stat.S_ISLNK(i.external_attr>>16) and not Path(i.filename).is_absolute() and '..' not in Path(i.filename).parts
with zipfile.ZipFile(h) as q:
 assert q.testzip() is None and len(q.namelist())==26 and all(safe(i) for i in q.infolist())
 raw=q.read('freeze.json');assert H(raw)=='7f82c07d751cd6f2903f26b92b43d5bd802de438a0c9fe4dd77ca56aadd8df53';f=json.loads(raw);assert not f['actual'] and not f['product'] and len(f['files'])==25 and set(f['files'])|{'freeze.json'}==set(q.namelist())
 for n,v in f['files'].items():b=q.read(n);assert len(b)==v['bytes'] and H(b)==v['sha256']
 q.extractall(dest)
ref=json.loads((dest/'source-reference.json').read_bytes())
with zipfile.ZipFile(z) as q:
 assert q.testzip() is None and len(q.namelist())==95 and all(safe(i) for i in q.infolist());raw=q.read('freeze-r67.json');assert H(raw)==srcAd['freezeSHA']=='080b6737a886000e148ae9084a4cb271b3902d338cc3a7ff7aab53280183b6cb';f=json.loads(raw)['files']
 assert len(srcAd['selected'])==10
 for n,v in srcAd['selected'].items():
  member=v['archiveMember'];p=roots/n;assert p.resolve().is_relative_to(roots.resolve()) and member in f;assert v['bytes']==f[member]['bytes'] and v['sha256']==f[member]['sha256'];b=q.read(member);assert H(b)==v['sha256'] and len(b)==v['bytes'];p.parent.mkdir(parents=True,exist_ok=True);p.write_bytes(b)
for route,v in ref['routeMap'].items():
 p=(roots if v['base']=='existing-root' else dest)/v['path'];assert p.is_file() and p.stat().st_size==v['bytes'] and hashlib.file_digest(p.open('rb'),'sha256').hexdigest()==v['sha256']
assert ref['exactReplaySourceSHA']=='f78e8d37b81abd7eb18861e1d0ad73c11ab3f69182fa077d8f1f8237c85a8847'
# Host Node is a parser only, not the browser runtime; no installer or npm.
nodeInstalled=(control/'node-installed.txt').read_bytes()
assert nodeInstalled==b'/usr/local/bin/node\nv22.23.5\n','previously observed host executable/version required'
node=Path('/usr/local/bin/node')
assert shutil.which('node')==str(node) and node.is_file() and os.access(node,os.X_OK)
assert subprocess.check_output([str(node),'--version'])==b'v22.23.5\n'
nodeSHA=hashlib.file_digest(node.open('rb'),'sha256').hexdigest()
assert nodeSHA=='2f822d544601dfff107f57d945b649d15c5bf6302595735a6bd9cdc7ee9669bd','previously observed exact host binary hash required'
assert (control/'node-installed-sha256.txt').read_text()==nodeSHA+'  '+str(node)+'\n','host executable changed'
expectedMJS=['H/H32-viewport-sync-renderer.mjs','H/K32-viewport-sync-renderer.mjs','H/O32-viewport-sync-renderer.mjs','H/active-prefix.mjs','H/front24-bound.mjs','H/gl-upload-observer.mjs','H/physical-viewport-sync.mjs','exact-recorded-replay.mjs','main-front24-ab.mjs','timed-evidence.mjs','verify-h32-timed-pure.mjs']
actualMJS=sorted(str(p.relative_to(dest)) for p in dest.rglob('*.mjs'))
assert actualMJS==expectedMJS,'frozen harness parser inventory mismatch'
nodeProof={'scope':'host executable syntax-check only; no JS execution by host Node','executable':str(node),'version':'v22.23.5','binarySHA256':nodeSHA,'expectedMJS':expectedMJS,'shellDownload':False,'checks':[],'passed':False,'actual':False,'product':False}
for name in actualMJS:
 p=dest/name
 q=subprocess.run([str(node),'--check',str(p)],capture_output=True,text=True,timeout=15,check=False)
 nodeProof['checks'].append({'path':name,'sha256':H(p.read_bytes()),'exitCode':q.returncode,'stdout':q.stdout,'stderr':q.stderr})
 (control/'node-syntax-proof.json').write_text(json.dumps(nodeProof,indent=2)+'\n')
 assert q.returncode==0,'host Node syntax check failed'
assert len(nodeProof['checks'])==len(expectedMJS)==11 and hashlib.file_digest(node.open('rb'),'sha256').hexdigest()==nodeSHA
nodeProof['passed']=True
(control/'node-syntax-proof.json').write_text(json.dumps(nodeProof,indent=2)+'\n')
for p in dest.glob('*.py'):ast.parse(p.read_text())
receipt={'scope':'H32 active-prefix isolated display-only exact source, formal Picker R1, reused existing R67 blob, no new native/physics/product','base':expected,'baseTree':baseTree,'head':actualHead,'headTree':git(repo,'rev-parse','HEAD^{tree}').decode().strip(),'baseLeaves':436,'headLeaves':449,'diagnosticOnlyLeaves':sorted(diff),'productDiffCount':0,'admission':ad,'harnessSHA':H(h.read_bytes()),'sourceFreezeSHA':'7f82c07d751cd6f2903f26b92b43d5bd802de438a0c9fe4dd77ca56aadd8df53','reusedArchive':srcAd,'recordedReplaySHA':ref['exactReplaySourceSHA'],'preparedUTC':datetime.now(timezone.utc).isoformat(timespec='milliseconds'),'actual':False,'product':False}
(control/'prepare-receipt.json').write_text(json.dumps(receipt,indent=2)+'\n');print(json.dumps(receipt))
