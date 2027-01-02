"""Independent raw clean-build proof; reads actual Web46 or reconstructs from exact prior mode assets."""
from pathlib import Path as P
import json,os,sys,zipfile,argparse
from admission import D,C,ACT,PRODUCT,FINAL,INPUT,MAIN,S,T,expected_diag
from exact_common import h,obj,tree,web,inverse_web,one,meta

def one_mode(root,mode,oldweb=None):
 d=root/mode;rc=json.load(open(d/'receipt.json'));proof=json.load(open(d/'mode-proof.json'));exp=C['projected'][mode];zpath=d/rc['archive'];assert zpath.stat().st_size==rc['bytes'] and h(zpath.read_bytes())==rc['sha256']
 assert rc['mode']==proof['mode']==mode and rc['actual'] is True and proof['actualBuildOnly'] is True and proof['actualBrowser'] is False and proof['noUserSaveNoGitWrites'] is True and rc['freshOfficialAfter'] is True and proof['freshOfficialAfter']is True and rc['startJST']==proof['startJST']<=proof['endJST']<=rc['endJST']
 assert proof['actualFormalMap438']==FINAL[mode] and proof['actualProductMap436']==PRODUCT[mode] and tree(proof['actualFormalMap438'])==rc['formalTree']==exp['projectedFormalTree'] and tree(proof['actualProductMap436'])==rc['productTree']==exp['projectedProductTree'];assert proof['actualRoot438AndWeb46']==484
 rootMap=proof['actualRootMap438'];assert len(rootMap)==438 and all(rootMap[n]==INPUT[n]for n in INPUT if n not in ('index.html','junsei-simulator.html'));assert len(proof['originalTestBytesMeasuredFromMain13'])==13 and all(MAIN[n]==v==PRODUCT[mode][n] for n,v in proof['originalTestBytesMeasuredFromMain13'].items()) and len(proof['formalOnlyTestLeaves2'])==2
 commands=json.load(open(d/'commands.json'));assert all(q['exit']==0 and q['endJST']>=q['startJST'] for q in commands);argv=[q['argv']for q in commands];want=[['node','src/build.js']]+[['node','--check',k]for k in C['commands']['sourceChecks']]+[['node',k]for k in C['commands']['pureChecks']];assert argv[:len(want)]==want and len(argv)==len(want)+2 and argv[-2][:3]==['node','src/build_web.js','--out'] and argv[-1][:4]==['node','scripts/verify-web-release.cjs','--offline-only','--committed-dir'] and argv[-2][-1]==argv[-1][-1]
 assert h((d/'build.log').read_bytes())==proof['buildLogSHA'];assert rc['runtimeSHA']==proof['runtimeSHA']==exp['runtimeSHA256'] and rc['standaloneSHA']==proof['standaloneSHA']==exp['standaloneSHA256'];assert len(proof['shared41'])==41 and len(proof['unique5'])==5 and all(ACT[mode][n]==a for n,a in proof['shared41'].items());webMap=proof['actualWeb46Map'];assert len(webMap)==46 and all(v==FINAL[mode][n]==PRODUCT[mode][n]for n,v in webMap.items())
 with zipfile.ZipFile(zpath)as z:
  assert z.testzip()is None;ix=json.loads(z.read('payload-index.json'));names=z.namelist();assert len(names)==rc['CRCEntries'] and len(ix['payloads'])==rc['payloadSHA'] and set(names)==set(ix['payloads'])|{'payload-index.json'} and len(names)==len(set(names));assert all(h(z.read(n))==v['sha256'] and len(z.read(n))==v['bytes'] for n,v in ix['payloads'].items());assert ix['shared41']==proof['shared41'] and json.loads(z.read('mode-proof.json'))==proof and z.read('build.log')==(d/'build.log').read_bytes() and json.loads(z.read('commands.json'))==commands
  st=z.read('standalone/index.html');r=z.read('web/'+proof['runtimePath']);assert h(st)==proof['standaloneSHA'] and h(r)==proof['runtimeSHA'] and len(r)==exp['runtimeBytes'] and len(st)==exp['standaloneBytes'] and len(r)<8*1024**2;assert rootMap['index.html']['blob']==rootMap['junsei-simulator.html']['blob']==obj('blob',st);old=(D/'old-free-save-gate.js').read_bytes();new=z.read('source/'+S);assert new==(D/'new-free-save-gate.js').read_bytes() and z.read('source/'+T)==(D/'home-life-entry.cjs').read_bytes();assert h(one(st,new,old))==C['oldModePins'][mode]['standaloneSHA'] and h(one(r,new,old))==C['oldModePins'][mode]['runtimeSHA']
  actualWebPath=P(os.environ.get('RUNNER_TEMP','/nonexistent'))/('mirror-clean2-web-'+mode)
  if actualWebPath.is_dir():
   read=lambda n:(actualWebPath/n).read_bytes();assert all(meta(actualWebPath/n)==v for n,v in webMap.items());source='actual emitted Web46 path'
  else:
   assert oldweb is not None and oldweb.is_dir(),'need exact authorized prior mode common41 assets for independent raw reconstruction';source='actual changed5 raw + exact prior common41'
   def read(n):return z.read('web/'+n)if n in proof['unique5']else (oldweb/n).read_bytes()
   assert all(h(read(n))==v['sha256'] and len(read(n))==v['bytes'] for n,v in webMap.items())
  manifest,nset=web(read);a,rt,b=inverse_web(read,manifest);assert len(nset)==46 and a==st and b==r and rt==proof['runtimePath'];assert manifest['offlineSha256']==rc['standaloneSHA']
 return {'mode':mode,'productTree':rc['productTree'],'formalTree':rc['formalTree'],'rawCRC':rc['CRCEntries'],'rawSHA':rc['payloadSHA'],'actualWebProof':source,'startJST':rc['startJST'],'endJST':rc['endJST']}
def verify(root,on=None,off=None):
 errors=[];details=[]
 try:
  summary=json.load(open(root/'summary.json'));admission=json.load(open(root/'admission.json'));assert summary['status']=='PASS' and summary['fatal'] is None and summary['noBrowserNoSaveNoPublication'] is True and [r['mode']for r in summary['modeReceipts']]==['on','off'];assert admission['main']==C['main'] and admission['formalHead']==C['formalHead'] and admission['attempt']==1 and admission['sourceInputLeaves']==438 and admission['exactOverlays']==[S,T];diag=expected_diag();assert admission['diagnosticTree']==tree(diag) and admission['diagnosticLeaves']==len(diag) and admission['formalTree']==C['formalTree'] and admission['sourceInputTree']==tree(INPUT) and admission['sourceInputLeaves']==len(INPUT) and admission['independentDirectories']==['product-on','product-off'];assert [json.load(open(root/m/'receipt.json'))for m in ('on','off')]==summary['modeReceipts'];assert summary['startJST']<=summary['modeReceipts'][0]['startJST']<=summary['modeReceipts'][0]['endJST']<=summary['modeReceipts'][1]['startJST']<=summary['modeReceipts'][1]['endJST']<=summary['endJST']
 except Exception as e:errors.append('summary/admission: '+(str(e)or type(e).__name__))
 for mode,old in [('on',on),('off',off)]:
  try:details.append(one_mode(root,mode,old))
  except Exception as e:errors.append(mode+': '+(str(e)or type(e).__name__))
 if len(details)==2 and details[0]['endJST']>details[1]['startJST']:errors.append('not sequential independent builds')
 print('MIRROR_CLEAN2_RAW_ORACLE',json.dumps({'pass':not errors,'details':details,'errors':errors}));return 1 if errors else 0
if __name__=='__main__':
 if sys.argv[1:]==['--self-test']:
  assert verify(D/'__absent__')==1;print('STATIC raw missing mode/summary never PASS')
 else:
  ap=argparse.ArgumentParser();ap.add_argument('root',type=P);ap.add_argument('--old-web-on',type=P);ap.add_argument('--old-web-off',type=P);a=ap.parse_args();raise SystemExit(verify(a.root,a.old_web_on,a.old_web_off))
