"""Read exact official tree and admit only separately frozen dedicated draft diagnostic. UNBOUND cannot execute."""
import hashlib,json,os,subprocess,zipfile,stat,shutil
from pathlib import Path
from datetime import datetime,timezone
H=lambda b:hashlib.sha256(b).hexdigest()
D=Path(__file__).resolve().parent;repo=D.parents[1];base=Path(os.environ['R69_BASE_CHECKOUT']).resolve();tmp=Path(os.environ['RUNNER_TEMP']).resolve();control=tmp/'r69-control';control.mkdir(exist_ok=True)
expected=(D/'expected-main.txt').read_text().strip();ad=json.loads((D/'main-ci-admission.json').read_bytes());ci=ad.get('mainCI') or {};pg=ad.get('pages') or {};http=ad.get('http') or {}
assert ad.get('bound') is True and len(expected)==40 and expected==ad.get('expectedHead') and len(ad.get('expectedTree',''))==40 and isinstance(ad.get('expectedLeaves'),int),'UNBOUND: no preflight/native/browser actual'
assert ci.get('headSha')==expected and ci.get('passed')==ci.get('total')==19 and ci.get('failure')==ci.get('skip')==0 and ci.get('conclusion')=='success' and isinstance(ci.get('workflowRunId'),int) and len(ci.get('proofSHA',''))==64 and ci.get('verifiedJST')
assert pg.get('headSha')==expected and pg.get('passed')==pg.get('total')==3 and pg.get('failure')==pg.get('skip')==0 and pg.get('conclusion')=='success' and isinstance(pg.get('workflowRunId'),int) and len(pg.get('proofSHA',''))==64
assert http.get('headSha')==expected and http.get('exact') is True and http.get('web46')==46 and http.get('rootExact') is True and http.get('reverseExact') is True and len(http.get('proofSHA',''))==64
assert len(ad.get('formalPublicationLibrarySHA',''))==64 and ad.get('formalPublicationLibraryId') and ad.get('independentFormalAdmission') is True
git=lambda folder,*args:subprocess.check_output(['git','-C',str(folder),*args])
def tree(folder):
 out={}
 for raw in git(folder,'ls-tree','-r','-z','HEAD').split(b'\0'):
  if raw:
   meta,name=raw.split(b'\t',1);mode,kind,oid=meta.decode().split();out[name.decode()]={'mode':mode,'type':kind,'sha':oid}
 return out
actualBase=git(base,'rev-parse','HEAD').decode().strip();actualHead=git(repo,'rev-parse','HEAD').decode().strip();baseTree=git(base,'rev-parse','HEAD^{tree}').decode().strip()
parents=[line.split()[1] for line in git(repo,'cat-file','-p','HEAD').decode().split(chr(10)*2,1)[0].splitlines() if line.startswith('parent ')]
assert actualBase==expected==os.environ['R69_EXPECTED_BASE'] and actualHead==os.environ['R69_EXPECTED_HEAD'] and parents==[expected] and baseTree==ad['expectedTree']
b,t=tree(base),tree(repo);assert len(b)==ad['expectedLeaves']
allowed={'.github/workflows/diagnostic-r69r6-native-h-browser.yml',*['diagnostics/r69r6-native-h-browser/'+n for n in ['binder.zip','main-ci-admission.json','expected-main.txt','prepare.py','environment-preflight.sh','requirements.txt','namespace-entry.sh','preflight-smoke.py','pack-artifacts.py','evaluate-result.py','run-isolated.sh','general-readback.mjs','native-interface-raw-readback.mjs','durable-raw-readback.mjs','cooperative-research-readback.mjs']]}
diff={k for k in set(b)|set(t) if b.get(k)!=t.get(k)}
assert diff==allowed and len(t)==len(b)+len(allowed) and all(k not in b and t[k]['type']=='blob' and t[k]['mode']=='100644' for k in diff),'product leaves all identical; dedicated diagnostic additions only'
archive=D/'binder.zip';assert archive.stat().st_size==5436347 and H(archive.read_bytes())=='fe6a58d34bfb356ee75509fb9347be9527291fed3305c97c990beda80b853d15'
dest=tmp/'r69-source';assert not dest.exists()
for p in (tmp,Path('/tmp')):assert shutil.disk_usage(p).free>2**30+600*2**20
with zipfile.ZipFile(archive) as z:
 names=set(z.namelist());assert len(names)==len(z.namelist())==185 and z.testzip() is None
 raw=z.read('freeze-r69.json');assert H(raw)=='029366005bc7b398d2d2ead366df970fe374dd745df977ce582ad58e5c8bd442'
 f=json.loads(raw);assert not f['actual'] and not f['product'] and len(f['files'])==184 and names==set(f['files'])|{'freeze-r69.json'}
 for i in z.infolist():
  assert not i.is_dir() and not stat.S_ISLNK(i.external_attr>>16) and not Path(i.filename).is_absolute() and '..' not in Path(i.filename).parts
  if i.filename in f['files']:
   v=f['files'][i.filename];p=z.read(i);assert len(p)==v['bytes'] and H(p)==v['sha256'],i.filename
 z.extractall(dest)
verification=subprocess.check_output(['python3',str(dest/'verify-r69r6-static.py')],cwd=dest,text=True)
pureVerification=subprocess.check_output(['node',str(dest/'verify-r69r4-pure.mjs')],cwd=dest,text=True);wasmProof=subprocess.check_output(['node',str(dest/'verify-r69r4-wasm-boundary.mjs')],cwd=dest,text=True);gp=D/'general-readback.mjs';assert H(gp.read_bytes())=='e87d9d3d45873b6aa06804e75a43ebb449194c9eaee678dbae9ba1fcde102c59';shutil.copyfile(gp,dest/'general-readback.mjs');assert H((dest/'general-readback.mjs').read_bytes())=='e87d9d3d45873b6aa06804e75a43ebb449194c9eaee678dbae9ba1fcde102c59';rp=D/'native-interface-raw-readback.mjs';assert H(rp.read_bytes())=='c6fa806d483b1eab615dd21068816b5b689d5997f3feb5bc3c31984bd159c5f6';shutil.copyfile(rp,dest/'native-interface-raw-readback.mjs');assert H((dest/'native-interface-raw-readback.mjs').read_bytes())=='c6fa806d483b1eab615dd21068816b5b689d5997f3feb5bc3c31984bd159c5f6';subprocess.run(['node','--check',str(dest/'native-interface-raw-readback.mjs')],check=True);readbackPure=subprocess.check_output(['node',str(dest/'general-readback.mjs'),'--self-test'],cwd=dest,text=True);dp=D/'durable-raw-readback.mjs';assert H(dp.read_bytes())=='638fb27abed0520659bd55581b634b0d3db892f5825b0b62b19d546d49fccc56';shutil.copyfile(dp,dest/'durable-raw-readback.mjs');assert H((dest/'durable-raw-readback.mjs').read_bytes())=='638fb27abed0520659bd55581b634b0d3db892f5825b0b62b19d546d49fccc56';durablePure=subprocess.check_output(['node',str(dest/'durable-raw-readback.mjs'),'--self-test'],cwd=dest,text=True);storePure=subprocess.check_output(['python3','-B',str(dest/'verify-r69r5-store.py')],cwd=dest,text=True);compile((dest/'run-r69-browser.py').read_text(),'run-r69-browser.py','exec');compile((dest/'serve-r69.py').read_text(),'serve-r69.py','exec')
rp6=D/'cooperative-research-readback.mjs';assert H(rp6.read_bytes())=='0dc65ff0a7bac9e0d04be7dda1cd9363cdccc871f6e5d6e169b733b7e9d9c552';shutil.copyfile(rp6,dest/'cooperative-research-readback.mjs');researchPure=subprocess.check_output(['node',str(dest/'cooperative-research-readback.mjs'),'--self-test'],cwd=dest,text=True)
report={'scope':'R69R6 isolated nonmerge diagnostic only; exact q f32 interface source replay and observed output proof, original/R3/core f64 NG retained; #382/#384/#386/#389/#391/#395 NG retained; no product header/SW/publication','base':expected,'head':actualHead,'baseTree':baseTree,'headTree':git(repo,'rev-parse','HEAD^{tree}').decode().strip(),'baseLeaves':len(b),'headLeaves':len(t),'diagnosticOnlyLeaves':sorted(diff),'productDiffCount':0,'archiveSHA':H(archive.read_bytes()),'freezeSHA':H(raw),'mainCIAdmission':ad,'staticVerification':verification,'purePaidNativeInterfaceVerification':pureVerification,'WASMTypeProof':wasmProof,'generalReadbackPure':readbackPure,'durableReadbackPure':durablePure,'durableStorePure':storePure,'cooperativeResearchPure':researchPure,'preparedUTC':datetime.now(timezone.utc).isoformat(timespec='milliseconds')}
(control/'prepare-receipt.json').write_text(json.dumps(report,indent=2)+'\n');print(json.dumps(report))
