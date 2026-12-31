from pathlib import Path
import hashlib,zipfile,io,json
d=Path('diagnostics/smart-r4b-ux-actual');h=lambda b:hashlib.sha256(b).hexdigest()
s=json.loads((d/'payload-index.json').read_text());parts=[]
for q in s['pieces']:
 b=(d/q['name']).read_bytes();assert len(b)==q['bytes'] and h(b)==q['sha256'];parts.append(b)
assert sorted(p.name for p in d.glob('payload.part*'))==sorted(q['name'] for q in s['pieces'])
b=b''.join(parts);assert len(b)==s['bytes'] and h(b)==s['sha256']
with zipfile.ZipFile(io.BytesIO(b))as z:
 assert z.testzip()is None
 for n in z.namelist():
  p=(d/n).resolve();assert str(p).startswith(str(d.resolve())+'/')and not p.exists()
 z.extractall(d)
assert h((d/'actual-binding.json').read_bytes())==s['bindingSHA']
