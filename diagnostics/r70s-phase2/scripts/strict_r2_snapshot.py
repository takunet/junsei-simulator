"""Exact read-only R2 npm strict policy snapshot. No network, SDK, source or main function."""
import base64,hashlib,io,json,posixpath,tarfile,datetime
from pathlib import Path,PurePosixPath
JST=datetime.timezone(datetime.timedelta(hours=9))
def load(p):return json.loads(Path(p).read_bytes())
def dump(p,v):Path(p).write_text(json.dumps(v,ensure_ascii=False,sort_keys=True,indent=2)+'\n')
def canon(v):return json.dumps(v,ensure_ascii=False,sort_keys=True,separators=(',',':')).encode()
def digest(v):return hashlib.sha256(canon(v)).hexdigest()
def sha_file(p):
 h=hashlib.sha256()
 with open(p,'rb') as f:
  for b in iter(lambda:f.read(1024*1024),b''):h.update(b)
 return h.hexdigest()
def need(c,msg):
 if not c:raise RuntimeError(msg)
def clean(name):
 need(isinstance(name,str) and name and '\x00' not in name and '\\' not in name and not name.startswith('/'),'unsafe archive path')
 n=posixpath.normpath(name)
 need(n not in ('','.','..') and not n.startswith('../') and ':' not in PurePosixPath(n).parts[0],'unsafe archive relative path')
 need(not any(p=='..' for p in PurePosixPath(name).parts),'archive traversal')
 return n
def target(name,link,symlink):
 need(isinstance(link,str) and link and not link.startswith('/') and '\x00' not in link and '\\' not in link,'unsafe link')
 n=posixpath.normpath(posixpath.join(posixpath.dirname(name),link) if symlink else link)
 return clean(n)
# R70-S R2: one locked archive and one exact pair of regular-file headers.
# No normalisation exemption for any other archive/path. Both raw records count against caps.
AGENT_BASE_R2 = {'package': {'key': '7a799f568a230f0853301906451ed1816fc47a53f67362542fb12ba70bd00238', 'resolved': 'https://registry.npmjs.org/agent-base/-/agent-base-7.1.4.tgz', 'integrity': 'sha512-MnA+YT8fwfJPgBx3m60MNqakm30XOkyIoH1y6huTQvC0PwZG7ki8NacLBcrPbNoo8vEZy7Jpuk7+jMO+CUovTQ==', 'name': 'agent-base', 'version': '7.1.4'}, 'archiveBytes': 7812, 'archiveSHA256': '7dd4a61668a9a4e8d4e903f1a254f94d53dafd3f316f2b9b597c5ad8c79cb57e', 'archiveIntegrity': 'sha512-MnA+YT8fwfJPgBx3m60MNqakm30XOkyIoH1y6huTQvC0PwZG7ki8NacLBcrPbNoo8vEZy7Jpuk7+jMO+CUovTQ==', 'rawMembers': 12, 'uniqueMembers': 11, 'canonicalPath': 'package/dist/index.js', 'duplicateBytes': 7324, 'duplicateSHA256': 'c6503bd5e007db8b73fedf07b6eaaf4a94d5541953f0d06c8a17d1644c29a0c5', 'rawAliases': [{'ordinal': 3, 'rawPath': 'package/./dist/index.js', 'canonicalPath': 'package/dist/index.js', 'type': '0', 'kind': 'regular', 'mode': 420, 'size': 7324, 'uid': 0, 'gid': 0, 'mtime': 499162500, 'uname': '', 'gname': '', 'devmajor': 0, 'devminor': 0, 'paxHeaders': {}, 'link': '', 'offset': 5120, 'offsetData': 5632, 'sha256': 'c6503bd5e007db8b73fedf07b6eaaf4a94d5541953f0d06c8a17d1644c29a0c5'}, {'ordinal': 4, 'rawPath': 'package/dist/index.js', 'canonicalPath': 'package/dist/index.js', 'type': '0', 'kind': 'regular', 'mode': 420, 'size': 7324, 'uid': 0, 'gid': 0, 'mtime': 499162500, 'uname': '', 'gname': '', 'devmajor': 0, 'devminor': 0, 'paxHeaders': {}, 'link': '', 'offset': 13312, 'offsetData': 13824, 'sha256': 'c6503bd5e007db8b73fedf07b6eaaf4a94d5541953f0d06c8a17d1644c29a0c5'}]}
def agent_base_selected(package):
 return package is not None and (package.get('key')==AGENT_BASE_R2['package']['key'] or (package.get('name')=='agent-base' and package.get('version')=='7.1.4'))
def validate_agent_pair(first,second,first_bytes,second_bytes):
 q=AGENT_BASE_R2
 need([first,second]==q['rawAliases'],'agent-base R2 exact raw headers/ordinals/hash mismatch')
 need(first_bytes==second_bytes and len(first_bytes)==q['duplicateBytes'] and hashlib.sha256(first_bytes).hexdigest()==q['duplicateSHA256'],'agent-base R2 exact duplicate bytes mismatch')
 return True
def agent_header(m,ordinal,n,h):
 return {'ordinal':ordinal,'rawPath':m.name,'canonicalPath':n,'type':m.type.decode('ascii'),'kind':'regular','mode':m.mode,'size':m.size,'uid':m.uid,'gid':m.gid,'mtime':m.mtime,'uname':m.uname,'gname':m.gname,'devmajor':m.devmajor,'devminor':m.devminor,'paxHeaders':m.pax_headers,'link':m.linkname,'offset':m.offset,'offsetData':m.offset_data,'sha256':h}
def inspect_locked_agent_base_r2(path,max_total,max_members,allow_links,package):
 q=AGENT_BASE_R2
 need(package==q['package'] and allow_links is False,'agent-base R2 exact locked identity/no-links mismatch')
 need(Path(path).stat().st_size==q['archiveBytes'],'agent-base R2 exact archive length mismatch')
 raw=Path(path).read_bytes()
 need(hashlib.sha256(raw).hexdigest()==q['archiveSHA256'] and 'sha512-'+base64.b64encode(hashlib.sha512(raw).digest()).decode()==q['archiveIntegrity'],'agent-base R2 exact archive SHA256/SHA512 mismatch')
 import io
 members={};records=[];raw_total=0;small_json=None;alias=None;alias_bytes=None;pair_ok=False
 with tarfile.open(fileobj=io.BytesIO(raw),mode='r|*') as t:
  for ordinal,m in enumerate(t,1):
   need(ordinal<=max_members and ordinal<=q['rawMembers'],'agent-base R2 raw member cap')
   n=clean(m.name)
   need(m.type==tarfile.REGTYPE and m.isfile() and not (m.mode&0o7000) and not m.linkname,'agent-base R2 only regular non-link headers')
   need(n.startswith('package/') and '/node_modules/' not in n and not n.endswith('/node_modules'),'agent-base R2 path/closure')
   raw_total+=m.size;need(raw_total<=max_total,'unpacked bytes cap')
   f=t.extractfile(m);need(f is not None,'unreadable regular file')
   data=f.read(m.size+1);need(len(data)==m.size,'member size mismatch')
   h=hashlib.sha256(data).hexdigest();row=agent_header(m,ordinal,n,h);records.append(row)
   x={'mode':m.mode&0o777,'kind':'file','bytes':len(data),'sha256':h}
   if ordinal==3:
    need(row==q['rawAliases'][0] and n not in members and alias is None,'agent-base R2 first exact alias mismatch')
    alias=row;alias_bytes=data
    continue  # preserved in raw records; never materialized into canonical member map
   if ordinal==4:
    need(alias is not None and alias_bytes is not None and not pair_ok and n not in members,'agent-base R2 canonical peer state')
    pair_ok=validate_agent_pair(alias,row,alias_bytes,data)
   else:
    need(n==m.name and n!=q['canonicalPath'] and n not in members,'agent-base R2 other alias/duplicate forbidden')
   members[n]=x
   if n=='package/package.json':small_json=json.loads(data)
 need(pair_ok and len(records)==q['rawMembers'] and len(members)==q['uniqueMembers'] and q['canonicalPath'] in members,'agent-base R2 exactly one approved pair required')
 need(small_json and small_json['name']==package['name'] and small_json['version']==package['version'],'npm tar identity differs from lock')
 canonical_bytes=sum(x['bytes'] for x in members.values())
 need(raw_total-canonical_bytes==q['duplicateBytes'],'agent-base R2 raw/canonical accounting mismatch')
 proof={'scope':'only exact locked agent-base@7.1.4; raw two identical regular headers; canonical ordinal4 once','archiveSHA256':q['archiveSHA256'],'archiveIntegrity':q['archiveIntegrity'],'rawMemberCount':len(records),'canonicalMemberCount':len(members),'rawRegularBytes':raw_total,'canonicalRegularBytes':canonical_bytes,'duplicateCount':1,'duplicateBytes':q['duplicateBytes'],'canonicalOrdinal':4,'discardedAliasOrdinal':3,'canonicalPath':q['canonicalPath'],'rawRecords':records,'rawAliases':[records[2],records[3]],'exactPairBytesEqual':True,'futureExtractionMustSelectOnlyCanonicalOrdinal4':True}
 return {'members':members,'totalRegularBytes':raw_total,'membersSHA256':digest({'rootHeader':None,'members':members,'canonicalAliasProof':proof}),'rootHeader':None,'packageJson':{k:small_json.get(k) for k in ('name','version','bin','scripts')},'canonicalAliasProof':proof}
def inspect_tar(path,max_total,max_members,allow_links,package=None):
 if agent_base_selected(package):return inspect_locked_agent_base_r2(path,max_total,max_members,allow_links,package)
 members={};total=0;small_json=None;root_header=None
 with tarfile.open(path,'r|*') as t:
  for m in t:
   # GNU tar may include the inert "." directory header before the real tree.
   if m.isdir() and m.name in ('.','./'):
    need(root_header is None and not (m.mode&0o7000),'duplicate/unsafe root directory header')
    root_header={'mode':m.mode&0o777}
    continue
   n=clean(m.name)
   need(n not in members and len(members)<max_members,'duplicate member/cap')
   need(not (m.mode&0o7000),'special permission bit')
   x={'mode':m.mode&0o777}
   if m.isfile():
    total+=m.size;need(total<=max_total,'unpacked bytes cap')
    h=hashlib.sha256();size=0;capture=bytearray() if package and n=='package/package.json' else None
    f=t.extractfile(m);need(f is not None,'unreadable regular file')
    for b in iter(lambda:f.read(1024*1024),b''):
     h.update(b);size+=len(b)
     if capture is not None:
      need(len(capture)+len(b)<=1024*1024,'package metadata cap');capture.extend(b)
    need(size==m.size,'member size mismatch')
    x.update(kind='file',bytes=size,sha256=h.hexdigest())
    if capture is not None:small_json=json.loads(capture)
   elif m.isdir():x['kind']='dir'
   elif m.issym() or m.islnk():
    need(allow_links,'unexpected dependency/source link')
    x.update(kind='symlink' if m.issym() else 'hardlink',link=m.linkname,resolved=target(n,m.linkname,m.issym()))
   else:raise RuntimeError('special archive entry forbidden: '+n)
   members[n]=x
 # No later archive file may be placed through a symlink/hardlink ancestor.
 links={n for n,m in members.items() if m['kind'] in ('symlink','hardlink')}
 for n,x in members.items():
  need(not (set(str(p) for p in PurePosixPath(n).parents)&links),'archive member under link')
  if x['kind']=='hardlink':need(x['resolved'] in members and members[x['resolved']]['kind']=='file','hardlink target not a file')
 if package:
  need(all(n=='package' or n.startswith('package/') for n in members),'npm tar prefix')
  need(not any('/node_modules/' in n or n.endswith('/node_modules') for n in members),'embedded dependency closure forbidden')
  need(small_json and small_json['name']==package['name'] and small_json['version']==package['version'],'npm tar identity differs from lock')
 return {'members':members,'totalRegularBytes':total,'membersSHA256':digest({'rootHeader':root_header,'members':members}),'rootHeader':root_header,'packageJson':{k:small_json.get(k) for k in ('name','version','bin','scripts')} if small_json else None}
