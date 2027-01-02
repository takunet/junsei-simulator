from pathlib import Path
import hashlib,json,math,sys,re
from PIL import Image
D=Path(__file__).resolve().parent
S=['赤7','ベル','スイカ','チェリー','ブドウ','王冠','木槌']
ORD={320:[0,1,2],390:[2,0,1],667:[1,2,0],1365:[0,1,2]}
H=lambda b:hashlib.sha256(b).hexdigest()
def pairs(p):
 d={}
 for k,v in p:
  assert k not in d,'duplicate JSON key '+k;d[k]=v
 return d
def parse(x):return json.loads(x,object_pairs_hook=pairs,parse_constant=lambda v:(_ for _ in ()).throw(ValueError(v)))
def j(p):return parse(p.read_bytes())
def canon(x):return json.dumps(x,sort_keys=True,ensure_ascii=False,separators=(',',':'),allow_nan=False)
def eq(a,b):assert canon(a)==canon(b),'canonical full body mismatch'
def body(x):
 x=dict(x);x.pop('lastSavedAt',None);return x
def reload_expected(x):
 z=body(x)
 for k,hi in [('clockMin',2880),('sanity',100)]:
  v=z[k];assert type(v)in(int,float) and math.isfinite(v)
  z[k]=math.floor(max(0,min(hi,v))+.5)
 return z
def keys_scope(rows,keys,expected):
 v=[tuple(x[k]for k in keys)for x in rows];assert len(v)==len(set(v))==len(expected) and set(v)==set(expected),'missing/duplicate scope'
def seedcheck(seed):
 a=seed['actual'];g=seed['generated'];eq(a,g)
 r=a['allEightRaw'];assert set(r)=={'ls','ss','window','idb','backup','ssBackup','windowBackup','idbBackup'}
 assert len({r[n]for n in ['ls','ss','window','idb']})==len({r[n]for n in ['backup','ssBackup','windowBackup','idbBackup']})==1
 assert {k:H(v.encode())for k,v in r.items()}==a['allEightSHA'];head=parse(r['ls']);outer=parse(r['backup']);assert outer['version']==6 and outer['format']=='junsei:linked-free:previous-v5:1';prior=parse(outer['previousFreeV5']);assert head['version']==prior['version']==5 and head['lastSavedAt']>prior['lastSavedAt']
 inert=seed['inertOriginal'];assert set(inert)=={'story','storyBackup','card'} and all(isinstance(v,str)for v in inert.values())
 assert inert['story']==inert['storyBackup'];storyIdb=seed['storyIDBOriginal'];eq(storyIdb,[inert['story'],inert['storyBackup']]);assert parse(inert['story'])['version']==5;parse(inert['card'])
 assert head['walletYen']==130000 and head['junTradeV1']['cash']==20000 and seed['initialHostShape']['wallet']==130000
 eq(head['rpg'],j(D/'seed-standard-rpg.json'));assert head['rpg']['slotSpins']==head['rpg']['slotProfit']==0
 return head,inert,storyIdb
def v5(d,expected,inert,storyIdb):
 r=d['fullMirrorOriginal'];assert set(r)=={'ls','ss','window','idb','lsBackup','ssBackup','windowBackup','idbBackup'}
 assert len({r[n]for n in ['ls','ss','window','idb']})==1 and len({r[n]for n in ['lsBackup','ssBackup','windowBackup','idbBackup']})==1
 assert {k:H(s.encode())for k,s in r.items()}==d['fullMirrorSHA']
 head=parse(r['ls']);outer=parse(r['lsBackup']);assert outer['version']==6 and outer['format']=='junsei:linked-free:previous-v5:1';prior=parse(outer['previousFreeV5']);assert head['version']==prior['version']==5 and head['lastSavedAt']>prior['lastSavedAt']
 eq(body(head),body(expected));eq(d['inactiveOriginal'],inert);eq(d['storyIDBOriginal'],storyIdb);assert d['otherStoryAndCardsUnchanged'] is True
 return head
def aria(raw):
 m=re.fullmatch(r'リール左から (.+?)。回転中はタップで左から順に停止。',raw);assert m
 v=m.group(1).split('、');assert len(v)==3 and all(x in S+['回転中','制動中']for x in v);return v
def stops(a,order):
 seen={}
 assert [x['i']for x in a['stopped']]==order
 for x in a['stopped']:
  i=x['i'];before=x['before'];after=x['after'];assert len(before)==len(after)==3 and before[i]=='回転中' and x['symbol'] in S and after[i]==x['symbol']
  for k,v in seen.items():assert before[k]==after[k]==v
  seen[i]=x['symbol']
  for k in set(range(3))-set(seen):assert before[k]==after[k]=='回転中'
  assert x['disabledAfter'] is True
 assert aria(a['image']['aria'])==[seen[i]for i in range(3)]
 return [seen[i]for i in range(3)]
def frame(q,raw):
 eq(q,raw);steps=q['raw'];assert len(steps)==60 and all(type(x)in(int,float)and math.isfinite(x)and x>0 for x in steps)
 assert abs(q['fps']-60000/sum(steps))<=1e-9 and q['p95']==sorted(steps)[56]
def fastread(a):
 v=a['labels'];assert len(v)==3 and all(x in S for x in v)
 r=a['readout'];t=a['repeatReadout'];eq(r,t);assert aria(r['aria'])==v and r['paid']==a['paid'] and r['credit']+r['bet']==a['total'] and r['leverEnabled'] and r['stopsDisabled']==[True]*3
 assert type(a['paid'])is int and 0<=a['paid']<=a['award'];assert a['ran']>=1 and a['ran']<=10
def rects(r,expected):
 assert set(r)==set(expected);assert all(x['w']>=44 and x['h']>=44 and x['hit'] is True for x in r.values())
def manifest(root):
 m=j(root/'raw-manifest.json');rows=m['files'];assert type(rows)is dict and m['status']=='completed' and m['failure'] is None
 members=list(root.rglob('*'));assert all(not p.is_symlink() for p in members) and (root/'raw-manifest.json').is_file();paths={p.relative_to(root).as_posix():p for p in members if p.is_file() and p!=root/'raw-manifest.json'}
 assert set(paths)==set(rows) and all(not p.is_symlink()and p.resolve().is_relative_to(root)for p in paths.values())
 for n,p in paths.items():
  x=p.read_bytes();assert rows[n]=={'bytes':len(x),'sha256':H(x)}
 assert not any('NG-original' in n for n in rows)
 need={'summary.json','pair-results.json'}
 for w in ORD:
  for side in ['old','next']:
   key=f'{w}-normal-{side}/'
   need|={key+n for n in ['seed.json','00-save-admission.json','05-save-owner-after-exit.json','07-save-readmission.json','02-native-frames.json','03-native-controls.json','03-before-counter-gate.json','04-natural-stop-result.json','05-cashout.json','05-audio-exit.json','05-linked-after-cashout.json','06-real-reload.json','trace.json','01-before-spin.png','02-rotating.png','03-registered-0.png','03-registered-1.png','03-registered-2.png','04-final-cabinet.png']}
   key=f'{w}-fast10-{side}/'
   need|={key+n for n in ['seed.json','00-save-admission.json','05-save-owner-after-exit.json','07-save-readmission.json','00-before-fast-counter-gate.json','fast10.json','cashout.json','linked-after-fast-cashout.json','real-reload.json','trace.json','01-fast-final.png']}
 for s in [2,3]:
  for n in range(8):
   need|={f'fixed-{s}-{n}-{i}.png'for i in range(2)}
 assert set(rows)==need,'unexpected/missing raw files'
 return m
def fixedcheck(root,f):
 s,n=f['scale'],f['n'];paths=[root/f'fixed-{s}-{n}-{i}.png'for i in range(2)]
 assert [H(p.read_bytes())for p in paths]==f['pngSHA']
 a,b=[Image.open(p).convert('RGBA')for p in paths];assert a.size==b.size==(330*s,126*s) and f['dimensions']==[330*s,126*s]
 aa,bb=a.load(),b.load();count=outer=N=0;la=lb=wa=wb=0.
 for y in range(a.height):
  for x in range(a.width):
   u,v=aa[x,y],bb[x,y];xf=x/s;yf=y/s;inner=9<=yf<117 and any(i<=xf<i+94 for i in [14,118,222])
   if u!=v:count+=1;outer+=not inner
   if inner and 22<yf<104 and any(i+6<=xf<i+11 for i in [14,118,222]):
    N+=1;la+=sum(u[:3])/3;lb+=sum(v[:3])/3;wa+=u[0]-u[2];wb+=v[0]-v[2]
 assert count==f['all'] and outer==f['outer']==0 and (count==0 if n==7 else count>0)
 assert [aria(x)for x in f['labels']]==[[('回転中' if n==7 else S[(n+i)%7])for i in range(3)]]*2
 for k,v in [('lightA',la/N),('lightB',lb/N),('warmA',wa/N),('warmB',wb/N)]:assert abs(f[k]-v)<1e-7
 assert f['pass'] is True
def boundary_check(a,cash,total,ran):
 # Independent source-equivalent settlement: full original checks in
 # qa/case.cjs cashout, including the town event that can alter the wallet.
 base,bought,result,end=a['base'],a['bought'],a['result'],cash['end']
 assert type(total)is int and total>=0 and type(ran)is int and 1<=ran<=10
 bound=cash['boundary'];assert len(bound)==1 and bound[0]['steps']==1
 pre,post=bound[0]['before'],bound[0]['after'];gain=math.floor(total*17.85+.5)
 assert result['walletYen']==bought['walletYen']
 assert pre['walletYen']-bought['walletYen']==gain
 assert pre['rpg']['slotProfit']-base['rpg']['slotProfit']==gain-1000
 assert result['rpg']['slotSpins']==bought['rpg']['slotSpins']+ran and pre['rpg']['slotSpins']==result['rpg']['slotSpins']
 assert pre['rpg']['hp']==max(0,base['rpg']['hp']-12)
 assert pre['rpg']['timeSlot']==base['rpg']['timeSlot'] and post['rpg']['timeSlot']==base['rpg']['timeSlot']+1
 assert post['clockMin']==780 and post['clockMin']==end['clockMin']
 assert post['walletYen']==end['walletYen']
 assert post['rpg']['slotProfit']==pre['rpg']['slotProfit']==end['rpg']['slotProfit']
 assert post['rpg']['slotSpins']==pre['rpg']['slotSpins']==end['rpg']['slotSpins']
 prefix=bought['cashLedger'];ledger=end['cashLedger'];assert type(prefix)is list and type(ledger)is list and len(ledger)>=len(prefix)
 eq(ledger[:len(prefix)],prefix);balance=bought['walletYen']
 for row in ledger[len(prefix):]:
  assert type(row['delta']) is int and type(row['balance']) is int
  balance+=row['delta'];assert row['balance']==balance
 assert balance==end['walletYen']
 if 'gain' in cash:assert cash['gain']==gain
 if 'paidProof' in cash:eq(cash['paidProof'],{'total':total,'gain':gain,'net':gain-1000,'townEventDelta':post['walletYen']-pre['walletYen'],'slotSpins':ran})
 return pre,post
def other_machines(a):
 no=a['no'];x=a['bought']['rpg']['parlorFloor'];y=a['result']['rpg']['parlorFloor']
 for k in ['slot','pachi']:
  for z in (x[k],y[k]):
   ids=[q['no']for q in z];assert len(ids)==len(set(ids))
  assert [q['no']for q in x[k]]==[q['no']for q in y[k]]
 assert sum(q['no']==no for q in x['slot'])==sum(q['no']==no for q in y['slot'])==1
 eq([q for q in x['slot']if q['no']!=no],[q for q in y['slot']if q['no']!=no]);eq(x['pachi'],y['pachi'])
def ownercheck(q):
 assert q['waitError'] is None and q['evaluationError'] is None and q['coreMode']=='free' and q['admissionPresent'] is q['blockedPresent'] is False
 assert len(q['held'])==1 and q['held'][0]['name']=='junsei.free.save.v1:junchan_gamble_rpg_v7::free_life_v1' and q['held'][0]['mode']=='exclusive' and isinstance(q['held'][0]['clientId'],str) and q['held'][0]['clientId'] and q['pending']==[]
def review(root):
 m=manifest(root);rows=j(root/'summary.json');p=j(root/'pair-results.json')
 keys_scope(rows,['kind','side','width'],[(k,s,w)for w in ORD for k in ['normal','fast10']for s in ['old','next']]);keys_scope(p['pairs'],['width'],[(w,)for w in ORD]);keys_scope(p['fixed'],['scale','n'],[(s,n)for s in [2,3]for n in range(8)])
 observed=[];stats={}
 for w,order in ORD.items():
  for kind in ['normal','fast10']:
   for side in ['old','next']:
    d=root/f'{w}-{kind}-{side}';t=j(d/'trace.json');assert t['kind']==kind and t['side']==side and t['lane']['width']==w and t['lane']['order']==order
    assert t['errors']==t['external']==t['failed']==[] and t['result']['pass'] is True
    row=next(x for x in rows if x['kind']==kind and x['side']==side and x['width']==w);eq({k:v for k,v in row.items()if k!='kind'},t['result'])
    seed,inert,idb=seedcheck(j(d/'seed.json'))
    beforeOwner=j(d/'00-save-admission.json');exitOwner=j(d/'05-save-owner-after-exit.json');reloadOwner=j(d/'07-save-readmission.json');ownercheck(beforeOwner);ownercheck(exitOwner);ownercheck(reloadOwner);eq(beforeOwner['held'],exitOwner['held'])
    if kind=='normal':
     a=j(d/'04-natural-stop-result.json');earlyRaw=j(d/'03-before-counter-gate.json');eq({k:earlyRaw[k]for k in ['side','no','base','bought','result','stopped','perf']},{k:a[k]for k in ['side','no','base','bought','result','stopped','perf']});assert aria(earlyRaw['aria'])==aria(a['image']['aria']);symbols=stops(a,order);eq(symbols,row['stopped']);frame(a['perf'],j(d/'02-native-frames.json'));eq(row['perf'],a['perf']);stats[(w,side)]=a['perf'];rects(j(d/'03-native-controls.json'),['sMaxBetBtn','sLeverBtn','sCashoutBtn','stop0','stop1','stop2'])
     total=43+a['paid'];assert total==a['total'];ran=1;cash=j(d/'05-cashout.json');exit=j(d/'05-audio-exit.json')
     starts=[x for x in exit['events']if x['kind']=='bufferStart'and x['type']=='new'];assert [x['i']for x in starts]==order and exit['activeCount']==0 and starts==[x for x in a['audio']['events']if x['kind']=='bufferStart'and x['type']=='new']
     for x in starts:assert x['context']=='running' and x['rate']==24000 and x['duration']==.155 and x['peak']>0 and x['onsetMs']<=10 and abs(x['startArg']-x['ctxBeforeStart'])<.015
     headfile='05-linked-after-cashout.json';reloadfile='06-real-reload.json'
     for n in ['01-before-spin','02-rotating','03-registered-0','03-registered-1','03-registered-2','04-final-cabinet']:assert Image.open(d/(n+'.png')).width>0
    else:
     a=j(d/'fast10.json');earlyRaw=j(d/'00-before-fast-counter-gate.json');eq({k:earlyRaw[k]for k in ['no','base','bought','result','msg','ran','rect']},{k:a[k]for k in ['no','base','bought','result','msg','ran','rect']});assert earlyRaw['side']==side;ran=a['ran'];assert str(ran)+'G消化:'in a['msg'];fastread(a);eq(row['labels'],a['labels']);assert row['ran']==ran and row['total']==a['total'] and row['award']==a['award'] and row['early']==(ran<10)
     x=next(x for x in a['result']['rpg']['parlorFloor']['slot']if x['no']==a['no']);y=next(x for x in a['bought']['rpg']['parlorFloor']['slot']if x['no']==a['no']);delta=x['netMedals']-y['netMedals'];assert delta==a['total']-46 and a['award']==delta+3*ran and x['totalG']-y['totalG']==ran;rects({'fast':a['rect']},['fast'])
     total=a['total'];cash=j(d/'cashout.json');exit=cash['audio'];assert exit['activeCount']==0 and not any(x['kind']=='bufferStart'and x['type']=='new'for x in exit['events'])
     headfile='linked-after-fast-cashout.json';reloadfile='real-reload.json';observed.append(ran<10);assert Image.open(d/'01-fast-final.png').width>0
    assert row['no']==a['no'];assert a['base']['walletYen']==seed['walletYen'] and a['bought']['walletYen']==a['base']['walletYen']-1000 and a['result']['walletYen']==a['bought']['walletYen']
    assert a['result']['rpg']['slotSpins']-a['bought']['rpg']['slotSpins']==ran
    for v in (a['base'],a['bought'],a['result'],cash['end']):eq(v['junTradeV1'],seed['junTradeV1'])
    pre,post=boundary_check(a,cash,total,ran);other_machines(a)
    head=v5(j(d/headfile),cash['end'],inert,idb);reload=v5(j(d/reloadfile),reload_expected(cash['end']),inert,idb)
    assert post['walletYen']==cash['end']['walletYen']==head['walletYen']==reload['walletYen']
    assert post['clockMin']==cash['end']['clockMin']==head['clockMin'] and reload['clockMin']==reload_expected(cash['end'])['clockMin']
 for f in p['fixed']:fixedcheck(root,f)
 for q in p['pairs']:
  w=q['width'];a,b=stats[(w,'old')],stats[(w,'next')]
  assert q['oldFPS']==a['fps'] and q['nextFPS']==b['fps'] and q['oldP95']==a['p95'] and q['nextP95']==b['p95'] and b['fps']>=30 and b['p95']<=max(33.4,a['p95']*1.5)
  assert q['nextAtLeast30fps'] is True and q['relativeOkay'] is True and q['naturalStopsNotPixelMatched'] is True
 assert p['naturalFastEarlyObserved']==sum(observed) and p['actualHardware'] is False and p['pachinko3x137NGSeparate'] is True
 return {'status':'RAW_MATERIAL_CHECKS_PASS_PENDING_SEPARATE_VISUAL_AND_RELEASE_REVIEW','naturalNormal':8,'naturalFast10':8,'fixedPairs':16,'earlyObserved':sum(observed),'actualDevice':False,'pachinko3x137NGSeparate':True,'ownerAdmissionReadouts':48,'artifactCount':len(m['files']),'fixedVisualApproved':False}
if __name__=='__main__':
 assert len(sys.argv)==3 and sys.argv[1]=='--review-raw';print(json.dumps(review(Path(sys.argv[2]).resolve()),ensure_ascii=False))
