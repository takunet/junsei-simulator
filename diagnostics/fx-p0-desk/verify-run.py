from pathlib import Path
import json,os,hashlib
D=Path(__file__).resolve().parent;P=Path(os.environ['RUNNER_TEMP'])/'fx-p0-evidence'
f=lambda q:json.loads(q.read_text())
wanted=f(D/'product-expected.json');report=f(P/'product-proof.json')
for k in ('officialBaseCommit','baseTree','officialFiles','fullBaseByteSHAAndBlobExact','patchSHA','modes','productTree','restoredBaselineRuntimeAndOffline','offContainsNoFinanceConnectedCandidate','offEnginePresentForExistingBuildContract','offRestoredMarket397BeforeCampus','offExactExpected','universitySourcePreservedAndEmbedded','restoredPriorP0CSSOnly','changedOnly','original413StillExact'):assert report[k]==wanted[k],k
assert report['productTree']=='608de2d36245c594a12302e085ea801b7a95a89d' and report['localExecutionScope']=='remote rebuilt actual ON and OFF independently'
assert f(P/'reload-preflight.json')==f(D/'diagnostic/reload-preflight.json')
p=P/'actual';s=f(p/'summary.json');old=f(D/'prior-390-receipt.json')
assert old['actualPass'] and old['run']==52720838398 and old['artifact']==18228396226 and old['zipSHA256']=='a3d4f5ba75941ebb6ac083a34f466b14100172d9b1aa9a74a5028d2c2d9d37b2' and old['normalizedCompleteV5Equal'] and old['reservationActual'] and old['closeOneReceipt']
assert s['priorFull390Retained']=={'run':old['run'],'artifact':old['artifact'],'zipSHA256':old['zipSHA256'],'tag':old['tag'],'width':390,'passed':True}
assert os.environ['ACTUAL']=='success' and s['pass'] and s['required']==s['passed']==3 and s['impactRequired']==s['impactPassed']==1 and s['actualHardware'] is False and s['syntheticOnly'] and s['externalEgress']==[]
cases={'natural-shock-pocket':(320,690,'web','full',3),'landscape-gesture':(780,360,'single','full',2),'desktop-workbench':(1365,900,'web','full',5),'mobile-impact':(390,844,'web','impact',None)}
assert len(s['cases'])==4 and {r['tag'] for r in s['cases']}==set(cases)
rows={}
def sha(x):return hashlib.sha256(x.encode()).hexdigest()
def truth(q,*keys):return all(q[k] is True for k in keys)
def dock(c,n):
 assert len(c['dock'])>=n
 for b in c['dock']:
  assert truth(b,'dockVisible','held','heldCloseHit') and b['main']['bottom']<=b['dock']['y']+1 and b['dock']['bottom']<=b['height']+1 and b['dock']['y']>=0 and b['target']['ok'] and b['target']['outer']=='junTradeFrame'
for t in s['cases']:
 tag=t['tag'];width,height,release,kind,native=cases[tag]
 assert t['pass'] and t['error'] is None and (t['width'],t['height'],t['scope'])==(width,height,kind)
 r=f(p/f'{tag}-{width}.json');assert r['pass'] and (r['tag'],r['width'],r['height'],r['release'],r['kind'])==(tag,width,height,release,kind)
 assert r['external']==r['proxy']==r['pageErrors']==[] and 'error' not in r
 c=r['checks'];assert c['held']
 if release=='web':assert r['worker']['controller']==r['worker']['scope']+'service-worker.js'
 if kind=='impact':
  x=c['mobileImpact'];assert truth(x,'actual','held','sequenceUnchanged','walletAndCashUnchanged','dockNonOverlapping','previousFull390Retained') and x['desktopMedia'] is False and x['margins']==['0px','13px','13px']
  dock(c,3);assert 'reload' not in c and 'close' not in c
  rows[tag]={'width':width,'height':height,'impactPass':True,'originalFull390Retained':True,'desktopMediaCrossed':False};continue
 assert truth(c['close'],'actual','oneReceipt','assetPreserved') and c['close']['source']==('close' if width==1365 else 'heldDockClose')
 a=c['settledPendingSchema'];assert a=={'native':native,'ownPending':native==5,'ownOrderStart':native==5,'pendingNull':native==5,'validatedByEngine':True}
 q=c['reload'];assert truth(q,'pass','beforeFourMirrored','afterFourMirrored','normalizedCompleteV5Equal','liveNormalizedCompleteV5Equal','financeFieldsExactAfterReload','actualGameRoute','marketEpochPreserved','foreignSaveUnchanged','afterOpeningFinanceOnlyJournalEpochSeqCashCompared')
 assert q['issues']==q['normalizedBodyDifferenceKeys']==[] and set(q['fullBodyDifferenceKeys'])<={'$.lastSavedAt'} and q['allowedNormalizedKey']=='$.lastSavedAt' and q['lastSavedAt']['monotonic']
 for key,side in [('reloadPre','before'),('reloadPost','after')]:
  a=c[key]['raw'];assert len(a)==4 and a[0]==a[2] and a[1]==a[3] and a==q[side]
  assert c[key]['sha']==q['headSHA256'][side]==list(map(sha,a))
 assert q['rawFourBytesEqualAcrossReload']==(q['before']==q['after']) and q['localWriteReplay']['matchesHead'] and q['localWriteReplay']['matchesBackup']
 if width<1365:dock(c,4)
 if tag=='natural-shock-pocket':
  x=c['naturalShock'];assert x['actualElapsedFromFresh'] and x['indices']==8 and x['startTick']<x['onset'] and x['before']['tick']<x['onset']<=x['after']['tick'] and x['before']['current']!=x['after']['current'] and abs(x['scrollBefore']-x['scrollAfter'])<=1
 elif tag=='landscape-gesture':
  x=c['nativeGestures'];assert truth(x,'verticalNoSwitch','twoFingerStripNoSwitch','pinchNoSwitch','panLatestNoSwitch') and x['seqBefore']==x['seqAfter'] and x['from']!=x['to'] and x['pinchCandlesAfter']<x['pinchCandlesBefore']
  assert any(e['id']=='pairSwipe' and e['name']=='pointerdown' and e['trusted'] for e in x['events']) and any(e['id']=='chart' and e['name']=='touchstart' and e['trusted'] and e['touches']==2 for e in x['events'])
 else:
  x=c['desktopWorkbench'];assert x['position']['right']<=x['reserve']['x']+1 and x['reserve']['right']<=x['journal']['x']+1 and abs(x['position']['y']-x['reserve']['y'])<=1 and abs(x['reserve']['y']-x['journal']['y'])<=1 and x['computedMargins']==['0px','0px','0px']
  assert truth(c['reservation'],'backKept','cancellationActual','noPayout')
 rows[tag]={'width':width,'height':height,'actualFullPass':True,'rawByteEqualityAcrossReload':q['rawFourBytesEqualAcrossReload'],'normalizedCompleteV5Equal':True,'fullBodyDifferenceKeys':q['fullBodyDifferenceKeys'],'PCInitialHeldReadoutVisible':c.get('desktopWorkbench',{}).get('quickHeldInInitialViewport')}
out={'pass':True,'fullRetryRequired':3,'fullRetryPassed':3,'priorFull390Retained':True,'combinedFullPassed':4,'impactRequired':1,'impactPassed':1,'officialBase':report['officialBaseCommit'],'productTree':report['productTree'],'nativeBrowser':True,'syntheticOnly':True,'actualHardware':False,'cases':rows,'scope':'Three newly tested full widths plus independent mobile impact; old full 390 retained. PC pinned readout, tabs, news collapse not implemented.'}
(P/'verified-targeted-actual.json').write_text(json.dumps(out,ensure_ascii=False,indent=2)+'\n')
print(json.dumps(out,ensure_ascii=False,indent=2))
