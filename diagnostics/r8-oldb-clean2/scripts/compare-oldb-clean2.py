"""Independent file hash comparison of two completed clean old B arms. No engine."""
import argparse,collections,hashlib,importlib.util,json,sys
from pathlib import Path
p=Path(__file__).with_name('capture-oldb-evidence.py')
sp=importlib.util.spec_from_file_location('capture_oldb',p);m=importlib.util.module_from_spec(sp);sp.loader.exec_module(m)
def signature(ctrl,pins):
 r=json.loads((ctrl/'oldB-arm-receipt.json').read_text());m.need(r['complete']and r['pass']and r['actualNative136ArgvExact']and r['customAndArchiveArgvExact']and r['sourceLayoutExact']and r['oldOriginalNativeObjectsAbsent'],'incomplete B arm')
 m.need(r['oldOriginalArtifactExact']==pins['oldFiles'],'arm receipt original expected artifact pins drift')
 for n,q in r['oldOriginalArtifactExact'].items():m.need(m.filemeta(ctrl/n)==q,'prior output raw mismatch')
 a=r['native'];rows=a['objects'];m.need(len(rows)==136 and sum(x['role']=='pch'for x in rows)==1 and sum(x['role']=='object'for x in rows)==135 and len({x['path']for x in rows})==len({x['artifact']for x in rows})==136,'native raw count')
 for q in rows+[a['archive']]:
  p=ctrl/m.safe_rel(q['artifact']);m.need(m.filemeta(p)=={k:q[k]for k in ('bytes','sha256')},'native raw member SHA mismatch')
 ar=m.parse_ar((ctrl/a['archive']['artifact']).read_bytes());m.need(ar==a['archiveMembers'],'native archive raw member data mismatch')
 m.need([q['name']for q in ar['objects']]==pins['archiveObjectNamesOrdered'],'archive member order original pin drift')
 m.need(collections.Counter((q['name'],q['bytes'],q['sha256'])for q in ar['objects'])==collections.Counter((Path(q['path']).name,q['bytes'],q['sha256'])for q in rows if q['role']=='object'),'archive raw object/member bytes mismatch')
 return r,{'oldOriginalArtifactExact':r['oldOriginalArtifactExact'],'objects':[{k:q[k]for k in ('path','role','bytes','sha256')}for q in rows],
           'archive':{k:a['archive'][k]for k in ('bytes','sha256')},'archiveMembers':ar}
def compare(one,two,pins):
 result={'pass':False,'nativeWorldExecuted':False,'product':False,'originalCompiledNativePayloadNotAvailable':True}
 try:
  x,A=signature(one.resolve(),pins);y,B=signature(two.resolve(),pins);result['armOneReceiptSHA']=m.filemeta(one.resolve()/'oldB-arm-receipt.json')['sha256'];result['armTwoReceiptSHA']=m.filemeta(two.resolve()/'oldB-arm-receipt.json')['sha256']
  result['oldOriginalArtifactExact']=A['oldOriginalArtifactExact']==B['oldOriginalArtifactExact']
  result['nativeObjectAndCompiledPCHExact']=A['objects']==B['objects']
  result['libJoltArchiveWholeExact']=A['archive']==B['archive']
  result['archiveOrderAndAllMembersExact']=A['archiveMembers']==B['archiveMembers']
  result['sourceMtimeMetadataDifferent']=x['native']['sourceMetadata']!=y['native']['sourceMetadata'];result['timestampNormalizationExecuted']=False
  result['firstDifferentObject']=next(({'one':q,'two':r}for q,r in zip(A['objects'],B['objects'])if q!=r),None)
  result['pass']=all(result[k]for k in ('oldOriginalArtifactExact','nativeObjectAndCompiledPCHExact','libJoltArchiveWholeExact','archiveOrderAndAllMembersExact'))
 except Exception as e:result['fault']=str(e)
 return result
def main():
 ap=argparse.ArgumentParser();ap.add_argument('--one',type=Path,required=True);ap.add_argument('--two',type=Path,required=True);ap.add_argument('--pins',type=Path,required=True);ap.add_argument('--out',type=Path,required=True);a=ap.parse_args()
 result=compare(a.one,a.two,json.loads(a.pins.read_text()));m.dump_new(a.out,result)
 if not result['pass']:sys.exit(1)
if __name__=='__main__':main()
