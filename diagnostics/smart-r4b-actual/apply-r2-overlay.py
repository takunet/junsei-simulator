"""Instrument-only overlay, requires separate root R2 actual GO, exact old payload."""
from pathlib import Path
import json,hashlib,shutil
D=Path(__file__).resolve().parent;h=lambda b:hashlib.sha256(b).hexdigest()
spec=json.loads((D/'r2-overlay.json').read_bytes());go=json.loads((D/'execution-actual-r2-go.json').read_bytes())
assert spec['status']=='ACTUAL_R2_INSTRUMENT_ONLY_NOT_APPROVED' and spec['actualR2GO'] is False and go['actualR2GO'] is True
assert go['overlaySHA']==h((D/'r2-overlay.json').read_bytes())and go['productTree']==spec['productTree']and go['officialMain']==spec['officialMain']and go['priorRun']==52976887958 and go['scope']=='natural seven, locks two, profiles two only; retain legacy four and natural one, no product writes'
assert h((D/'actual-binding.json').read_bytes())==spec['actualBindingSHA']
for n,r in spec['driverChanges'].items():
 a=D/'driver'/n;b=D/'r2-overlay'/n;assert h(a.read_bytes())==r['oldSHA']and a.stat().st_size==r['oldBytes']and h(b.read_bytes())==r['newSHA']and b.stat().st_size==r['newBytes'];shutil.copy2(b,a);assert h(a.read_bytes())==r['newSHA']
