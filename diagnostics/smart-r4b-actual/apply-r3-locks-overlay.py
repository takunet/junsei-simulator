"""Only exact R3 close-lineage instrument overlay, separate parent GO required."""
from pathlib import Path
import json,hashlib,shutil
D=Path(__file__).resolve().parent;h=lambda b:hashlib.sha256(b).hexdigest()
p=json.loads((D/'r3-locks-overlay.json').read_bytes());g=json.loads((D/'execution-actual-r3-go.json').read_bytes())
assert p['status']=='LOCKS_R3_INSTRUMENT_ONLY_NOT_APPROVED'and p['actualR3GO'] is False and g['actualR3GO']is True
assert g['overlaySHA']==h((D/'r3-locks-overlay.json').read_bytes())and g['productTree']==p['productTree']and g['officialMain']==p['officialMain']and g['priorRun']==52978972350 and g['scope']=='locks two only, no merge/product changes'
assert h((D/'r2-overlay.json').read_bytes())==p['R2OverlaySHA']
a=D/'driver/actual.cjs';b=D/'r3-overlay/actual-r3.cjs';c=D/'r3-overlay/close-lineage.cjs';assert h(a.read_bytes())==p['actualR2SHA']and h(b.read_bytes())==p['actualR3SHA']and h(c.read_bytes())==p['helperSHA']
assert not (D/'driver/close-lineage.cjs').exists();shutil.copy2(b,a);shutil.copy2(c,D/'driver/close-lineage.cjs')
