import importlib.util,sys,copy,json,hashlib,tempfile,pathlib
sys.dont_write_bytecode=True
p=pathlib.Path(__file__).with_name('verify-raw.py');spec=importlib.util.spec_from_file_location('raw',p);r=importlib.util.module_from_spec(spec);spec.loader.exec_module(r)
tests=[]
def reject(name,f):
 try:f()
 except (AssertionError,ValueError,KeyError,TypeError,FileNotFoundError):tests.append(name);return
 raise AssertionError('accepted contradictory fixture '+name)
eq=r.eq
a={'version':5,'lastSavedAt':2,'walletYen':1,'clockMin':780.1,'sanity':67.7,'junTradeV1':{'cash':20,'pending':{'id':2}},'rpg':{'slotSpins':1}}
b=copy.deepcopy(a);b['rpg']['slotSpins']=2
reject('whole_body_nonwallet_change',lambda:eq(r.body(a),r.body(b)))
reject('independent_reload_wrong_sanity',lambda:eq(r.reload_expected(a),r.body(a)))
prior=dict(a,lastSavedAt=1);backup=json.dumps({'version':6,'format':'junsei:linked-free:previous-v5:1','previousFreeV5':json.dumps(prior)})
s=json.dumps(a);mir={k:s for k in ['ls','ss','window','idb']};mir.update({k:backup for k in ['lsBackup','ssBackup','windowBackup','idbBackup']})
i={'story':'{"version":5}','storyBackup':'{"version":5}','card':'{}'}
d={'fullMirrorOriginal':mir,'fullMirrorSHA':{k:r.H(v.encode())for k,v in mir.items()},'inactiveOriginal':i,'storyIDBOriginal':[i['story'],i['storyBackup']],'otherStoryAndCardsUnchanged':True}
reject('full_mirror_body_mismatch',lambda:r.v5(d,b,i,[i['story'],i['storyBackup']]))
x=copy.deepcopy(d);x['inactiveOriginal']['card']='{"changed":true}';reject('inert_card_raw_mismatch',lambda:r.v5(x,a,i,[i['story'],i['storyBackup']]))
x=copy.deepcopy(d);x['storyIDBOriginal'][0]='{}';reject('story_idb_raw_mismatch',lambda:r.v5(x,a,i,[i['story'],i['storyBackup']]))
reject('duplicate_width_scope',lambda:r.keys_scope([{'w':320},{'w':320}],['w'],[(320,),(390,)]))
st={'stopped':[{'i':0,'before':['回転中']*3,'after':['赤7','回転中','回転中'],'symbol':'赤7','disabledAfter':True},{'i':1,'before':['赤7','回転中','回転中'],'after':['ベル','ベル','回転中'],'symbol':'ベル','disabledAfter':True},{'i':2,'before':['赤7','ベル','回転中'],'after':['赤7','ベル','スイカ'],'symbol':'スイカ','disabledAfter':True}],'image':{'aria':'リール左から 赤7、ベル、スイカ。回転中はタップで左から順に停止。'}}
reject('prior_stop_label_changes',lambda:r.stops(st,[0,1,2]))
q={'raw':[16]*60,'fps':62.5,'p95':16};q2=copy.deepcopy(q);q2['raw'][0]=17
reject('frame_trace_disagrees',lambda:r.frame(q,q2))
read={'aria':'リール左から 赤7、ベル、スイカ。回転中はタップで左から順に停止。','paid':0,'credit':43,'bet':0,'leverEnabled':True,'stopsDisabled':[True]*3}
f={'labels':['赤7','ベル','スイカ'],'readout':read,'repeatReadout':dict(read,paid=1),'paid':0,'award':0,'total':43,'ran':1}
reject('fast10_second_readout_changes',lambda:r.fastread(f))
f['labels']=['無効','ベル','スイカ'];reject('fast10_invalid_symbol',lambda:r.fastread(f))
with tempfile.TemporaryDirectory() as t:
 root=pathlib.Path(t);(root/'x').write_bytes(b'corrupt');(root/'raw-manifest.json').write_text(json.dumps({'status':'completed','failure':None,'files':{'x':{'bytes':7,'sha256':'0'*64}}}))
 reject('artifact_sha_mismatch',lambda:r.manifest(root))
 (root/'raw-manifest.json').write_text(json.dumps({'status':'completed','failure':None,'files':{'x':{'bytes':7,'sha256':r.H(b'corrupt')}}}))
 reject('artifact_scope_missing_lanes',lambda:r.manifest(root))
 from PIL import Image
 # Deliberately wrong dimensions. No actual/fixed PASS image synthesized.
 files=[root/f'fixed-2-0-{i}.png'for i in range(2)]
 for f in files:Image.new('RGBA',(1,1)).save(f)
 reject('fixed_png_wrong_dimensions',lambda:r.fixedcheck(root,{'scale':2,'n':0,'pngSHA':[r.H(p.read_bytes())for p in files]}))
 reject('fixed_png_wrong_hash',lambda:r.fixedcheck(root,{'scale':2,'n':0,'pngSHA':['0'*64,'0'*64]}));reject('fixed_missing_png_not_pass',lambda:r.fixedcheck(root,{'scale':2,'n':1,'pngSHA':['0'*64,'0'*64]}))
# Positive in-memory control and negative synthetic contradictions only;
# these are not actual game traces, payouts or screenshots.
floor={'slot':[{'no':201,'totalG':10},{'no':202,'totalG':20}],'pachi':[{'no':101,'totalG':8}]}
def mk(wallet,profit,spins,hp,slot,clock,ledger):
 return {'walletYen':wallet,'clockMin':clock,'cashLedger':copy.deepcopy(ledger),'rpg':{'slotProfit':profit,'slotSpins':spins,'hp':hp,'timeSlot':slot,'parlorFloor':copy.deepcopy(floor)}}
purchase=[{'delta':-1000,'balance':129000,'memo':'synthetic purchase'}];paid=purchase+[{'delta':768,'balance':129768,'memo':'synthetic cashout'}]
base=mk(130000,0,0,90,0,540,[]);bought=mk(129000,0,0,90,0,540,purchase);res=mk(129000,0,1,90,0,540,purchase);res['rpg']['parlorFloor']['slot'][0]['totalG']+=1
pre=mk(129768,-232,1,78,0,540,paid);post=mk(129768,-232,1,78,1,780,paid);end=copy.deepcopy(post)
A={'base':base,'bought':bought,'result':res,'no':201};C={'boundary':[{'steps':1,'before':pre,'after':post}],'end':end}
r.boundary_check(A,C,43,1);r.other_machines(A)
q=copy.deepcopy(C);q['end']['walletYen']+=1;reject('town_post_end_wallet_contradiction',lambda:r.boundary_check(A,q,43,1))
q=copy.deepcopy(C);q['end']['clockMin']=781;reject('town_post_end_clock_contradiction',lambda:r.boundary_check(A,q,43,1))
q=copy.deepcopy(C);q['boundary'][0]['after']['rpg']['slotSpins']+=1;reject('town_transition_repeats_spin',lambda:r.boundary_check(A,q,43,1))
q=copy.deepcopy(C);q['boundary'][0]['after']['rpg']['slotProfit']+=1;reject('town_transition_duplicate_profit',lambda:r.boundary_check(A,q,43,1))
q=copy.deepcopy(C);q['end']['cashLedger'][0]['memo']='contradictory prefix';reject('ledger_purchase_prefix_rewritten',lambda:r.boundary_check(A,q,43,1))
q=copy.deepcopy(C);q['end']['cashLedger'][1]['balance']+=1;reject('ledger_running_balance_wrong',lambda:r.boundary_check(A,q,43,1))
q=copy.deepcopy(C);q['end']['cashLedger'][1]['delta']+=1;q['end']['cashLedger'][1]['balance']+=1;reject('ledger_final_balance_wrong',lambda:r.boundary_check(A,q,43,1))
q=copy.deepcopy(A);q['result']['rpg']['parlorFloor']['slot'][1]['totalG']+=1;reject('other_slot_changed',lambda:r.other_machines(q))
q=copy.deepcopy(A);q['result']['rpg']['parlorFloor']['pachi'][0]['totalG']+=1;reject('other_pachinko_changed',lambda:r.other_machines(q))
print(json.dumps({'status':'NEGATIVE_SYNTHETIC_CONTRADICTIONS_REJECTED','cases':tests,'count':len(tests),'syntheticOnly':True,'actualBrowser':False,'visualPass':False}))
