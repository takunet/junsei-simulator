"""One fresh clean actual build per isolated matrix scope, no browser or user save."""
from pathlib import Path
import os,sys,json,subprocess,datetime,shutil,traceback,zipfile
from admission import D,MAIN,OFFICIAL,SOURCE_NEXT,SOURCE,PROOF,SCOPES,J,H,admit,live_main,maps
from exact_common import meta,tree,web,inverse_web,one,obj
B=lambda x:(json.dumps(x,ensure_ascii=False,indent=2)+'\n').encode();now=lambda:datetime.datetime.now(datetime.timezone(datetime.timedelta(hours=9))).isoformat();FLOOR=512*1024**2
PURE=['scripts/verify.js','scripts/raiko-asset-catalog.cjs','scripts/smart-ball-physical.cjs','docs/setouchi-legends/ledger.test.cjs','scripts/harbor-pinball-core.cjs']
def cmds(out):return [['node','src/build.js'],['node','--check',SOURCE]]+[['node',n]for n in PURE]+[['node','src/build_web.js','--out',str(out)],['node','scripts/verify-web-release.cjs','--offline-only','--committed-dir',str(out)]]
def floor(p):v=shutil.disk_usage(p).free;assert v>=FLOOR;return v
def run(scope,product,diagnostic,raw,webout):
 assert scope in SCOPES and not webout.exists();raw.mkdir(parents=True,exist_ok=True);assert not (raw/'mode-proof.json').exists() and not (raw/'STOP.json').exists();start=now();records=[];log=raw/'build.log';phase,mode=scope.split('-');rootm,webm,formal=maps(scope);expected=PROOF['modes'][mode];floor(product)
 try:
  receipt=admit(scope,product,diagnostic);(raw/'admission.json').write_bytes(B(receipt));live_main(product)
  env=os.environ.copy();env.pop('JUN_FREE_FINANCE_PHASE2_TEST',None);env.pop('JUN_FREE_FINANCE',None);env['PYTHONDONTWRITEBYTECODE']='1'
  if mode=='off':env['JUN_FREE_FINANCE']='0'
  assert all('playwright'not in (product/n).read_text().lower() and 'puppeteer'not in (product/n).read_text().lower()for n in PURE)
  for cmd in cmds(webout):
   assert cmd not in [r['argv']for r in records];t=now();fb=floor(product)
   with log.open('ab')as f:f.write(('\n$ '+' '.join(cmd)+'\n').encode());f.flush();r=subprocess.run(cmd,cwd=product,env=env,stdout=f,stderr=subprocess.STDOUT,timeout=180,check=False)
   records.append({'argv':cmd,'startJST':t,'endJST':now(),'exit':r.returncode,'freeBefore':fb,'freeAfter':floor(product)});(raw/'commands.json').write_bytes(B(records));assert r.returncode==0,(scope,cmd,r.returncode)
  manifest,names=web(lambda n:(webout/n).read_bytes());st,rt,runtime=inverse_web(lambda n:(webout/n).read_bytes(),manifest);assert len(names)==46 and st==(product/'index.html').read_bytes()==(product/'junsei-simulator.html').read_bytes() and len(runtime)<=8*1024**2
  actualRoot={n:meta(product/n)for n in rootm};actualWeb={n:meta(webout/n)for n in names};assert actualRoot==rootm and actualWeb==webm
  actualFormal={n:v for n,v in actualRoot.items()if not('/runtime-'in n and n not in names)};actualFormal.update(actualWeb);assert actualFormal==formal and len(actualFormal)==438
  assert actualFormal['src/free-save-gate.js']==OFFICIAL['src/free-save-gate.js'] and actualFormal['scripts/save-exclusive-owner.cjs']==OFFICIAL['scripts/save-exclusive-owner.cjs'] and actualFormal['scripts/save-admission-ready.cjs']==OFFICIAL['scripts/save-admission-ready.cjs']
  a=J(D/'film-anchor.json');old=a['old'].encode();new=a['new'].encode();before='old'if phase=='old'else'next';after='next'if phase=='old'else'old';x,y=(old,new)if phase=='old'else(new,old);assert runtime.count(x)==st.count(x)==1 and runtime.count(y)==st.count(y)==0 and H(one(runtime,x,y))==expected[after+'RuntimeSHA'] and H(one(st,x,y))==expected[after+'StandaloneSHA'] and H(runtime)==expected[before+'RuntimeSHA'] and H(st)==expected[before+'StandaloneSHA']
  _,opposite,_=maps(('next'if phase=='old'else'old')+'-'+mode);shared={n:v for n,v in actualWeb.items()if opposite.get(n)==v};unique=sorted(set(actualWeb)-set(shared));assert len(shared)==41 and len(unique)==5
  live_main(product);p={'scope':scope,'main':MAIN,'actual':True,'actualBuildOnly':True,'actualBrowser':False,'releaseApproved':False,'startJST':start,'endJST':now(),'actualRootMap438':actualRoot,'actualWeb46Map':actualWeb,'actualFormalMap438':actualFormal,'rootTree':tree(actualRoot),'formalTree':tree(actualFormal),'runtimePath':rt,'runtimeSHA':H(runtime),'runtimeBytes':len(runtime),'standaloneSHA':H(st),'standaloneBytes':len(st),'shared41':shared,'unique5':unique,'sourceAnchorForwardOrInverseExact':True,'freshOfficialAfter':True,'buildLogSHA':H(log.read_bytes()),'admission':receipt};(raw/'mode-proof.json').write_bytes(B(p))
  files={'web/'+n:webout/n for n in unique};files.update({'standalone/index.html':product/'index.html','source/'+SOURCE:product/SOURCE,'mode-proof.json':raw/'mode-proof.json','build.log':log,'commands.json':raw/'commands.json','admission.json':raw/'admission.json'});index={'scope':scope,'actual':True,'shared41':shared,'standaloneAliases':['index.html','junsei-simulator.html'],'payloads':{n:meta(f)for n,f in files.items()}};z=raw/f'Slot-R1-5468980c-{scope}-actual-compact.zip'
  with zipfile.ZipFile(z,'x',zipfile.ZIP_DEFLATED,compresslevel=5)as q:
   for n,f in files.items():q.write(f,n)
   q.writestr('payload-index.json',B(index))
  with zipfile.ZipFile(z)as q:assert q.testzip()is None and set(q.namelist())==set(files)|{'payload-index.json'} and all(H(q.read(n))==v['sha256']and len(q.read(n))==v['bytes']for n,v in index['payloads'].items())
  rc={'scope':scope,'main':MAIN,'actual':True,'formalTree':p['formalTree'],'rootTree':p['rootTree'],'runtimeSHA':p['runtimeSHA'],'standaloneSHA':p['standaloneSHA'],'archive':z.name,'bytes':z.stat().st_size,'sha256':H(z.read_bytes()),'CRCEntries':len(files)+1,'payloadSHA':len(files),'startJST':start,'endJST':now(),'actualBrowser':False,'releaseApproved':False,'freshOfficialAfter':True};(raw/'receipt.json').write_bytes(B(rc));print(json.dumps(rc),flush=True)
 except BaseException as e:
  (raw/'STOP.json').write_bytes(B({'scope':scope,'main':MAIN,'status':'STOP_NO_RETRY','error':str(e),'timeJST':now(),'releaseApproved':False}));(raw/'fatal.log').write_text(traceback.format_exc());raise
if __name__=='__main__':
 if sys.argv[1:]==['--self-test']:assert len(cmds(Path('/not-run')))==9;print('STATIC nine commands, no actual execution');sys.exit(0)
 assert len(sys.argv)==7 and sys.argv[1]=='--approved-build';run(sys.argv[2],*map(Path,sys.argv[3:]))
