"""No re-build: recreate exact verified official/candidate standalone bytes from pinned full map and actual build receipt."""
import importlib.util
spec=importlib.util.spec_from_file_location('bound',__file__.replace('prepare-actual.py','bound-common.py'));q=importlib.util.module_from_spec(spec);spec.loader.exec_module(q)
from project import *
import shutil,os
D=Path(__file__).resolve().parent
assert os.environ.get('SHIOGANE_ACTUAL_GO')=='root-approved-cabinet-r2-exact-ab12'
approval=json.loads((D/'actual-approval.json').read_bytes())
assert {'actual-build-receipt.json','actual-build-artifact-manifest.json','prepare-actual.py','run-bound.py','actual.workflow.template.yml','runner.cjs','instrument.cjs','storage.cjs','output-budget.cjs','trace-zstd.cjs','frame-refs.cjs','pack-raw.py','verify-parts.py','material-purity.json','per-run-finance.cjs','same-frame-visual.cjs','legacy-reload-lineage.cjs'}<=set(approval['freezeSHAs'])
assert approval['actualBuildIndependentGo'] is True and type(approval['actualBuildRun'])is int and approval['actualBuildRun']>0 and type(approval['actualBuildArtifact'])is int and approval['actualBuildArtifact']>0
assert re.fullmatch('[0-9a-f]{64}',approval['actualBuildOriginalZipSHA'])
A,old,new,proof,blobs,rm,m,s0,s,rt=q.exact_inputs(approval,'actual-ab12')
receipt=json.loads((D/'actual-build-receipt.json').read_bytes());art=json.loads((D/'actual-build-artifact-manifest.json').read_bytes())
assert receipt['officialCommit']==q.BASE and receipt['officialTree']==q.BT and receipt['productTree']==q.PT
assert receipt['remoteMainAtStart']==q.BASE==receipt['remoteMainAtFinish'] and receipt['all413Exact'] and receipt['allWeb46'] and receipt['unchanged407'] and receipt['card29P1SourceByteExact'] and receipt['originalBaseStillExact'] and receipt['fxIndicatorSourceByteExact']
assert set(receipt['changedPaths'])==set(proof['changedPaths'])
assert receipt['baselineStandaloneSHA']==h(s0)and receipt['baselineStandaloneBytes']==len(s0)
assert receipt['standaloneSHA']==h(s)and receipt['standaloneBytes']==len(s)
assert receipt['runtimeSHA']==h(rt)and receipt['runtimeBytes']==len(rt)
assert receipt['manifestSHA']==h(pretty(m))
assert art['build-receipt.json']=={'bytes':(D/'actual-build-receipt.json').stat().st_size,'sha256':h((D/'actual-build-receipt.json').read_bytes())}
for n in proof['changedPaths']:
 if n in new:
  assert art['product/'+n]=={'bytes':new[n]['bytes'],'sha256':new[n]['sha256']},n
assert q.remote_main(A)==q.BASE
R=Path(os.environ['RUNNER_TEMP']).resolve()/'shiogane-r2-actual';assert not R.exists()and shutil.disk_usage(R.parent).free>=1342177280+250*1024**2
I=R/'input';I.mkdir(parents=True)
(I/'base.html').write_bytes(s0);(I/'candidate.html').write_bytes(s)
assert h((I/'base.html').read_bytes())==receipt['baselineStandaloneSHA'] and h((I/'candidate.html').read_bytes())==receipt['standaloneSHA']
# Exact proof passed directly to unchanged independent observer. No synthetic game state.
(I/'binding.json').write_bytes(pretty(proof))
preflight={'scope':'reconstructed byte-identical actual build-only product; no new build','atJST':q.JST(),'officialCommit':q.BASE,'officialTree':q.BT,'candidateTree':q.PT,'actualBuildRun':approval['actualBuildRun'],'actualBuildArtifact':approval['actualBuildArtifact'],'actualBuildOriginalZipSHA':approval['actualBuildOriginalZipSHA'],'actualBuildReceiptSHA':h((D/'actual-build-receipt.json').read_bytes()),'all413Exact':True,'allWeb46':True,'baselineStandaloneSHA':h(s0),'candidateStandaloneSHA':h(s),'actualBuildBothStandaloneSHAExact':True,'rawOverallCap':160*1024**2,'runnerMetaReserveCap':32*1024}
metaDir=R/'summary';metaDir.mkdir();b=pretty(preflight);assert len(b)<16*1024;(metaDir/'preflight.json').write_bytes(b)
print(json.dumps(preflight,ensure_ascii=False))
