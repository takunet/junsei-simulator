"""Read-only npm archive inventory. May finish the inventory while rejecting packages.
No npm command, no file extraction, no SDK/source URL, no package code execution."""
import argparse,base64,collections,datetime,gzip,hashlib,json,os,posixpath,shutil,sys,tarfile,urllib.parse,urllib.request
from pathlib import Path
import strict_r2_snapshot as strict
BASE=Path(__file__).resolve().parents[1]
JST=datetime.timezone(datetime.timedelta(hours=9))
def now():return datetime.datetime.now(JST).isoformat()
def dump(p,x):Path(p).write_text(json.dumps(x,ensure_ascii=True,sort_keys=True,indent=2)+'\n')
def sha(p):
 h=hashlib.sha256()
 with open(p,'rb')as f:
  for b in iter(lambda:f.read(1024*1024),b''):h.update(b)
 return h.hexdigest()
def dig(x):return hashlib.sha256(json.dumps(x,ensure_ascii=True,sort_keys=True,separators=(',',':')).encode()).hexdigest()
def need(c,m):
 if not c:raise RuntimeError(m)
class HardStop(RuntimeError):
 def __init__(self,message,evidence=None):
  super().__init__(message);self.evidence=evidence
def hard(c,m):
 if not c:raise HardStop(m)
class NoRedirect(urllib.request.HTTPRedirectHandler):
 def redirect_request(self,*args,**kwargs):raise HardStop('official npm redirect forbidden')
OPENER=urllib.request.build_opener(urllib.request.ProxyHandler({}),NoRedirect())
def locked_authority(url):
 u=urllib.parse.urlsplit(url)
 hard(u.scheme=='https' and u.netloc=='registry.npmjs.org' and not u.query and not u.fragment and u.path.endswith('.tgz'),'nonofficial/changed npm origin')
 hard(not u.username and not u.password and not u.port,'unexpected authority credentials')
 return True
def pins():
 p=json.loads((BASE/'inventory-pins.json').read_text())
 for n,h in p['locks'].items():hard(sha(BASE/'locks'/n)==h,'frozen lock/evidence SHA mismatch')
 hard(sha(BASE/'scripts/strict_r2_snapshot.py')==p['strictSnapshotSHA256'],'strict snapshot differs')
 c=json.loads((BASE/'locks/npm-closure.json').read_text())
 lock=json.loads((BASE/'locks/official-package-lock.json').read_text())
 hard(len(c['packages'])==134 and len(c['uniqueTarballs'])==131 and len(lock['packages'])==135,'lock count changed')
 observed={}
 for row in c['packages']:
  q=lock['packages'][row['lockPath']];hard(row['name']==row['lockPath'].split('node_modules/')[-1] and row['version']==q['version'] and row['resolved']==q['resolved'] and row['integrity']==q['integrity'] and row['tarKey']==hashlib.sha256(q['resolved'].encode()).hexdigest(),'lock identity mismatch')
  locked_authority(q['resolved']);hard(q['integrity'].startswith('sha512-') and len(base64.b64decode(q['integrity'][7:],validate=True))==64,'invalid official lock integrity')
  v={'key':row['tarKey'],'name':row['name'],'version':row['version'],'resolved':row['resolved'],'integrity':row['integrity']};hard(v['key']not in observed or observed[v['key']]==v,'shared tar key mismatch');observed[v['key']]=v
 hard(list(observed.values())==c['uniqueTarballs'],'unique tar closure differs')
 return p,c
def download_locked(q,out,max_bytes):
 url=q['resolved'];locked_authority(url)
 h=hashlib.sha256();h512=hashlib.sha512();size=0
 with OPENER.open(urllib.request.Request(url,headers={'Accept-Encoding':'identity'}),timeout=90)as r:
  hard(r.status==200 and r.geturl()==url and not r.headers.get('Content-Encoding'),'official npm HTTP status/origin/encoding mismatch')
  header={'content-length':r.headers.get('Content-Length'),'etag':r.headers.get('ETag')}
  if header['content-length']is not None:hard(header['content-length'].isdigit() and int(header['content-length'])<=max_bytes,'official npm compressed size cap')
  with open(out,'xb')as f:
   for b in iter(lambda:r.read(1024*1024),b''):
    size+=len(b);hard(size<=max_bytes,'npm compressed size cap');h.update(b);h512.update(b);f.write(b)
  if header['content-length']is not None:hard(size==int(header['content-length']),'HTTP body length mismatch')
 actual='sha512-'+base64.b64encode(h512.digest()).decode()
 hard(actual==q['integrity'],'official npm lock SHA512 mismatch; stop before inspection; observed SHA256='+h.hexdigest()+' expected='+q['integrity']+' actual='+actual)
 return {'url':url,'bytes':size,'sha256':h.hexdigest(),'sha512Integrity':actual,'GET':header,'integrityVerified':True}
def kind(m):
 if m.type in (tarfile.REGTYPE,tarfile.AREGTYPE) and m.isfile():return 'regular'
 if m.isdir():return 'dir'
 if m.issym():return 'symlink'
 if m.islnk():return 'hardlink'
 return 'special-or-nonstandard'
def raw_header(m,i,canonical,k):
 return {'ordinal':i,'rawPath':m.name,'canonicalPath':canonical,'typeHex':m.type.hex(),'kind':k,'mode':m.mode,'size':m.size,'uid':m.uid,'gid':m.gid,'mtime':m.mtime,'uname':m.uname,'gname':m.gname,'devmajor':m.devmajor,'devminor':m.devminor,'paxHeaders':m.pax_headers,'link':m.linkname,'offset':m.offset,'offsetData':m.offset_data}
def compare_duplicate_payloads(path,groups,max_duplicate_first_bytes):
 # Second pass only for safe regular members. No filesystem extraction or link resolution.
 eligible={k:v for k,v in groups.items() if all(r['kind']=='regular' and r['sha256'] is not None and not r['issues'] for r in v)}
 hard(sum(v[0]['size'] for v in eligible.values())<=max_duplicate_first_bytes,'duplicate first-bytes memory cap')
 ordmap={r['ordinal']:(k,i,r)for k,v in eligible.items() for i,r in enumerate(v)}
 first={};comparisons={k:[]for k in eligible}
 if ordmap:
  with tarfile.open(path,'r|*')as t:
   for i,m in enumerate(t,1):
    if i not in ordmap:continue
    k,idx,record=ordmap[i]
    h=raw_header(m,i,record['canonicalPath'],kind(m))
    hard(all(record.get(n)==v for n,v in h.items()),'member header changed on second pass')
    f=t.extractfile(m);hard(f is not None,'regular duplicate data unavailable')
    digest=hashlib.sha256();count=0
    if idx==0:
     b=bytearray()
     for chunk in iter(lambda:f.read(1024*1024),b''):
      count+=len(chunk);hard(count<=m.size,'duplicate first data exceeds header');digest.update(chunk);b.extend(chunk)
     first[k]=bytes(b)
    else:
     hard(k in first,'missing first duplicate member')
     equal=len(first[k])==m.size
     for chunk in iter(lambda:f.read(1024*1024),b''):
      equal=equal and chunk==first[k][count:count+len(chunk)];count+=len(chunk);hard(count<=m.size,'duplicate comparison data exceeds header');digest.update(chunk)
     comparisons[k].append({'firstOrdinal':eligible[k][0]['ordinal'],'comparedOrdinal':i,'actualBytesEqual':equal,'bytesCompared':count,'contentSHA256':digest.hexdigest()})
    hard(count==m.size and digest.hexdigest()==record['sha256'],'second-pass member bytes differ')
 for k,v in eligible.items():hard(len(comparisons[k])==len(v)-1,'missing duplicate comparison rows')
 return comparisons
class BoundedTarInput:
 # Bounded decompression also covers tarfile's internal PAX/GNU metadata reads.
 def __init__(self,f,ceiling,readcap):self.f=f;self.ceiling=ceiling;self.readcap=readcap
 def tell(self):return self.f.tell()
 def seekable(self):return True
 def seek(self,offset,whence=0):
  hard(whence in (0,1),'archive parser unsupported seek mode')
  target=offset+(self.tell() if whence==1 else 0)
  hard(0<=target<=self.ceiling,'expanded archive position cap')
  return self.f.seek(target)
 def read(self,size=-1):
  hard(0<=size<=self.readcap and self.tell()+size<=self.ceiling,'archive parser metadata/read cap')
  return self.f.read(size)
def inspect_inventory(path,pkg,limits,global_allowance):
 records=[];groups=collections.defaultdict(list);raw_total=0;global_issues=[];root_headers=0;package_json=[];complete=False
 maxmembers=min(limits['maxTarMemberEach'],global_allowance['members'])
 maxbytes=min(limits['maxTarRawDeclaredEach'],global_allowance['bytes'])
 duplicate_evidence=[];tail_bytes=None
 def evidence():
  return {'scanComplete':complete,'validatedZeroTailBytes':tail_bytes,'rawMembers':len(records),'canonicalPathCount':len(groups),'rawDeclaredBytes':raw_total,'rawRecords':records,'unsafeIssues':global_issues,'packageIdentityHeaders':package_json,'duplicateGroups':duplicate_evidence}
 try:
  # Seekable gzip makes the actual two-zero-block tar terminator and gzip EOF/CRC checkable.
  # Otherwise tarfile may treat an invalid later header as ordinary EOF.
  expanded_cap=maxbytes+maxmembers*1024+limits['maxTarMetadataOverheadEach']+limits['maxTarZeroTailBytes']+65536
  with gzip.open(path,'rb')as gz,tarfile.open(fileobj=BoundedTarInput(gz,expanded_cap,limits['maxTarParserReadBytes']),mode='r:')as t:
   for i,m in enumerate(t,1):
    hard(i<=maxmembers and isinstance(m.size,int) and m.size>=0,'raw header/member cap or invalid declared size')
    raw_total+=m.size;hard(raw_total<=maxbytes,'raw declared bytes cap')
    issues=[];canonical=None;k=kind(m)
    if k=='dir' and m.name in ('.','./'):
     root_headers+=1;canonical='.'
     if root_headers>1:issues.append('duplicate inert root header')
    else:
     try:canonical=strict.clean(m.name)
     except RuntimeError as e:issues.append('unsafe path: '+str(e))
    if canonical is not None and canonical!='.' and not (canonical=='package' or canonical.startswith('package/')):issues.append('outside package prefix')
    if canonical is not None and ('/node_modules/' in canonical or canonical.endswith('/node_modules')):issues.append('embedded dependency closure')
    if canonical=='package' and k!='dir':issues.append('package root not directory')
    if m.mode&0o7000:issues.append('special permission bits')
    if k in ('symlink','hardlink','special-or-nonstandard'):issues.append('nonregular unsafe type; no link resolution')
    if m.sparse is not None or any(key.startswith('GNU.sparse') for key in m.pax_headers):issues.append('nonordinary sparse archive member')
    if k=='dir' and (m.size!=0 or m.linkname):issues.append('directory with declared data/link')
    if k=='regular' and m.linkname:issues.append('regular header linkname')
    row=raw_header(m,i,canonical,k);row['sha256']=None;row['issues']=issues;records.append(row)
    if canonical is not None:groups[canonical].append(row)
    if issues:
     global_issues.append({'ordinal':i,'rawPath':m.name,'issues':issues})
     raise HardStop('unsafe archive member: '+', '.join(issues))
    capture=bytearray() if canonical=='package/package.json' and k=='regular' else None
    if canonical=='package/package.json' and (k!='regular' or package_json):
     issues.append('package identity header must be one ordinary regular member');global_issues.append({'ordinal':i,'rawPath':m.name,'issues':issues})
     raise HardStop('ambiguous or nonregular package identity header')
    if k=='regular':
     f=t.extractfile(m);hard(f is not None,'regular member unavailable')
     h=hashlib.sha256();size=0
     for b in iter(lambda:f.read(1024*1024),b''):
      size+=len(b);hard(size<=m.size,'regular data exceeds header');h.update(b)
      if capture is not None:
       hard(len(capture)+len(b)<=limits['maxPackageJsonBytes'],'package metadata cap');capture.extend(b)
     hard(size==m.size,'regular bytes differ from header');row['sha256']=h.hexdigest()
     if capture is not None:
      try:q=json.loads(capture)
      except (ValueError,UnicodeError)as e:
       issues.append('package JSON unreadable');global_issues.append({'ordinal':i,'rawPath':m.name,'issues':issues})
       raise HardStop('malformed package JSON: '+type(e).__name__) from e
      if not(isinstance(q,dict)and q.get('name')==pkg['name']and q.get('version')==pkg['version']):
       issues.append('official locked package identity mismatch');global_issues.append({'ordinal':i,'rawPath':m.name,'issues':issues})
       raise HardStop('official locked package identity mismatch')
      package_json.append({'ordinal':i,'name':q['name'],'version':q['version']})
   hard(len(records)>0,'empty archive')
   hard(len(package_json)==1,'missing or ambiguous readable package identity')
   # All ordinary regular and directory records have been scanned. No file may be a parent of another.
   for n in groups:
    if n=='.':continue
    for ancestor in strict.PurePosixPath(n).parents:
     a=str(ancestor)
     if a in groups and any(entry['kind']!='dir' for entry in groups[a]):
      global_issues.append({'ordinal':None,'rawPath':n,'issues':['member under non-directory ancestor: '+a]})
      raise HardStop('unsafe file/directory hierarchy')
   t.fileobj.seek(t.offset);tail_bytes=0
   for b in iter(lambda:t.fileobj.read(1024*64),b''):
    tail_bytes+=len(b)
    hard(tail_bytes<=limits['maxTarZeroTailBytes'] and not any(b),'invalid archive terminator or tail cap')
   hard(tail_bytes>=1024 and tail_bytes%512==0,'missing/truncated two-block archive terminator')
  duplicates={k:v for k,v in groups.items()if len(v)>1}
  for k,v in duplicates.items():
   if not all(r['kind']=='regular' and r['sha256'] is not None and not r['issues'] for r in v):
    global_issues.append({'ordinal':None,'rawPath':k,'issues':['duplicate is not ordinary regular files']})
    raise HardStop('unsafe nonregular duplicate group')
  comparisons=compare_duplicate_payloads(path,duplicates,limits['maxDuplicateFirstBytesInMemory'])
  excluded={'ordinal','rawPath','canonicalPath','offset','offsetData','sha256','issues'}
  for k,v in duplicates.items():
   header0={x:y for x,y in v[0].items()if x not in excluded}
   same=all({x:y for x,y in r.items()if x not in excluded}==header0 for r in v)
   comp=comparisons.get(k,[])
   hard(len(comp)==len(v)-1,'missing duplicate byte comparisons')
   actual_equal=all(x['actualBytesEqual'] for x in comp)
   duplicate_evidence.append({'canonicalPath':k,'rawCount':len(v),'rawRecords':v,'samePhysicalMetadataExcludingRawPathOrdinalOffsets':same,'actualByteComparisons':comp,'allActualBytesEqual':actual_equal,'exactHarmlessAliasEvidenceOnly':same and actual_equal,'automaticallyAccepted':False})
  complete=True
  return evidence()
 except Exception as e:
  # Preserve the scan prefix, never continue a parser/identity/cap/unsafe fault.
  err=HardStop(str(e) if isinstance(e,HardStop)else 'archive parser/inspection fault: '+type(e).__name__+': '+str(e),evidence())
  raise err from e
def classify_verified(path,pkg,limits,allowance):
 inventory=inspect_inventory(path,pkg,limits,allowance)
 def guard(c,m):
  if not c:raise HardStop(m,inventory)
 guard(inventory['scanComplete'] and not inventory['unsafeIssues'] and len(inventory['packageIdentityHeaders'])==1,'incomplete or unsafe package inventory')
 # The unchanged strict R2 gate is authoritative. Only this one known strict failure may continue.
 try:
  m=strict.inspect_tar(path,min(limits['maxTarRawDeclaredEach'],allowance['bytes']),min(limits['maxTarMemberEach'],allowance['members']),False,pkg)
 except Exception as e:
  if not (type(e)is RuntimeError and str(e)=='duplicate member/cap' and not strict.agent_base_selected(pkg) and inventory['duplicateGroups']):
   raise HardStop('non-continuable strict inspection fault: '+type(e).__name__+': '+str(e),inventory) from e
  return {'inventory':inventory,'strictAccepted':False,'strictError':str(e),'strictManifest':None,'accepted':False,'classification':'rejected-not-accepted','continuationClass':'integrity-verified complete safe ordinary regular duplicate only'}
 # No new alias acceptance, even if future strict code were to incorrectly pass an unknown duplicate.
 guard(not inventory['duplicateGroups'] or strict.agent_base_selected(pkg),'unexpected unknown duplicate accepted by strict gate')
 return {'inventory':inventory,'strictAccepted':True,'strictError':None,'strictManifest':{'membersSHA256':m['membersSHA256'],'memberCount':len(m['members']),'rawRegularBytes':m['totalRegularBytes'],'canonicalAliasProof':m.get('canonicalAliasProof')},'accepted':True,'classification':'strict-pass','continuationClass':None}
def main():
 ap=argparse.ArgumentParser();ap.add_argument('--admission',required=True);ap.add_argument('--out',required=True);a=ap.parse_args()
 admission=json.loads(Path(a.admission).read_text())
 need(admission.get('officialBound') is True and admission.get('independentGO') is True and admission.get('phase')=='npm-inventory-only' and admission.get('product') is False,'missing independently bound inventory admission')
 need(os.environ.get('GITHUB_ACTIONS')=='true' and os.environ.get('RUNNER_OS')=='Linux' and os.environ.get('R70S_REMOTE_GO')=='root-approved-r70s-npm-inventory-only','explicit separate CI GO required')
 p,c=pins();limits=p['limits'];root=Path(a.out).resolve();root.mkdir(parents=True,exist_ok=False);out=root/'control';out.mkdir();tarroot=root/'integrity-verified-or-partial';tarroot.mkdir();rejected=out/'rejected-archives';rejected.mkdir()
 receipt={'scope':'131 official lock npm archive inventory only, strict acceptance separate; no source/SDK/Node GET, no extraction/exec/npm/SDK/build','startJST':now(),'inventoryComplete':False,'overallStrictPass':False,'downloadedCodeExecuted':False,'sourceSdkNodeDownloads':0,'packages':[],'hostPythonVersion':sys.version,'hostPythonExecutableSHA256':sha(Path(sys.executable).resolve()),'runnerImageOS':os.environ.get('ImageOS'),'runnerImageVersion':os.environ.get('ImageVersion'),'product':False}
 compressed=0;rawbytes=0;members=0
 try:
  hard(shutil.disk_usage(root).free>=limits['minStartFreeGiB']*1024**3,'runner minimum disk at start')
  for ordinal,q in enumerate(c['uniqueTarballs'],1):
   hard(shutil.disk_usage(root).free>=limits['minDiskFloorGiB']*1024**3,'runner disk floor')
   remain=limits['maxTarCompressedTotal']-compressed;hard(remain>0,'total npm compressed byte cap')
   file=tarroot/(q['key']+'.tgz')
   partial={'ordinal':ordinal,'key':q['key'],'name':q['name'],'version':q['version'],'url':q['resolved'],'expectedSHA512':q['integrity'],'integrityVerified':False,'classification':'not-inspected'}
   receipt['packages'].append(partial);dump(out/'inventory-receipt.json',receipt)
   try:
    arch=download_locked(q,file,min(limits['maxTarCompressedEach'],remain))
    hard(arch.get('integrityVerified') is True,'download did not verify pinned integrity')
   except Exception as e:
    partial.update(classification='hard-stop-unverified-archive',fault=str(e),faultType=type(e).__name__,archivePreserved=False)
    dump(out/'inventory-receipt.json',receipt);raise HardStop(str(e)) from e
   compressed+=arch['bytes']
   partial.update(archive=arch,integrityVerified=True);dump(out/'inventory-receipt.json',receipt)
   try:
    if strict.agent_base_selected(q):hard(arch['sha256']==strict.AGENT_BASE_R2['archiveSHA256'],'prior agent-base exact archive SHA differs; integrity incident, stop')
    allowance={'bytes':limits['maxTarRawDeclaredTotal']-rawbytes,'members':limits['maxTarMembersTotal']-members}
    hard(min(allowance.values())>0,'global unpacked/member cap')
    obs=classify_verified(file,q,limits,allowance)
   except Exception as e:
    # Parse/cap/identity/transport conditions never become a per-package continuation.
    # Only already-integrity-verified bytes can be preserved.
    shutil.move(file,rejected/file.name)
    failure={'ordinal':ordinal,'archive':arch,'classification':'hard-stop-verified-archive','accepted':False,'fault':str(e),'faultType':type(e).__name__,'scanEvidence':getattr(e,'evidence',None)}
    qfile=out/(q['key']+'.failure.json');dump(qfile,failure)
    partial.update(classification='hard-stop-verified-archive',accepted=False,fault=str(e),faultType=type(e).__name__,archivePreserved=True,failureEvidenceSHA256=sha(qfile))
    dump(out/'inventory-receipt.json',receipt)
    raise HardStop(str(e),getattr(e,'evidence',None)) from e
   rawbytes+=obs['inventory']['rawDeclaredBytes'];members+=obs['inventory']['rawMembers']
   hard(rawbytes<=limits['maxTarRawDeclaredTotal'] and members<=limits['maxTarMembersTotal'],'global raw cap')
   evidence={'ordinal':ordinal,'archive':arch,**obs}
   qfile=out/(q['key']+'.inventory.json');dump(qfile,evidence)
   partial.update(classification=obs['classification'],strictAccepted=obs['strictAccepted'],accepted=obs['accepted'],strictError=obs['strictError'],inventorySHA256=sha(qfile),rawMembers=obs['inventory']['rawMembers'],rawDeclaredBytes=obs['inventory']['rawDeclaredBytes'],duplicateGroupCount=len(obs['inventory']['duplicateGroups']))
   if not obs['accepted']:
    shutil.move(file,rejected/file.name);partial['archivePreserved']=True
   else:
    # Exact digest and inventory held; accepted tar is unnecessary for raw report (no execution).
    file.unlink();partial['archivePreserved']=False
   dump(out/'inventory-receipt.json',receipt)
  hard(len(receipt['packages'])==131,'inventory incomplete count')
  receipt['inventoryComplete']=True
  receipt['overallStrictPass']=all(q.get('accepted')for q in receipt['packages'])
 except Exception as e:
  receipt['hardStop']=str(e);raise
 finally:
  receipt['endJST']=now();receipt['integrityVerifiedCount']=sum(q.get('integrityVerified')is True for q in receipt['packages']);receipt['inventoryInspectedCount']=sum(q['classification']in ('strict-pass','rejected-not-accepted')for q in receipt['packages']);receipt['strictAcceptedCount']=sum(q.get('accepted')is True for q in receipt['packages']);receipt['rejectedCount']=sum(q['classification']=='rejected-not-accepted'for q in receipt['packages']);receipt['compressedBytes']=compressed;receipt['rawDeclaredBytes']=rawbytes;receipt['rawMembers']=members
  dump(out/'inventory-receipt.json',receipt)
 if not receipt['overallStrictPass']:raise RuntimeError('inventory complete; one or more packages rejected by unchanged strict gate (NG, not accepted)')
if __name__=='__main__':main()
