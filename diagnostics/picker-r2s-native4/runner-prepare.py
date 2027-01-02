"""Exact actual R2s ON product reconstruction for diagnostic only.
Static-local compares proven actual compact + common41 without writing a product.
Remote mode requires pinned official checkout and explicit workflow admission.
"""
from pathlib import Path
import json,hashlib,base64,shutil,os,sys,subprocess as sp,datetime,zipfile
from exact_common import h,obj,meta,tree,web,inverse_web,one,stable
D=Path(__file__).resolve().parent;MAIN='10059c493de57c91f4e2fc8b56431f9ce53053de';TREE='1712c91d3d2b9b4b46c9647e086ff9da0d65f4a6';NEXT='216c31d65c960d791eb761074185ab8a60c5f75b';SRC_TREE='1d859d9671647ed6414915da11fe75d8176fd962';CH='src/game_center.js'
j=lambda n:json.loads((D/n).read_bytes());enc=lambda x:(json.dumps(x,ensure_ascii=False,indent=2)+'\n').encode();compact=lambda x:json.dumps(x,ensure_ascii=False,separators=(',',':')).encode()
row=lambda b:{'bytes':len(b),'sha256':h(b),'sri':'sha256-'+base64.b64encode(hashlib.sha256(b).digest()).decode()};rev=lambda g:h(compact({n:v for n,v in g.items()if n!='service-worker.js'}))[:24].encode()
record=lambda b,mode='100644':{'mode':mode,'blob':obj('blob',b),'sha256':h(b),'bytes':len(b)}
old,new,source=j('official-436-map.json'),j('candidate-all-blobs.json'),j('source-only-map.json');p=j('actual-four-proof-NATIVE-NOT-APPROVED.json')
assert len(old)==len(new)==len(source)==436 and tree(old)==TREE and tree(new)==NEXT and tree(source)==SRC_TREE
assert p['officialMain']==MAIN and p['productTree']==NEXT and p['sourceOnlyTree']==SRC_TREE and p['all436OnOriginalExact'] and p['allWeb46FourModesExact'] and p['allProjectionInverseExact'] and p['allFourActualIndependent'] and not p['actualBrowser'] and not p['nativeAdmission']
assert len(p['rawCompacts'])==4 and {v['mode']for v in p['rawCompacts']}=={'old-on','new-on','old-off','new-off'} and all(v['pinnedReadbackExact']and v['CRC']==11 for v in p['rawCompacts'])
ops=[((D/'picker-before.txt').read_bytes(),(D/'picker-after.txt').read_bytes())]
def apply(b,ops):
 for x,y in ops:b=one(b,x,y)
 return b
def undo(b,ops):return apply(b,[(y,x)for x,y in reversed(ops)])

def reconstruct(B,static=False,known=None):
 compact=static and isinstance(B,tuple)
 if compact:
  old_zip,shared_zip=B
  assert h(old_zip.read_bytes())==next(x['compactSHA']for x in p['rawCompacts']if x['mode']=='old-on')
  with zipfile.ZipFile(shared_zip)as zsh,zipfile.ZipFile(old_zip)as zo:
   assert zo.testzip() is None and zsh.testzip() is None
   spec=json.loads(zo.read('mode-proof.json'));assert spec['actualProductMap']==old and tree(spec['actualProductMap'])==TREE
   saved={x:zsh.read('web-verified/'+x)for x in spec['shared41']};saved.update({x:zo.read('web/'+x)for x in spec['unique5']});saved[CH]=zo.read('source/game_center.js')
   origin_single=zo.read('standalone/index.html');assert len(saved)==47
  read=saved.__getitem__;read0=read
  assert all(record(blob,old[k]['mode'])==old[k] for k,blob in saved.items())
 else:
  bw=B/'web-verified'if static else B
  read0=lambda n:(bw/n).read_bytes()
 m,names=web(read0);single,rt,rb=inverse_web(read0,m);assert len(names)==46
 if compact:assert single==origin_single
 else:
  def read(n):return (bw/n if n in names else B/n).read_bytes()
  assert all(meta((bw if n in names else B)/n)==v for n,v in old.items())
 origin=read(CH);target=(D/'candidate-r2s-game_center.js').read_bytes()
 assert apply(origin,ops)==target and undo(target,ops)==origin and record(target)==new[CH] and source=={**old,CH:new[CH]}
 actual=p['actualModes']['old-on'];assert h(single)==actual['standaloneSHA'] and h(rb)==actual['runtimeSHA'] and {n:h(read(n))for n in sorted(names)}==actual['web46SHA']
 s1=apply(single,ops);r1=apply(rb,ops);assert undo(s1,ops)==single and undo(r1,ops)==rb
 name='assets/jun-web/runtime-'+h(r1)[:20]+'.js';g=m['generated'];I,SW=read('index.html'),read('service-worker.js')
 a=rt.encode()+b'" integrity="'+g[rt]['sri'].encode();b=name.encode()+b'" integrity="'+row(r1)['sri'].encode();I1=one(I,a,b);assert one(I1,b,a)==I
 g1={name if n==rt else n:(row(r1)if n==rt else row(I1)if n in ('index.html','junsei-simulator.html')else v)for n,v in g.items()if n!='service-worker.js'}
 SW1=one(one(SW,rt.encode(),name.encode()),rev(g),rev(g1));assert one(one(SW1,rev(g1),rev(g)),name.encode(),rt.encode())==SW
 g1['service-worker.js']=row(SW1);m1=dict(m,offlineSha256=h(s1),offlineGitBlobSha1=obj('blob',s1),bytes=len(s1),roundTripSha256=h(s1),generated=g1)
 change={name:r1,'index.html':I1,'junsei-simulator.html':I1,'service-worker.js':SW1,'web-manifest.json':enc(m1)}
 def rd(n):
  assert n!=rt
  return change[n]if n in change else read(n)
 mm,nn=web(rd);ss,rr,bb=inverse_web(rd,mm)
 assert ss==s1 and rr==name and bb==r1 and len(nn)==46 and nn^names=={rt,name} and stable(mm)==stable(m) and mm['resourceCounts']==m['resourceCounts'] and mm['cardPack']==m['cardPack'] and mm['staticFiles']==m['staticFiles']
 expected=p['actualModes']['new-on'];assert name==expected['runtimePath'] and h(r1)==expected['runtimeSHA'] and h(s1)==expected['standaloneSHA'] and h(rd('web-manifest.json'))==expected['manifestSHA'] and {k:h(rd(k))for k in sorted(nn)}==expected['web46SHA']
 whole={n:(old[n] if compact and n not in nn and n!=CH else record(rd(n)if n in nn else target if n==CH else read(n),v['mode']))for n,v in new.items()}
 assert whole==new and sorted(k for k in new.keys()|old.keys()if new.get(k)!=old.get(k))==p['onlySevenUnionPaths']
 ref=next(x for x in p['rawCompacts']if x['mode']=='new-on');shared=ref['shared41'];unique=set(nn)-set(shared);assert len(shared)==41 and len(unique)==5
 for n,v in shared.items():assert record(rd(n),new[n]['mode'])=={k:v[k]for k in ('mode','blob','sha256','bytes')} and rd(n)==read(n)
 report={'status':'STATIC_LOCAL_COMPACT_ACTUAL_NEW_ON_BYTE_EXACT' if static else 'ALL4_LOCAL_ACTUAL_PROVEN_EXACT_NEW_ON_RECONSTRUCTED_NO_NEW_BUILD','baseCommit':MAIN,'baseTree':TREE,'productTree':NEXT,'sourceOnlyTree':SRC_TREE,'all436Exact':True,'allWeb46Exact':True,'wholeStandaloneProof':True,'bothAliasExact':True,'sourceSingleAnchorInverse':True,'shared41ByteExact':True,'unique5RawActualSHAExact':True,'rawActualCompactSHA':ref['compactSHA'],'allFourActualIndependent':True,'runtimeSHA':h(r1),'runtimeBytes':len(r1),'standaloneSHA':h(s1),'standaloneBytes':len(s1),'actualBrowser':False,'checkedUTC':datetime.datetime.now(datetime.timezone.utc).isoformat()}
 if static:
  report.update(officialLeafBytesReadHere=47 if compact else 436,unchangedOtherLeavesFromPriorFullBuild=389 if compact else 0,actualWorkflowMustReadAll436=True)
  assert known and h(known.read_bytes())==ref['compactSHA']
  with zipfile.ZipFile(known)as z:
   assert len(z.namelist())==ref['CRC']==11 and z.testzip()is None
   index=json.loads(z.read('payload-index.json'));assert set(index['shared41'])==set(shared)
   assert z.read('standalone/index.html')==s1 and z.read('source/game_center.js')==target
   for n in unique: assert z.read('web/'+n)==rd(n)
   assert json.loads(z.read('mode-proof.json'))['actualProductMap']==new
  print(json.dumps(report));return
 assert os.environ.get('GITHUB_ACTIONS')=='true'and os.environ.get('PICKER_R2S_NATIVE_GO')==f'{MAIN}:{NEXT}'and os.environ.get('GITHUB_EVENT_NAME')=='pull_request' and os.environ.get('GITHUB_RUN_ATTEMPT')=='1'
 W=Path(os.environ['RUNNER_TEMP']).resolve()/'picker-r2s-products';assert not W.exists()and shutil.disk_usage(W.parent).free>=1024**3;W.mkdir();dest=W/'new-on';dest.mkdir();wr=dest/'web-verified'
 for n,v in new.items():
  data=rd(n)if n in nn else target if n==CH else read(n);out=(wr if n in nn else dest)/n;out.parent.mkdir(parents=True,exist_ok=True);out.write_bytes(data);out.chmod(0o755 if v['mode']=='100755'else 0o644);assert meta(out)==v,n
 (dest/'index.html').write_bytes(s1);(dest/'junsei-simulator.html').write_bytes(s1);assert inverse_web(lambda n:(wr/n).read_bytes(),json.loads((wr/'web-manifest.json').read_bytes()))[0]==s1
 config={'actualApproved':True,'cleanBuildPassed':True,'webInverseExact':True,'reboundToLatest':True,'allFourActualIndependent':True,'officialMain':MAIN,'productTree':NEXT,'sourceOnlyTree':SRC_TREE,'sourceMapFile':'source-only-map.json','webManifest':{'bytes':len(rd('web-manifest.json')),'sha256':h(rd('web-manifest.json'))},'runtime':{'bytes':len(r1),'sha256':h(r1)},'single':{'bytes':len(s1),'sha256':h(s1)},'roots':{n:{'bytes':new[n]['bytes'],'sha256':new[n]['sha256']}for n in ('index.html','junsei-simulator.html','service-worker.js')}}
 (W/'final-bound.json').write_bytes(enc(config));shutil.copyfile(D/'source-only-map.json',W/'source-only-map.json')
 E=W/'evidence';E.mkdir();(E/'actual-reconstruction.json').write_bytes(enc(report));print(json.dumps(report))
if len(sys.argv)==5 and sys.argv[1]=='--static-compacts':reconstruct((Path(sys.argv[2]).resolve(),Path(sys.argv[3]).resolve()),True,Path(sys.argv[4]).resolve())
elif len(sys.argv)==4 and sys.argv[1]=='--static-local':reconstruct(Path(sys.argv[2]).resolve(),True,Path(sys.argv[3]).resolve())
elif len(sys.argv)==1:
 assert os.environ.get('GITHUB_ACTIONS')=='true' and os.environ.get('PICKER_R2S_NATIVE_GO')==f'{MAIN}:{NEXT}'
 B=Path(os.environ['PICKER_BASE']).resolve();git=lambda *a:sp.check_output(['git','-C',str(B),*a]).decode().strip()
 assert git('rev-parse','HEAD')==MAIN and git('rev-parse','HEAD^{tree}')==TREE and os.environ['PICKER_BASE_COMMIT']==MAIN
 reconstruct(B)
else:raise SystemExit('remote pinned reconstruction or --static-local base-root actual-newon-compact only')
