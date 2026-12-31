from pathlib import Path
import hashlib,zipfile,io,json
d=Path('diagnostics/smart-r4b-clean'); h=lambda b:hashlib.sha256(b).hexdigest()
spec=json.loads((d/'payload-index.json').read_text()); chunks=[]
for q in spec['pieces']:
 b=(d/q['name']).read_bytes();assert len(b)==q['bytes'] and h(b)==q['sha256'];chunks.append(b)
assert sorted(p.name for p in d.glob('payload.part*'))==sorted(q['name'] for q in spec['pieces'])
b=b''.join(chunks);assert len(b)==spec['bytes'] and h(b)==spec['sha256']
with zipfile.ZipFile(io.BytesIO(b))as z:
 assert z.testzip() is None
 for n in z.namelist():
  p=(d/n).resolve();assert str(p).startswith(str(d.resolve())+'/') and not p.exists()
 z.extractall(d)
assert h((d/'binding.json').read_bytes())==spec['bindingSHA']
