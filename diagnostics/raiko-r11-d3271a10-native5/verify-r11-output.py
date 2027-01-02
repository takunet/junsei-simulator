"""Read-only independent R11 raw verifier, run only on future actual outputs.
Do not infer browser success from this code or from the static projection.
"""
from pathlib import Path
import json,gzip,hashlib,sys,math
from PIL import Image
D=Path(sys.argv[1]);A=Path(sys.argv[2]);scope=sys.argv[3];h=lambda b:hashlib.sha256(b).hexdigest();j=lambda f:json.loads(f.read_bytes());approval=j(A);report=j(D/'report.json')
assert approval['flavor']=='R11' and approval['formalBound'] is True and approval['actual4CleanIndependentGO'] is True and report['binding']==h(A.read_bytes())
assert report['proof']['old']['tree']==approval['officialTree'] and report['proof']['next']['tree']==approval['productTree'] and report['releaseApproved'] is False
assert report['scope'].startswith('R11 '+scope+';');assert not report.get('storage',{}).get('capExceeded',True)
def read(x):
 n=x['name'];assert '/' not in n and '..' not in n;b=(D/n).read_bytes();assert len(b)==x['bytes'] and h(b)==x['sha256'];return b
def ung(x):
 b=gzip.decompress(read(x));assert len(b)==x['rawBytes']and h(b)==x['rawSHA256'];return json.loads(b)
def image(x,rgba=None):
 b=read(x);import io
 with Image.open(io.BytesIO(b))as im:
  assert im.format=='PNG';im.load();p=im.convert('RGBA').tobytes();size=im.size
  if rgba:assert h(p)==rgba
  return p,size
if report['failures'] or report['status']=='NG':
 print(json.dumps({'status':'NG_ORIGINAL_PRESERVE','failures':report['failures'],'releaseApproved':False}));raise SystemExit(1)
assert report['proof']['old']['files']==report['proof']['next']['files']==46
if scope.startswith('fixed-'):
 assert report['status']=='FIXED_NATIVE_R11_SIX_STORIES_PASS' and len(report['rows'])==2
 x,y=[ung(q['raw'])for q in report['rows']];assert [x['side'],y['side']]==['old','next'] and x['moviePixels']==y['moviePixels'] and x['logical']==y['logical'] and x['detached'] and y['detached'] and x['economyUntouched'] and y['economyUntouched'] and x['frameRoleEventExact'] and y['frameRoleEventExact']
 assert x['sharedSlot']==y['sharedSlot'] and len(x['sharedSlot'])==6
 assert len(x['rows'])==len(y['rows'])==6;changed=zero=hashExact=0
 for a,b in zip(x['rows'],y['rows']):
  assert a['target']==b['target'] and [q['age']for q in a['frames']]==[0,70,140,265,330,480,520] and len(a['negatives'])==3 and len(a['blocked'])==9 and len(a['cache'])==2
  pairs=[*zip(a['frames'],b['frames']),*zip(a['negatives'],b['negatives'])];inert=[*zip(a['blocked'],b['blocked'])]
  for c,d in zip(a['cache'],b['cache']):assert c['step']==d['step'] and len(c['samples'])==len(d['samples']);inert.extend(zip(c['samples'],d['samples']))
  for c,d in pairs+inert:assert c['frame']==d['frame']and c['planEvents']==d['planEvents'] and c['roleSync']and d['roleSync'] and c['base']==d['base']
  for c,d in inert:assert c['rgbaSHA']==d['rgbaSHA'];hashExact+=1
  for c,d in pairs:
   z,dim=image(c['image'],c['rgbaSHA']);w,dim2=image(d['image'],d['rgbaSHA']);assert dim==dim2==tuple(x['moviePixels']);n=sum(z[i:i+4]!=w[i:i+4]for i in range(0,len(z),4))
   if c.get('color') or c.get('age')in (0,520):assert n==0;zero+=1
   elif c.get('age')in(140,265,330):assert n>max(100,dim[0]*dim[1]*.02);changed+=1
 assert zero==30 and changed==18 and hashExact>=54;mt=ung(report['matched']['raw']);assert mt['status']=='FIXED_NATIVE_R11_SIX_STORIES_PASS' and mt['rolesVoiceEventsExact'] and mt['nativeCacheReturns'] and mt['sharedNativeSlot6Exact']
 result={'status':'FIXED_R11_RAW_INDEPENDENT_PASS','sixStories':True,'sameFrameDecodedPNGExact':zero,'midChanged':changed,'blockedPersistentNativeHashExact':hashExact,'slotSixExact':True,'detached':True,'releaseApproved':False}
elif scope.startswith('natural-'):
 assert len(report['rows'])==1;x=ung(report['rows'][0]['raw']);q=x['observed'];actual=x['actual'];ca=x['causal'];frames=q['rawObserver'];assert q['naturalFixedAPINotPresent']and q['oldNormalV5StopQuietAudioGatePreserved'] and ca['faults']==0 and not ca['overflow'] and ca['eventCount']==len(ca['events']) and ca['drawCount']==sum(v['count']for v in ca['draws'])
 exit=actual['exit'];click=exit['boundary']['click'];assert click['trusted']and click['seated'] and exit['exitFinal']['postExitStarts']==0 and exit['exitFinal']['legacyCabinetSamples']==0 and actual['trace']['flight']['closed'] and actual['reloaded']['canonicalV5']==actual['trace']['reloadExpectation']['expectedDigest']
 aud=actual['audio'];starts=[v for v in aud['events']if v['kind']=='start'];assert not aud['overflow']and not aud['seated'] and all(v['at']<click['at']for v in starts);assert all(any(t['id']==v['id']and t['at']>=v['at'] and t['kind']in('stop','ended')for t in aud['events'] if 'id'in t)for v in starts)
 def readable(r):
  f=r['f'];v=r['view'];c=r['caption'];a=[d for d in r['digits']if d['i']==0 and not d['moving']];b=[d for d in r['digits']if d['i']==2 and not d['moving']]
  return r['visible']and r['painted']and r['seated']and r['speed']==3 and r['captionInside']and f['tier']=='normal' and f['stage']=='signal' and f['beat']=='intro' and f['verdict']is None and f['motion']=='iris' and v['sides']and v['phase']=='reach' and v['visualDuration']==560 and len(a)==len(b)==1 and a[0]['n']==b[0]['n']and any(d['i']==1 and d['moving']for d in r['digits'])and c['actor']==f['actor']and c['story']==f['story']and c['tier']==f['tier']and c['beat']==f['beat']and c['voice']==(f['voice']or'')and f['voice']is None and ''.join(w['text']for w in r['words'])==f['text']
 imgs=q['rawPNG'];group={}
 for p in imgs.values():
  image(p);matches=[r for r in frames if r['at']==p['frameAt']and r['f']['id']==p['frameId'] and r['f']['elapsed']==p['elapsed']and readable(r)];assert len(matches)==1 and p['roi']==matches[0]['roi']
 for f in frames:
  if readable(f):group.setdefault((f['f']['id'],f['f']['text']),[]).append(f)
 found=[]
 for (id,txt),a in group.items():
  a.sort(key=lambda x:x['at']);start=last=a[0]['at'];longest=0
  for f in a:
   if f['at']-last>100:start=f['at']
   longest=max(longest,f['at']-start);last=f['at']
  reasons={p['reason']for p in imgs.values()if p['frameId']==id and p['speed']==3};genuine=any(not f['ordinary']['reduced'] and f['view']['live'] and not any(f['view'][k]for k in ('quiet','tail','stopped','rush','blocked')) and f['view']['sides'] and f['view']['phase']=='reach' and isinstance(f['view']['turn'],int) and f['view']['turn']>=0 and f['f']['id']==f"pachinko:{f['view']['turn']}:signal:normal:{f['f']['story']}" and math.isfinite(f['f']['duration']) and 560<=f['f']['duration']<=3400 and f['f']['elapsed']==f['f']['beatElapsed'] and 0<=f['f']['elapsed']<520 for f in a)
  if genuine and longest>=500 and {'entry','focus','return'}<=reasons:found.append({'id':id,'text':txt,'continuousMs':longest,'frames':len(a)})
 stock=[v for v in ca['draws']if v['kind']=='lcd-route' and v['first']['stockActive']];stockN=sum(v['count']for v in stock)
 for v in ca['draws']:
  if v['kind']=='lcd-route':
   for r in (v['first'],v['last']):
    if r['lowFilm']:assert not r['stockActive'] and not r['spokenLine'] and not r['guide'] and not r['quiet']and not r['hidden']and r['seated']
 assert stockN==x['causalSummary']['stockFrames']
 if not found:
  assert report['naturalObservationGate']=='UNOBSERVED_NOT_PASS';print(json.dumps({'status':'UNOBSERVED_NOT_PASS','stockFrames':stockN,'releaseApproved':False}));raise SystemExit(3)
 assert report['naturalObservationGate']=='OBSERVED' and len(found)==len(q['observed3XReceipts']);assert all(any(a['id']==b['id']and abs(a['continuousMs']-b['readableContinuousMs'])<.001 for b in q['observed3XReceipts'])for a in found)
 result={'status':'NATURAL_R11_RAW_INDEPENDENT_PASS','observed':found,'stockFrames':stockN,'stockPositive':bool(stockN),'stockObservationStatus':'OBSERVED_NO_LOW_OVERLAP'if stockN else'UNOBSERVED_NOT_POSITIVE','nativeStoryVoiceStarts':sum(v['method']=='storyVoice'for v in starts),'postExitStarts':0,'originalV5ReloadRetained':True,'releaseApproved':False}
else:
 assert scope=='related'and report['status']=='RELATED_R9_GAMES_PASS_M2_SEPARATE' and len(report['rows'])==4 and report['harborPinballSwitch']['status']=='PINBALL_SWITCHES_PASS';assert all(report['harborPinballSwitch']['observed'].values())
 x=[ung(v['raw'])for v in report['rows']];assert all(v['status']in('PASS','OTHER_CABINET_NATIVE_PASS')for v in x);other=[v for v in x if v['status']=='OTHER_CABINET_NATIVE_PASS'];assert sorted(v['no']for v in other)==[101,102] and all(not v['finalAudio']['seated']and not any(r['kind']=='start' and r['at']>=v['exitClick']['at']for r in v['finalAudio']['events'])for v in other)
 result={'status':'RELATED_R11_RAW_PASS_M2_NATIVE_SEPARATE_REQUIRED','oldHarborSwitch6':True,'old101102ExitPreserved':True,'oldCardFXRoutePreserved':True,'M2SeparateRequired':True,'releaseApproved':False}
print(json.dumps(result,ensure_ascii=False))
