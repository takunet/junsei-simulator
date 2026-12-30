"""Required all fourteen actual browser conditions / two untouched recordings."""
from pathlib import Path
import json,hashlib,sys
p=Path(sys.argv[1]);sr=json.loads((p/'summary.json').read_text());retry=sys.argv[2:]==['--landscape-retry']
assert retry,'R4 validator accepts only the residual landscape run'
sha=lambda x:hashlib.sha256(x.read_bytes()).hexdigest()
want={'pc-397-500-ster49':(1365,'on','web'),'phone-397-500-snbfloor11':(390,'on','web'),'lc-397-500-ster49':(390,'on','web'),'indirect-397-500-ash10':(780,'on','single'),'compat-446-500':(320,'on','web'),'compat-397-446-500':(390,'on','web'),'offline-reload':(390,'on','web'),'two-tabs':(390,'on','web'),'old-protect':(390,'legacy','web'),'off-plain':(390,'off','web'),'off-linked':(390,'off','web'),'story':(390,'on','web'),'legacy-active':(390,'on','web'),'p0-ui-rail':(390,'on','web')}
want={k:v for k,v in want.items() if k=='indirect-397-500-ash10'}
assert sr['pass'] and sr['syntheticOnly'] and sr['actualHardware'] is False and sr['required']==sr['completed']==sr['passed']==1 and sr['noExternalEgress'] and not sr['proxy']
assert sr['residualOnly']=='indirect-397-500-ash10' and sr['priorR2']=={'run':52729375662,'artifactSHA256':'5094e02159c1fec1a8b95fcc20de780475d6a8e9d7df24cad59d293c0226c709','originalPass':13,'originalRequired':14} and sr['actualVideoUnedited']==[]
assert sr['priorR3']=={'run':52732675516,'artifactSHA256':'3d9fe427b600ea831c7b22dd2ddd68c8ca7f59b0a32915a1f46f854f86e38a29','originalPass':0,'originalRequired':1}
assert sr['fixedBuildOnly']=={'run':52726742438,'artifactSHA256':'c8a492ce363047e8532974cc5869cae7540acc561203b2d67b9619c850b3c447','productTree':'c083083cbd3dc4f3912bff903db324c7e22d3b77'}
rows={x['tag']:x for x in sr['cases']};assert set(rows)==set(want)
def exact_indices(canonical,names,values,shown,heading):
 assert len(canonical)==len(names)==len(values)==8 and shown is True and 'ゲーム内' in heading
 assert names==[x['name'].replace('（ゲーム）','') for x in canonical]
 assert values==[f"{x['value']:.2f}"+('%' if x['unit']=='%' else '') for x in canonical]
def actual_endpoint(ix,target):
 assert ix['target']==target and ix['rev']==ix['revAfter']
 v=ix['visible'];r=v['rect'];c=v['clip']
 assert v['id']==target and v['visible'] and not v['hidden'] and v['display']!='none' and v['visibility']=='visible' and v['innerHit'] and v['outerHit']=='junTradeFrame'
 assert r['width']>0 and r['height']>0 and r['left']>=c['left']-1 and r['right']<=c['right']+1 and r['top']>=c['top']-1 and r['bottom']<=c['bottom']+1
 exact_indices(ix['canonical'],ix['names'],ix['values'],ix['allEightRendered'],ix['heading'])
allRows={}
for k,(width,flag,release) in want.items():
 r=json.loads((p/f'{k}-{width}-{flag}-{release}.json').read_text());assert r['tag']==k and r['width']==width and r['pass'] and not r['external'] and not r['proxy'] and not r['pageErrors']
 if flag=='on' and release=='web':assert r['worker']['scope'].endswith('/on/web/') and r['worker']['controller'].endswith('/on/web/service-worker.js')
 if release=='single':assert 'worker' not in r
 allRows[k]=r
migration=list(want)[:6]
for k in migration:
 r=allRows[k];m=r['migration'];assert m['pass'] and m['capturedBeforeAfter'] and m['actualSettlement'] and m['mirrorAndReload'] and m['completeFourRawAndOwnerGenerations'] and m['normalizedWholeV5'] and m['otherGamesPreserved']
 assert r['market500MigrationOwnerProof']['pass'] and r['market500ReloadProof']['pass'] and r['market500ReloadProof']['normalizedCompleteV5Equal'] and r['market500OtherGamesUnchanged']
 assert len(r['market500ReloadPre']['raw'])==4 and len(r['market500ReloadProof']['before'])==len(r['market500ReloadProof']['after'])==4
 if k!='compat-397-446-500':
  v=r['market500NewsAndChart'];assert v['shockStrip']['visible'] and v['shockTitle']['visible'] and v['factVisible']['visible'] and v['sourceVisible']['visible'] and v['relatedTap']['visible'] and v['visiblePrice']['price']['visible']
  de=v['detailAligned'];assert de['rev']==de['revAfter'];exact_indices(de['indices'],de['names'],de['ui'],de['allEightRendered'],de['indexHeading'])
  for key,target in [('firstIndexVisible','mIndexValue0'),('lastIndexVisible','mIndexValue7')]:
   actual_endpoint(v[key],target)
  assert v['firstIndexVisible']['seq']==v['lastIndexVisible']['seq']==v['detailAligned']['seq']
  plot=v['matched']['canvas']['plot'];assert plot['pass']
  if k=='indirect-397-500-ash10':assert plot['fullCanvasVisible'] or (plot['partialLandscapeVisible'] and plot['actual']['height']>=88 and plot['actual']['height']>=plot['reachableHeightPx']-3)
  else:assert plot['fullCanvasVisible'] and not plot['partialLandscapeVisible']
 if r['video']:assert len(m['phases'])==4 and m['observed']>=30000
 raw=json.loads((p/f'migration-{k}-{r["width"]}.json').read_text());assert raw['rows']
 for row in raw['rows']:
  draw=row['draw'];assert row['rev']==row['revAfter'];exact_indices(row['indices'],draw['indexNames'],draw['indices'],draw['indicesShown'],draw['indexHeading'])
nav=r['market500ReserveNavigation'];before=nav['targetBefore'];after=nav['targetAfter'];assert nav['positionAndPendingUnchanged'] and nav['seqBefore']==nav['seqAfter'] and nav['heldTap']['id']=='heldDockJump' and nav['heldTap']['visible'] and nav['heading']['visible']
assert before['id']==after['id']=='reserveCancel' and after['mainScroll']>before['mainScroll'] and after['rect']['top']<before['rect']['top']
assert any(x['type']=='click' and x['trusted'] for x in nav['events']) and any(x['trusted'] and (x['type']=='touchstart' or x['pointerType']=='touch') for x in nav['events'])
acts=raw['nativeActions'];native=[x for x in acts if x.get('native')]
for target,count in [('heldDockJump',1),('reserveCancel',1),('approve',2),('heldDockClose',1)]:
 hits=[x for x in native if x['proof']['id']==target];assert len(hits)>=count
 for x in hits:
  v=x['proof'];assert x['action']=='tap' and v['visible'] and v['innerHit'] and v['outerHit']=='junTradeFrame'
for x in acts:
 if x.get('type')=='trusted-touch-scroll':assert 1<=x['iteration']<=x['budget']<=100
assert r['market500MigrationOwnerProof']['pass'] and r['market500ReloadProof']['normalizedCompleteV5Equal'] and r['market500OtherGamesUnchanged']
w=r['market500ReloadWindow'];rp=r['market500ReloadProof'];assert w['ownerVerifierDeferredUntilAfterNavigation'] and w['quietMs']==600 and w['newDocNaturalWaitMaxMs']==15000
assert 0<=w['naturalWaitMs']<=15000 and w['preReadToNavigationMs']>=0 and w['preReadAt']<=w['navigationStart']<=w['enteredAt']<=w['finalReadAt'] and w['oldDocument']<w['newDocument']
assert w['newDocument']==rp['observedAfter']['document'] and w['newOrdinal']==rp['observedAfter']['ordinal'] and len(w['committedFinal'])==2 and w['finalRawSHA']==rp['headSHA256']['after']
for i,x in zip([2,3],w['committedFinal']):
 assert x['document']==w['newDocument'] and 0<x['ordinal']<=w['newOrdinal'] and x['at']<=w['finalReadAt'] and x['sha256']==w['finalRawSHA'][i]
 assert any(t['store']=='idb' and t['phase']=='complete' and t['key']==x['key'] and t['document']==x['document'] and t['ordinal']==x['ordinal'] and hashlib.sha256(t['raw'].encode()).hexdigest()==x['sha256'] for t in rp['observedWrites'])
print(json.dumps({'residualActualPass':1,'originalR2PassPreserved':13,'productTree':sr['fixedBuildOnly']['productTree'],'priorR2':sr['priorR2'],'priorR3':sr['priorR3'],'nativeNewsIndicesFirstLast':True,'nativeReservationCancelAndClose':True,'nativeHeldJumpTrusted':True,'fullV5':True,'otherGamesPreserved':True,'noExternal':True,'newVideos':0,'naturalNewDocumentFinalCommitPair':True},indent=2))
