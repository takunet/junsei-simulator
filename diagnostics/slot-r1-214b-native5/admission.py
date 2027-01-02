from pathlib import Path
import hashlib,json,sys,os
D=Path(__file__).resolve().parent
h=lambda b:hashlib.sha256(b).hexdigest();j=lambda p:json.loads(p.read_bytes())
contract=j(D/'admission-contract.json');approval=j(D/'approval.json')
# This diagnostic cannot be activated by an environment variable or workflow input.
assert approval['actualApproved'] is False and approval['remoteApproved'] is False and approval['publicationApproved'] is False
assert contract['officialMain']=='214b5829a455bee6fe786fda422f807f45c08986'
for n,v in contract['pins'].items():
 p=D/n;assert p.is_file() and p.resolve().is_relative_to(D) and p.stat().st_size==v['bytes'] and h(p.read_bytes())==v['sha256'],n
assert not any(v for v in approval.values()if isinstance(v,bool))
if sys.argv[1:]==['--static-check']:
 print(json.dumps({'status':'PASS_STATIC_ONLY_ALL_PINS_DISABLED','pins':len(contract['pins']),'native':False,'actualApproved':False}))
else:
 raise SystemExit('ACTUAL ADMISSION IS DISABLED. Fresh official main after Save, exact independent clean4/QA closure, root approval and separately reviewed active stage are required.')
