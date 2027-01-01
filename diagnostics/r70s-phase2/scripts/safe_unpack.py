"""Exact manifested materialization only inside authorized isolated runner. No extractall, no code execution."""
import hashlib,os,stat,tarfile
from pathlib import Path,PurePosixPath
from phase2_contract import BASE,need,load,sha_file,digest
from strict_three_exact import clean,target
from npmraw import kind,raw_header
def parent_dirs(root,n):
 parents=list(PurePosixPath(n).parents)
 for q in reversed(parents):
  if str(q)=='.':continue
  p=root/str(q)
  if p.exists()or p.is_symlink():need(p.is_dir()and not p.is_symlink(),'unsafe output ancestor')
  else:p.mkdir(mode=0o700)
def write_or_hash(t,m,dest,expected,write):
 f=t.extractfile(m);need(f is not None,'regular data unavailable')
 h=hashlib.sha256();size=0
 out=open(dest,'xb')if write else None
 try:
  for chunk in iter(lambda:f.read(1024*1024),b''):
   size+=len(chunk);need(size<=expected['bytes'],'regular data overflow');h.update(chunk)
   if out:out.write(chunk)
 finally:
  if out:out.close()
 need(size==expected['bytes']and h.hexdigest()==expected['sha256'],'materialized regular data differs')
 if write:dest.chmod(expected['mode'])
 return h.hexdigest()
def alias_proof(package,manifest,inventory):
 p=manifest.get('canonicalAliasProof')
 if p is None:
  if inventory is not None:need(not inventory['duplicateGroups']and all(r['rawPath']==r['canonicalPath']for r in inventory['rawRecords']),'unapproved npm alias/duplicate')
  return None
 need(package is not None and inventory is not None,'alias outside exact npm')
 frozen=load(BASE/'locks/exact-three-canonical-manifests.json');need(package['key']in frozen and manifest==frozen[package['key']],'unapproved alias canonical manifest')
 skip=p['discardedAliasOrdinal'];keep=p['canonicalOrdinal']
 need((package['name'],package['version'],skip,keep)in (('agent-base','7.1.4',3,4),('http-proxy-agent','7.0.2',2,3),('https-proxy-agent','7.0.6',2,3))and p['duplicateCount']==1 and p['exactPairBytesEqual'],'unapproved alias pair')
 rows=inventory['rawRecords'];need(len(rows)==p['rawMemberCount']and len(inventory['duplicateGroups'])==1 and rows[skip-1]['canonicalPath']==rows[keep-1]['canonicalPath']==p['canonicalPath']and rows[skip-1]['sha256']==rows[keep-1]['sha256']==p['rawAliases'][0]['sha256'],'alias raw proof differs')
 return p
def verify_realized(root,manifest):
 want=manifest['members'];actual=set();implicit={str(q)for n in want for q in PurePosixPath(n).parents if str(q)!='.'and str(q)not in want}
 for base,dirs,files in os.walk(root,followlinks=False):
  for n in dirs+files:actual.add(str((Path(base)/n).relative_to(root)))
 need(actual==set(want)|implicit,'realized member set differs')
 for n in implicit:
  p=root/n;need(p.is_dir()and not p.is_symlink(),'implicit directory not safe')
 for n,m in want.items():
  p=root/n;k=m['kind']
  if k=='file':need(p.is_file()and not p.is_symlink()and p.stat().st_size==m['bytes']and sha_file(p)==m['sha256']and stat.S_IMODE(p.stat().st_mode)==m['mode'],'realized file differs '+n)
  elif k=='dir':need(p.is_dir()and not p.is_symlink()and stat.S_IMODE(p.stat().st_mode)==m['mode'],'realized directory differs '+n)
  elif k=='symlink':need(p.is_symlink()and os.readlink(p)==m['link']and p.resolve(strict=True).is_relative_to(root.resolve()),'realized symlink differs '+n)
  elif k=='hardlink':need(p.is_file()and not p.is_symlink()and os.path.samestat(p.stat(),(root/m['resolved']).stat())and stat.S_IMODE(p.stat().st_mode)==m['mode'],'realized hardlink differs '+n)
  else:raise RuntimeError('unknown realized kind')
 return len(actual)
def materialize(archive,root,manifest,inventory=None,package=None):
 members=manifest['members'];p=alias_proof(package,manifest,inventory);skip=p['discardedAliasOrdinal']if p else -1;keep=p['canonicalOrdinal']if p else -1
 if inventory is not None:need(inventory['scanComplete']and not inventory['unsafeIssues'],'incomplete/unsafe npm inventory')
 root.mkdir(parents=True,exist_ok=False);dirs=[];links=[];seen=set();skips=[];root_seen=None;count=0
 with tarfile.open(archive,'r|*')as t:
  for ordinal,m in enumerate(t,1):
   count=ordinal
   need(isinstance(m.size,int)and m.size>=0 and not m.mode&0o7000,'unsafe materialization header')
   n='.'if m.isdir()and m.name in ('.','./')else clean(m.name)
   if inventory is not None:
    need(ordinal<=len(inventory['rawRecords']),'unexpected npm raw ordinal')
    rec=inventory['rawRecords'][ordinal-1];h=raw_header(m,ordinal,n,kind(m))
    need(all(rec.get(k)==v for k,v in h.items())and not rec['issues'],'raw npm header changed before materialization')
   if n=='.':
    need(root_seen is None and m.isdir()and m.size==0 and not m.linkname,'unsafe root directory header')
    root_seen={'mode':m.mode&0o777};continue
   if ordinal==skip:
    need(p is not None and n==p['canonicalPath']and m.type==tarfile.REGTYPE and m.name!=n,'wrong exact alias skip')
    exp=members[n];need(write_or_hash(t,m,None,exp,False)==rec['sha256'],'exact skipped alias bytes differ')
    skips.append(ordinal);continue
   need(n in members and n not in seen,'unexpected duplicate/materialization path')
   if inventory is not None:need(n==m.name,'unexpected noncanonical selected npm path')
   if ordinal==keep:need(p is not None and n==p['canonicalPath'],'wrong selected exact ordinal')
   exp=members[n];seen.add(n)
   need(m.mode&0o777==exp['mode'],'materialization mode mismatch')
   dest=root/n;parent_dirs(root,n)
   if exp['kind']=='file':
    need(m.type in (tarfile.REGTYPE,tarfile.AREGTYPE)and m.isfile()and m.sparse is None and not m.linkname and m.size==exp['bytes'],'materialization file header mismatch')
    h=write_or_hash(t,m,dest,exp,True)
    if inventory is not None:need(h==rec['sha256'],'materialization raw content differs')
   elif exp['kind']=='dir':
    need(m.isdir()and m.size==0 and not m.linkname,'materialization dir header mismatch')
    if dest.exists():need(dest.is_dir()and not dest.is_symlink(),'directory path occupied')
    else:dest.mkdir(mode=0o700)
    dirs.append((dest,exp['mode']))
   elif exp['kind']in ('symlink','hardlink'):
    need(inventory is None and ((m.issym()and exp['kind']=='symlink')or(m.islnk()and exp['kind']=='hardlink')) and m.size==0 and m.linkname==exp['link']and target(n,m.linkname,m.issym())==exp['resolved'],'materialization link mismatch')
    links.append((n,exp))
   else:raise RuntimeError('unexpected materialization type')
 need(seen==set(members)and root_seen==manifest.get('rootHeader'),'materialization map/root differs')
 if inventory is not None:need(count==len(inventory['rawRecords'])and skips==([skip]if p else []),'materialization raw count/alias mismatch')
 # All real regular files/directories first, then verified internal links. No member can be written through a symlink.
 for n,x in links:
  dest=root/n;need(not dest.exists()and not dest.is_symlink(),'link path occupied')
  if x['kind']=='hardlink':need((root/x['resolved']).is_file()and not (root/x['resolved']).is_symlink(),'hardlink target not real file');os.link(root/x['resolved'],dest)
  else:os.symlink(x['link'],dest)
 for dest,mode in sorted(dirs,key=lambda d:len(d[0].parts),reverse=True):dest.chmod(mode)
 if root_seen:root.chmod(root_seen['mode'])
 count_realized=verify_realized(root,manifest)
 return {'materializedUniqueMembers':len(members),'actualFileDirLinkCount':count_realized,'rawOrdinals':count,'skippedAliasOrdinals':skips,'verifiedRealizedExact':True}
