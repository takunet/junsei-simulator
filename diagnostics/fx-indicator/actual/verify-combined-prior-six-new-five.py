"""Read the two immutable ZIP receipts in memory, independently verify old 6 and new 5. No product write or browser rerun."""
from pathlib import Path
import argparse,io,zipfile,hashlib,json,subprocess
D=Path(__file__).resolve().parent;F='actual/actual/';sha=lambda b:hashlib.sha256(b).hexdigest();p=argparse.ArgumentParser();p.add_argument('--engine',required=True);p.add_argument('--new-manifest',required=True);p.add_argument('--new-parts',required=True,nargs='+');args=p.parse_args();old=Path('/tmp');proof=json.loads((D/'prior-six-proof-map.json').read_text());assert sha(Path(args.engine).read_bytes())=='55b747092993ba55eab091d0bba3cfdfb7561edeac10c51788cdd65d6176a5a9'
def load(manifest,parts):
 with zipfile.ZipFile(manifest)as z:assert z.testzip()is None and z.namelist()==['manifest.json'];mraw=z.read('manifest.json');m=json.loads(mraw)
 assert len(parts)==len(m['parts']) and m['partLimitBytes']==4000000 and m['normalTotalLimitBytes']==12000000;chunks=[];offset=0
 for path,row in zip(parts,m['parts']):
  with zipfile.ZipFile(path)as z:assert z.testzip()is None and len(z.infolist())==1;v=z.read(z.namelist()[0])
  assert row['offset']==offset and row['bytes']==len(v)<=4000000 and row['sha256']==sha(v);chunks.append(v);offset+=len(v)
 b=b''.join(chunks);assert len(b)==m['zipBytes'] and sha(b)==m['zipSHA256'];z=zipfile.ZipFile(io.BytesIO(b));assert z.testzip()is None and set(z.namelist())==set(m['files'])
 for n,v in m['files'].items():r=z.read(n);assert len(r)==v['bytes'] and sha(r)==v['sha256'],n
 pm=json.loads(z.read('build/product-proof.json'));assert pm['productTree']==proof['productTree'] and pm['officialBaseCommit']==proof['officialBase'] and sha(z.read('build/candidate-all-blobs.json'))==proof['candidateMapSHA256'];assert pm['onInverseExact'] and pm['offExactReleasedAncestor'] and pm['original413StillExact'];q=json.loads(z.read('control/expected-product-matched.json'));assert q['pass'] and q['exactProductTree']==proof['productTree']
 return z,m,mraw,sha(b)
a=old/'fx-indicator-r3-actual-289-manifest-original.zip';b=old/'fx-indicator-r3-actual-289-part01-original.zip';assert [sha(x.read_bytes())for x in [a,b]]==proof['rawOuterSHA256'];z1,m1,mraw1,h1=load(a,[b]);assert h1==proof['rawInnerSHA256'] and sha(mraw1)==proof['rawManifestSHA256'] and len(z1.infolist())==65
z2,m2,mraw2,h2=load(args.new_manifest,args.new_parts);assert h2!=h1
s1=json.loads(z1.read(F+'summary.json'));s2=json.loads(z2.read(F+'summary.json'));assert s1['required']==11 and s1['passed']==6 and not s1['pass'] and s2['required']==5 and s2['passed']==5 and s2['pass'];assert s1['end']<s2['start'];assert s1['expected']==s2['expected'];names1={x['tag']:x['tag']+'-'+str(x['width'])+'.json'for x in s1['cases'] if x['pass']};names2={x['tag']:x['tag']+'-'+str(x['width'])+'.json'for x in s2['cases']};assert len(names1)==6 and len(names2)==5 and not set(names1)&set(names2) and sorted(names2)==proof['priorFiveUncompleted'];assert set(names1.values())|{'summary.json'}==set(proof['rawSixExact'])
for n,v in proof['rawSixExact'].items():assert m1['files'][F+n]==v
def verify(z,names,script,argv):
 inp={n:json.loads(z.read(F+n))for n in ['summary.json',*names.values()]};q=subprocess.run(['node',str(D/script),*argv],input=json.dumps(inp),text=True,capture_output=True,check=True);return json.loads(q.stdout)
v1=verify(z1,names1,'verify-prior-289-six.cjs',[args.engine]);v2=verify(z2,names2,'verify-indicator-receipts.cjs',['-',args.engine]);assert v1['partialIndependentPass']==6 and v2['pass'] and v2['passed']==5 and set(v1['results'])==set(names1) and set(v2['results'])==set(names2) and v2['histogramSignActualTotals']['positive']>0 and v2['histogramSignActualTotals']['negative']>0
r=json.loads(z2.read('actual/verified-actual-five.json'));assert r==v2
print(json.dumps({'pass':True,'productTree':proof['productTree'],'officialBase':proof['officialBase'],'combinedActual11':True,'priorActual6':6,'newActual5':5,'separateRunsNotConsecutive11':True,'priorRawSHA256':h1,'newRawSHA256':h2,'newRawManifestSHA256':sha(mraw2),'newRawMembers':len(m2['files']),'priorRunStartEnd':[s1['start'],s1['end']],'newRunStartEnd':[s2['start'],s2['end']],'actualHardware':False,'old':v1,'new':v2},ensure_ascii=False,indent=2))
