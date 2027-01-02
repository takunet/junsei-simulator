"""Independent offline raw verifier: all original and isolated lanes, no success from partial/NG."""
from pathlib import Path as P
import json,hashlib,sys,subprocess
D=P(__file__).resolve().parent;C=json.loads((D/'contract.json').read_text())
EXPECTED=['build-original','contracts-original','baseline-fetch','baseline-show','baseline-hash']+[x['id']for x in C['cases']]
LABELS={'purchase-1':'玄関マットを収納に入れました。配置画面から取り出せます。','purchase-2':'玄関マットを収納に入れました。配置画面から取り出せます。','first-placement':'配置を保存しました。','rotate-placement':'配置を保存しました。','restore-placement':'配置を保存しました。','storage':'収納しました。空きがあれば元の位置に戻せます。','after-move-placement':'配置を保存しました。'}
def body(x):r=json.loads(x);stamp=r.pop('lastSavedAt');assert isinstance(stamp,int) and stamp>0;return r,stamp
def receipt(x,status):
 b=x['before'];a=x['confirmed'];assert b['busy']in ('true','false') and a['busy']=='false' and a['writable']is True and a['status']==status
 if b['busy']=='true':assert b['status']=='保存を確認しています…' and b['writable']is False
 else:assert b['status']==status and b['writable']is True
 assert x['pendingObserved']==(b['busy']=='true') and x['elapsedMs']>=0 and abs(x['elapsedMs']-(a['at']-b['at']))<1e-5 and x['exactRawUnchanged']==(b['raw']==a['raw'])
 bb,bs=body(b['raw']);aa,ats=body(a['raw']);assert aa==bb and ats>=bs and aa['gameMode']=='free' and isinstance(aa['walletYen'],int);return aa

def all_furniture(text):
 rows=[json.loads(l.split('FURNITURE_RECEIPT_BOUNDARY ',1)[1])for l in text.splitlines()if 'FURNITURE_RECEIPT_BOUNDARY 'in l];labels=[x['label']for x in rows];required=['purchase-1','purchase-2','first-placement','storage','after-move-placement'];want=required if 'rotate-placement'not in labels else ['purchase-1','purchase-2','first-placement','rotate-placement','restore-placement','storage','after-move-placement'];assert labels==want,labels
 bodies={x['label']:receipt(x,LABELS[x['label']])for x in rows};get=lambda n:bodies[n]['rpg']['furnishingV1']['items'];assert len(get('purchase-1'))==1 and len(get('purchase-2'))==2;assert bodies['purchase-1']['walletYen']==4999150 and bodies['purchase-2']['walletYen']==4998300;assert [v['delta']for v in bodies['purchase-2']['cashLedger']]==[-850,-850];assert len({x['uid']for x in get('purchase-2')})==2;assert get('first-placement')[0]['where']['roomId']=='original';assert get('storage')[0]['where']is None;assert get('after-move-placement')[0]['where']['roomId']=='harbor-studio' and get('after-move-placement')[1]['where']['roomId']=='original'
 if 'rotate-placement'in bodies:assert get('rotate-placement')[0]['where']!=get('first-placement')[0]['where'] and get('restore-placement')[0]['where']==get('first-placement')[0]['where']
 slots=[json.loads(l.split('FURNITURE_RECEIPT_PRE_SLOT ',1)[1])for l in text.splitlines()if 'FURNITURE_RECEIPT_PRE_SLOT 'in l];assert len(slots)==1;slot=receipt(slots[0],'配置を保存しました。');assert slot['walletYen']==4998300 and len(slot['rpg']['furnishingV1']['items'])==2 and [v['delta']for v in slot['cashLedger']]==[-850,-850]
 summary=[json.loads(l.split('FURNISHING_ENTRY_OK 360 ',1)[1])for l in text.splitlines()if 'FURNISHING_ENTRY_OK 360 'in l];assert len(summary)==1 and summary[0]['manualSaveRestored']is True
 return {'labels':labels,'pendingObserved':sum(x['pendingObserved']for x in rows),'slotPendingObserved':slots[0]['pendingObserved']}
def storage(text):
 lines=[json.loads(l.split('HOUSE_STORAGE_BLOCKED_OK 360 ',1)[1])for l in text.splitlines()if 'HOUSE_STORAGE_BLOCKED_OK 360 'in l];assert len(lines)==1;assert lines[0]=={'actualBackupFault':1,'rawEightUnchanged':True,'oldOwnerStopped':True,'reloadedNewOwner':True,'receipt':False,'cash':5000000}
def housing_variants(text):
 labels=[]
 for l in text.splitlines():
  if not l.startswith('HOUSING_STORAGE_OK '):continue
  _,label,raw=l.split(' ',2);labels.append(label)
  if label=='future':assert 'blockedBeforeCore: true'in raw and 'unchanged: true'in raw;continue
  j=json.loads(raw);assert j['second']is False
  if label in ('local','offline-private','offline-idb'):assert j['first']is True and j['after']==j['before']-39500 and j['newHome']=='market-flat' and j['sharedAuthority']is True
  else:assert j['first']is False and j['after']==j['before'] and j['newHome']=='original' and j['sharedAuthority']is False
 assert labels==['local','session','idb','all','drift','future','story','offline-private','offline-idb']
def self_test():
 r={'version':5,'gameMode':'free','lastSavedAt':100,'walletYen':4998300,'rpg':{'furnishingV1':{'items':[]}}};raw=json.dumps(r);good={'before':{'busy':'true','status':'保存を確認しています…','writable':False,'at':0,'raw':raw},'confirmed':{'busy':'false','status':'配置を保存しました。','writable':True,'at':50,'raw':raw},'pendingObserved':True,'elapsedMs':50,'exactRawUnchanged':True};assert receipt(good,'配置を保存しました。')['walletYen']==4998300
 for edit in ('wallet','busy','status','stamp','exactflag'):
  q=json.loads(json.dumps(good))
  if edit=='wallet':q['confirmed']['raw']=json.dumps({**r,'walletYen':5000000});q['exactRawUnchanged']=False
  if edit=='busy':q['confirmed']['busy']='true'
  if edit=='status':q['confirmed']['status']='変更できませんでした。'
  if edit=='stamp':q['confirmed']['raw']=json.dumps({**r,'lastSavedAt':99});q['exactRawUnchanged']=False
  if edit=='exactflag':q['exactRawUnchanged']=False
  try:receipt(q,'配置を保存しました。')
  except AssertionError:continue
  raise AssertionError('invalid receipt accepted '+edit)
 assert verify(D/'__absent_raw_directory__')==1
 print('STATIC OFFLINE ORACLE self-test: valid1 invalid5; absent/partial cannot PASS')
def verify(root):
 errors=[];details={};records={};sums={}
 try:
  sums=json.loads((root/'SHA256SUMS.json').read_text());files={str(p.relative_to(root))for p in root.rglob('*')if p.is_file()and p.name!='SHA256SUMS.json'};assert set(sums)==files;assert all(hashlib.sha256((root/n).read_bytes()).hexdigest()==h for n,h in sums.items());assert {'admission.json','admission.stdout.log','npm-install.log','chromium-install.log','results.json'}.issubset(files)
  j=json.loads((root/'results.json').read_text());rows=j['results'];ids=[q['id']for q in rows];assert len(ids)==len(set(ids)) and ids==EXPECTED[:len(ids)],'unexpected or duplicated lane order';records={q['id']:q for q in rows};assert all(type(q['returncode'])is int and q['endUnixMs']>=q['startUnixMs'] and (root/q['log']).stat().st_size==q['bytes'] and sums[q['log']]==q['sha256'] for q in rows)
  all_codes_ok=len(rows)==len(EXPECTED) and all(q['returncode']==0 for q in rows) and j['fatal']is None;assert j['allOriginalAndIsolatedPassed'] is all_codes_ok
  if j['fatal']is not None:errors.append('fatal: '+j['fatal'])
  a=json.loads((root/'admission.json').read_text());assert a['main']==C['main'] and a['formalHead']==C['formalHead'] and a['formalTree']==C['formalTree'] and a['candidateTree']==C['candidateTree'] and a['candidateLeaves']==438 and a['attempt']==1 and a['onlyTestOverlay']=='scripts/home-life-entry.cjs' and a['oneProductOverlay']=='src/free-save-gate.js'
  if (root/'actual-build.json').exists():b=json.loads((root/'actual-build.json').read_text());assert b=={'bytes':C['standaloneBytes'],'sha256':C['recordedR3cStandaloneSHA256'],'aliasesExact':True}
  else:errors.append('actual build proof absent')
  if (root/'baseline.json').exists():old=json.loads((root/'baseline.json').read_text());assert old['blob']==C['baselineIndexBlob'] and old['commit']==C['baselineCommit']
  else:errors.append('original baseline proof absent')
  assert (root/'post-main-formal.txt').read_text().strip()=='official main/formal unchanged'
  cc=json.loads((root/'central-admission.json').read_text());assert cc['main']==C['main'] and cc['formalHead']==C['formalHead'] and cc['newProduct']=='9657769d525cbad263f246ea7254c3ccd95018c1' and cc['attempt']==1 and cc['freshMainFormal'] is True
 except Exception as e:errors.append('raw/metadata: '+(str(e)or type(e).__name__))
 for name in EXPECTED:
  row=records.get(name)
  if row is None:details[name]={'status':'MISSING'};errors.append(name+' missing');continue
  if row['returncode']!=0:details[name]={'status':'ORIGINAL_NG','returncode':row['returncode'],'log':row['log']};errors.append(name+' original NG');continue
  try:
   t=(root/row['log']).read_text();info={}
   if name=='build-original':assert row['argv']==['node','src/build.js'] and (root/'actual-build.json').exists()
   elif name=='contracts-original':assert row['argv']==['node','scripts/home-life-contracts.cjs'] and all(x in t for x in ['HOUSING_CONTRACT_OK','FURNISHING_CONTRACT_OK','KITCHEN_CONTRACT_OK'])
   elif name=='baseline-fetch':assert row['argv']==['git','fetch','--no-tags','--depth=1','origin',C['baselineCommit']]
   elif name=='baseline-show':assert row['argv']==['git','show','FETCH_HEAD:index.html']
   elif name=='baseline-hash':assert row['argv'][:2]==['git','hash-object'] and row['argv'][2].endswith('/pre-housing.html') and t.strip()==C['baselineIndexBlob']
   else:
    c=next(x for x in C['cases']if x['id']==name);assert row['argv']==c['argv'];assert {k:('$RUNNER_TEMP/pre-housing.html'if k=='HOME_BASELINE'and v.endswith('/pre-housing.html')else v)for k,v in row['env'].items()}==c['env'];assert all(x in t for x in c['signals']),name+' signal mismatch'
    if name in ('combined-original','furniture-isolated'):info=all_furniture(t)
    if name in ('combined-original','storage-isolated'):storage(t)
    if name=='housing-entry-original':housing_variants(t)
   details[name]={'status':'STRICT_PASS',**info}
  except Exception as e:details[name]={'status':'STRICT_NG','error':str(e)or type(e).__name__};errors.append(name+' raw proof NG')
 print('HOUSING_FULL_RAW_ORACLE',json.dumps({'pass':not errors,'errors':errors,'details':details},ensure_ascii=False));return 1 if errors else 0
if __name__=='__main__':
 if sys.argv[1:]==['--self-test']:self_test()
 elif len(sys.argv)==2:raise SystemExit(verify(P(sys.argv[1])))
 else:raise SystemExit('offline raw verifier requires explicit raw directory')
