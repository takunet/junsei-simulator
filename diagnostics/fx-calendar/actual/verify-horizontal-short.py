from pathlib import Path
import hashlib,json,gzip,re,sys
h=lambda b:hashlib.sha256(b).hexdigest()
def mirror(r):
 o=r['fullMirrorOriginal'];s=r['fullMirrorSHA']
 assert set(o)==set(s)=={'ls','ss','window','idb','lsBackup','ssBackup','windowBackup','idbBackup'}
 assert all(h(o[n].encode())==s[n]for n in o) and len({o[k]for k in ('ls','ss','window','idb')})==1
 b=json.loads(o['ls']);assert b['version']==5
 for k in ['lsBackup','ssBackup','windowBackup','idbBackup']:
  q=json.loads(o[k]);assert q['version']==6 and q['format']=='junsei:linked-free:previous-v5:1';assert json.loads(q['previousFreeV5'])['version']==5
 assert r['otherStoryAndCardsUnchanged'] and r['backupGenerations']['ready'] and r['backupGenerations']['existingCopies']==4
 return b
primary=['pachiDataLampToggle','soundToggleBtn','returnTownBtn','retreatBtn','insertBillBtn','loanBallsBtn','tucQuickBtn','financeQuickBtn','pachiFloorBtn','leftPresetBtn','powerSlider','raikoGrip','rightPresetBtn','speedBtn','autoBtn','shootBtn','turbo1kBtn','dataBtn','raikoAuxToggle']
root=Path(sys.argv[1]);fixed=json.loads(Path(sys.argv[2]).read_text());n=json.loads((root/'report.json').read_text());assert n['base']==fixed['officialBaseCommit'] and n['productTree']==fixed['productTree'] and n['scope']=='natural' and n['status']=='PASS' and len(n['rows'])==1 and not n['failures']
r=n['rows'][0];assert r['tag']=='next-web-667' and r['status']=='PASS' and r['natural'];b=(root/r['raw']['name']).read_bytes();assert len(b)==r['raw']['bytes'] and h(b)==r['raw']['sha256'];x=json.loads(gzip.decompress(b));g=x['g'];v=x['natural'];assert g['board']==r['board'] and g['attribute'] and g['viewport']['orientation'] and g['viewport']['w']==667 and g['viewport']['h']==375 and g['viewport']['doc']<=668 and 210<=g['board']['w']<=225 and abs(g['board']['w']/g['board']['h']-450/720)<1e-6 and g['seat']['machine']==106 and g['seat']['seated']
assert all(g['controls'][i]['visible'] and g['controls'][i]['hit'] and g['controls'][i]['w']>=43.99 and g['controls'][i]['h']>=43.99 for i in primary);assert x['visual']['pins'] and len(x['visual']['ports'])==2;assert v['mode']=='untouched product' and [a['speed'] for a in v['speeds']]==[1,3]
for a in v['speeds']:
 s=a['result'];assert s['hasMoving'] and s['nextSpin']>s['spin'] and re.fullmatch('[1-9]{3}',s['stopped']) and 0<=a['observedReserveMax']<=10
 if a['speed']==3:assert s['frames']>=3 and s['holdObservedMs']>=250
assert v['initial']['walletYen']-v['loan']['walletYen']==1000 and v['loan']['balls']-v['initial']['balls']==125 and v['loan']['sandCreditYen']==500
assert v['beforeSecond']['walletYen']==v['secondLoan']['walletYen'] and v['secondLoan']['sandCreditYen']==0 and v['shot']['shot']>0
assert v['cabinet']['balls']==v['loan']['balls']+125-v['shot']['shot']+v['shot']['won']
ent,pre,post=[mirror(v[k])for k in ('entry','saved','reloaded')];assert v['exit']['boundary']['click']['trusted'] and v['exit']['exitFinal']['postExitStarts']==0 and v['exit']['exitFinal']['legacyCabinetSamples']==0
assert v['trace']['reloadActual']==v['trace']['reloadExpectation']['expected'] and v['reloaded']['canonicalV5']==v['trace']['reloadExpectation']['expectedDigest'] and v['trace']['flight']['closed'];assert ent['junTradeV1']==pre['junTradeV1']==post['junTradeV1']
print(json.dumps({'pass':True,'productTree':fixed['productTree'],'boardWidth':g['board']['w'],'boardHeight':g['board']['h'],'primary44':len(primary),'seat':106,'nativeStop1':v['speeds'][0]['result']['stopped'],'nativeStop3':v['speeds'][1]['result']['stopped'],'hold3Ms':v['speeds'][1]['result']['holdObservedMs'],'shot':v['shot']['shot'],'v5FourHeadFourBackup':True,'nativeExitStopped':True,'rawSHA256':r['raw']['sha256'],'noHardware':True}))
