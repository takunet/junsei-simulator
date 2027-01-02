"""Future exact artifact-only prep: no browser, no rebuild; source/Web tree verified.
Use actual committed old/new roots and exact OFF five unique Web assets from the pinned compact.
Do not start until external separate scope GO and admission.py pre-check are satisfied.
"""
from pathlib import Path
from exact_common import web,inverse_web,tree,h
import argparse,json,shutil,os,subprocess
D=Path(__file__).resolve().parent
MAIN='d3271a102e5af299964fca2a31aa93a22f686788'
def J(p):return json.loads(p.read_bytes())
def B(o):return (json.dumps(o,ensure_ascii=False,indent=2)+'\n').encode()
def meta(p):
 from exact_common import meta as m
 assert p.is_file()and not p.is_symlink();return m(p)
def main():
 p=argparse.ArgumentParser();p.add_argument('--base',type=Path,required=True);p.add_argument('--next',type=Path,required=True);p.add_argument('--off-unique',type=Path,required=True);p.add_argument('--layout',type=Path,required=True);p.add_argument('--raw-dir',type=Path,required=True);p.add_argument('--approval',type=Path,required=True);p.add_argument('--scope',required=True);a=p.parse_args()
 assert a.approval.name=='approval.json';ap=J(a.approval);assert ap['actualAdmissionVersion']=='R11-D327-ACTUAL5-v1' and a.scope in ap['actualScopeAuthorization'] and ap['independentStaticBinderGO']
 assert os.environ['GITHUB_RUN_ATTEMPT']=='1' and ap['authorizedRunAttempt']==1
 assert ap['officialCommit']==MAIN and ap['officialTree']=='216c31d65c960d791eb761074185ab8a60c5f75b';assert ap['productTree']=='7fd9168a2bd9bef29e769016bc5126ac4e4a9938'
 assert subprocess.run(['git','rev-parse','HEAD'],cwd=a.base,check=True,capture_output=True,text=True).stdout.strip()==MAIN
 assert subprocess.run(['git','rev-parse','HEAD'],cwd=a.next,check=True,capture_output=True,text=True).stdout.strip()==J(Path(os.environ['GITHUB_EVENT_PATH']))['pull_request']['head']['sha']
 maps={m:J(D/'maps'/(m+'.json'))for m in ('old-on','new-on','new-off')};assert tree(maps['old-on'])==ap['officialTree'] and tree(maps['new-on'])==ap['productTree']
 proof=J(D/'actual-native5-static-proof.json');assert tree(maps['new-off'])==proof['rawActual4']['new-off']['productTree']
 for side in ('old','next'):
  root=a.base if side=='old'else a.next;m=maps['old-on'if side=='old'else'new-on']
  for n,v in m.items():assert meta(root/n)==v,(side,n)
  # A diagnostic checkout may include only staged, separately admitted diagnostics in addition to product files.
  tracked=set(subprocess.run(['git','ls-files'],cwd=root,check=True,capture_output=True,text=True).stdout.splitlines())
  extras=tracked-set(m)
  assert not(set(m)-tracked)
  if side=='old':assert not extras
  else:assert extras==set(ap['diagnosticExtraPaths'])
 assert {p.relative_to(a.off_unique).as_posix() for p in a.off_unique.rglob('*') if p.is_file()}==set(proof['rawActual4']['new-off']['unique5'])
 assert not a.layout.exists();a.layout.mkdir(parents=True)
 assert a.raw_dir.is_dir() and not a.layout.is_relative_to(a.raw_dir) and not (a.raw_dir/'actual').exists()
 cfg={'baseCommit':MAIN,'out':str(a.raw_dir/'actual')}
 for mode in ('old-on','new-on','new-off'):
  root=a.base if mode=='old-on'else a.next;m=maps[mode];q=proof['rawActual4'][mode];pin=ap['modes'][mode];names=set(pin['web46SHA']);dest=a.layout/mode;w=dest/'web-verified';w.mkdir(parents=True)
  for n in sorted(names):
   src=(a.off_unique/n)if mode=='new-off' and n in q['unique5']else(root/n)
   assert meta(src)==m[n],n
   dst=w/n;dst.parent.mkdir(parents=True,exist_ok=True);shutil.copy2(src,dst);assert meta(dst)==m[n]
  assert len(names)==46;read=lambda n:(w/n).read_bytes();wm,ns=web(read);stand,rtp,rt=inverse_web(read,wm)
  assert ns==names and rtp==pin['runtimePath'] and h(rt)==pin['runtimeSHA'] and h(stand)==pin['standaloneSHA'] and h(read('web-manifest.json'))==pin['manifestSHA']
  for n in ['index.html','junsei-simulator.html']:(dest/n).write_bytes(stand)
  if mode!='new-off':
   side='old'if mode=='old-on'else'next';cfg[side]={'tree':tree(m),'source':str(root/'src/pachinko_base.html'),'scripts':str(root/'scripts'),'engine':str(root/'src/jun-finance-lifecycle-engine.js'),'engineSHA':m['src/jun-finance-lifecycle-engine.js']['sha256'],'web':str(w),'single':str(dest/'index.html'),'runtimeSHA':pin['runtimeSHA'],'singleSHA':pin['standaloneSHA'],'manifestSHA':pin['manifestSHA']}
  else:
   assert all(meta(root/n)==v for n,v in m.items()if n not in names)
 for n in ['src/jun-finance-lifecycle-engine.js','src/v5-finance-host.js','src/jun-trade-connected.html']:
  dst=a.layout/'new-on'/n;dst.parent.mkdir(exist_ok=True);shutil.copy2(a.next/n,dst);assert meta(dst)==maps['new-on'][n]
 ev=a.layout/'evidence';ev.mkdir();(ev/'candidate-all-blobs.json').write_bytes(B(maps['new-on']));(ev/'binding.json').write_bytes(B({'officialLeaves':436,'officialCommit':MAIN,'productTree':ap['productTree']}));(ev/'product-proof.json').write_bytes(B({'productTree':ap['productTree'],'actual4CleanIndependentGO':True,'nativeBrowser':False}))
 (a.raw_dir/'qa-config.json').write_bytes(B(cfg));(a.raw_dir/'runner-proof.json').write_bytes(B({'status':'EXACT_RECONSTRUCTED_NO_BUILD','officialCommit':MAIN,'productTree':ap['productTree'],'actualScope':a.scope,'fullProduct436':True,'web46Exact':True,'standaloneInverseExact':True,'actualBrowser':False}));print(json.dumps({'actualBrowser':False,'exactWebReconstruction':True,'productTree':ap['productTree'],'scope':a.scope}))
if __name__=='__main__':main()

