"""Exact approved #400 bounded raw npm scan only; no download/strict acceptance/CLI."""
import collections,gzip,hashlib,json,tarfile
import strict_r2_snapshot as strict
class HardStop(RuntimeError):
 def __init__(self,message,evidence=None):super().__init__(message);self.evidence=evidence
def hard(c,m):
 if not c:raise HardStop(m)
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
