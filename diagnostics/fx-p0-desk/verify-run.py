from pathlib import Path
import json,os,hashlib
D=Path(__file__).resolve().parent
P=Path(os.environ['RUNNER_TEMP'])/'fx-p0-evidence'
wanted=json.loads((D/'product-expected.json').read_text())
f=lambda q:json.loads(q.read_text())
report=f(P/'product-proof.json')
for k in ('officialBaseCommit','baseTree','officialFiles','fullBaseByteSHAAndBlobExact','patchSHA','modes','productTree','restoredBaselineRuntimeAndOffline','offContainsNoFinanceConnectedCandidate','offEnginePresentForExistingBuildContract','offRestoredMarket397BeforeCampus','offExactExpected','universitySourcePreservedAndEmbedded','changedOnly','original413StillExact'):assert report[k]==wanted[k],k
assert report['productTree']=='fbf5fb073a3d2bd272858b3bb36ff8f2856f38d1'
assert f(P/'reload-preflight.json')==f(D/'diagnostic/reload-preflight.json')
p=P/'actual';s=f(p/'summary.json')
assert os.environ['ACTUAL']=='success' and s['pass'] and s['required']==s['passed']==4 and s['actualHardware'] is False and s['syntheticOnly'] and s['externalEgress']==[]
cases={'natural-shock-pocket':(320,690,'web'),'news-and-reservation':(390,844,'web'),'landscape-gesture':(780,360,'single'),'desktop-workbench':(1365,900,'web')}
assert len(s['cases'])==4 and {r['tag'] for r in s['cases']}==set(cases)
rows={}
def sha(x):return hashlib.sha256(x.encode()).hexdigest()
def truth(q,*keys):return all(q[k] is True for k in keys)
for t in s['cases']:
 tag=t['tag'];width,height,release=cases[tag];assert t['pass'] and t['error'] is None and (t['width'],t['height'])==(width,height)
 r=f(p/f'{tag}-{width}.json');assert r['pass'] and (r['tag'],r['width'],r['height'],r['release'])==(tag,width,height,release)
 assert r['external']==r['proxy']==r['pageErrors']==[] and 'error' not in r
 c=r['checks'];assert c['held'] and truth(c['close'],'actual','oneReceipt','assetPreserved') and c['close']['source']==('close' if width==1365 else 'heldDockClose')
 q=c['reload'];assert truth(q,'pass','beforeFourMirrored','afterFourMirrored','normalizedCompleteV5Equal','liveNormalizedCompleteV5Equal','financeFieldsExactAfterReload','actualGameRoute','marketEpochPreserved','foreignSaveUnchanged','afterOpeningFinanceOnlyJournalEpochSeqCashCompared')
 assert q['issues']==q['normalizedBodyDifferenceKeys']==[] and set(q['fullBodyDifferenceKeys'])<= {'$.lastSavedAt'} and q['allowedNormalizedKey']=='$.lastSavedAt' and q['lastSavedAt']['monotonic']
 for key,side in [('reloadPre','before'),('reloadPost','after')]:
  a=c[key]['raw'];assert len(a)==4 and a[0]==a[2] and a[1]==a[3] and a==q[side]
  assert c[key]['sha']==q['headSHA256'][side]==list(map(sha,a))
 assert q['rawFourBytesEqualAcrossReload']==(q['before']==q['after'])
 assert q['localWriteReplay']['matchesHead'] and q['localWriteReplay']['matchesBackup']
 if width<1365:
  assert len(c['dock'])>=4
  for b in c['dock']:
   assert truth(b,'dockVisible','held','heldCloseHit') and b['main']['bottom']<=b['dock']['y']+1 and b['dock']['bottom']<=b['height']+1 and b['dock']['y']>=0 and b['target']['ok'] and b['target']['outer']=='junTradeFrame'
 if release=='web':
  assert r['worker']['controller']==r['worker']['scope']+'service-worker.js'
 if tag=='natural-shock-pocket':
  x=c['naturalShock'];assert x['actualElapsedFromFresh'] and x['indices']==8 and x['startTick']<x['onset'] and x['before']['tick']<x['onset']<=x['after']['tick'] and x['before']['current']!=x['after']['current'] and abs(x['scrollBefore']-x['scrollAfter'])<=1
 elif tag=='news-and-reservation':
  assert c['news']['publishedFixture'] and c['news']['seqUnchanged'] and len(c['news']['indices'])==8
 elif tag=='landscape-gesture':
  x=c['nativeGestures'];assert truth(x,'verticalNoSwitch','twoFingerStripNoSwitch','pinchNoSwitch','panLatestNoSwitch') and x['seqBefore']==x['seqAfter'] and x['from']!=x['to'] and x['pinchCandlesAfter']<x['pinchCandlesBefore']
  assert any(e['id']=='pairSwipe' and e['name']=='pointerdown' and e['trusted'] for e in x['events']) and any(e['id']=='chart' and e['name']=='touchstart' and e['trusted'] and e['touches']==2 for e in x['events'])
 else:
  x=c['desktopWorkbench'];assert x['position']['right']<=x['reserve']['x']+1 and x['reserve']['right']<=x['journal']['x']+1 and abs(x['position']['y']-x['reserve']['y'])<=1 and abs(x['reserve']['y']-x['journal']['y'])<=1
 if tag in ('news-and-reservation','desktop-workbench'):assert truth(c['reservation'],'backKept','cancellationActual','noPayout')
 rows[tag]={'width':width,'height':height,'actualPass':True,'rawByteEqualityAcrossReload':q['rawFourBytesEqualAcrossReload'],'normalizedCompleteV5Equal':True,'fullBodyDifferenceKeys':q['fullBodyDifferenceKeys'],'PCInitialHeldReadoutVisible':c.get('desktopWorkbench',{}).get('quickHeldInInitialViewport')}
out={'pass':True,'required':4,'passed':4,'officialBase':report['officialBaseCommit'],'productTree':report['productTree'],'nativeBrowser':True,'syntheticOnly':True,'actualHardware':False,'cases':rows,'scope':'PC three-panel workbench; mobile fixed held close, market news/real gesture. PC pinned readout, tabs, news collapse not implemented.'}
(P/'verified-actual-four.json').write_text(json.dumps(out,ensure_ascii=False,indent=2)+'\n')
print(json.dumps(out,ensure_ascii=False,indent=2))
