"""R70-S only. Official pinned bytes acquisition / archive inspection. Never executes downloaded code."""
import argparse,base64,datetime,hashlib,json,os,platform,posixpath,shutil,subprocess,sys,sysconfig,tarfile,urllib.parse,urllib.request
from pathlib import Path,PurePosixPath
BASE=Path(__file__).resolve().parents[1]
JST=datetime.timezone(datetime.timedelta(hours=9))
def now():return datetime.datetime.now(JST).isoformat()
def load(p):return json.loads(Path(p).read_bytes())
def dump(p,v):Path(p).write_text(json.dumps(v,ensure_ascii=False,sort_keys=True,indent=2)+'\n')
def canon(v):return json.dumps(v,ensure_ascii=False,sort_keys=True,separators=(',',':')).encode()
def digest(v):return hashlib.sha256(canon(v)).hexdigest()
def sha_file(p):
 h=hashlib.sha256()
 with open(p,'rb') as f:
  for b in iter(lambda:f.read(1024*1024),b''):h.update(b)
 return h.hexdigest()
def fail_if(c,msg):
 if c:raise RuntimeError(msg)
def need(c,msg):
 if not c:raise RuntimeError(msg)
# Reflected Castagnoli CRC32C, independent of third-party packages.
def crc_table():
 t=[]
 for i in range(256):
  for _ in range(8):i=(i>>1)^0x82F63B78 if i&1 else i>>1
  t.append(i)
 return t
CT=crc_table()
def crc_update(state,b):
 for x in b:state=CT[(state^x)&255]^(state>>8)
 return state
def crc_b64(state):return base64.b64encode(((state^0xffffffff)&0xffffffff).to_bytes(4,'big')).decode()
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
def validate_source(m,s,source_map):
 prefix=s['root']+'/'
 files={n[len(prefix):]:x for n,x in m['members'].items() if n.startswith(prefix) and x['kind']=='file'}
 expected=source_map[s['key']]['allLeaves']
 need(len(files)==len(expected) and files.keys()==expected.keys(),'source leaves differ')
 for n,x in files.items():
  o=expected[n];mode='100755' if x['mode']&0o111 else '100644'
  need(x['sha256']==o['sha256'] and x['bytes']==o['bytes'] and mode==o['mode'],'source member differs: '+n)
 need(all(n==s['root'] or n.startswith(prefix) for n in m['members']),'source archive root')
 return len(files)
def host_file(path):
 p=Path(path).resolve();need(p.is_file(),'host tool missing '+str(path))
 return {'path':str(p),'bytes':p.stat().st_size,'sha256':sha_file(p)}
def tree_manifest(root,exclude_names=()):
 p=Path(root).resolve();rows={}
 for f in sorted(p.rglob('*')):
  rel=str(f.relative_to(p))
  if any(x in exclude_names for x in PurePosixPath(rel).parts) or f.suffix=='.pyc':continue
  if f.is_symlink():rows[rel]={'link':os.readlink(f)}
  elif f.is_file():rows[rel]={'bytes':f.stat().st_size,'sha256':sha_file(f)}
 return {'root':str(p),'members':rows,'sha256':digest(rows)}
def host_state():
 names=['python3','cmake','make','bash','sudo','unshare','ip','setpriv','timeout']
 tools={}
 for n in names:
  p=shutil.which(n);need(p,'preinstalled host tool missing: '+n);tools[n]=host_file(p)
 # Commands here are GitHub-hosted image's tools only, no downloaded binary.
 tools['python3']['version']=subprocess.check_output([tools['python3']['path'],'--version'],text=True).strip()
 tools['cmake']['version']=subprocess.check_output([tools['cmake']['path'],'--version'],text=True).splitlines()[0]
 py=tree_manifest(sysconfig.get_path('stdlib'),('site-packages','dist-packages','__pycache__'))
 vn=tools['cmake']['version'].split()[-1];mm='.'.join(vn.split('.')[:2])
 candidates=[Path(tools['cmake']['path']).parent.parent/'share'/('cmake-'+mm)/'Modules',Path('/usr/share')/('cmake-'+mm)/'Modules',Path('/usr/local/share')/('cmake-'+mm)/'Modules']
 roots={str(p.resolve()) for p in candidates if p.is_dir()}
 need(len(roots)==1,'CMake Modules location ambiguous/unavailable')
 cm=tree_manifest(next(iter(roots)))
 return {'imageOS':os.environ.get('ImageOS'),'imageVersion':os.environ.get('ImageVersion'),'runnerOS':os.environ.get('RUNNER_OS'),'runnerArch':os.environ.get('RUNNER_ARCH'),'platform':platform.platform(),'pythonRuntime':host_file(sys.executable),'pythonVersion':sys.version,'tools':tools,'pythonStdlib':py,'cmakeModules':cm}
class NoRedirect(urllib.request.HTTPRedirectHandler):
 def redirect_request(self,*args,**kwargs):raise RuntimeError('redirect forbidden in authority-limited acquisition')
OPENER=urllib.request.build_opener(urllib.request.ProxyHandler({}),NoRedirect())
def authority(url):
 u=urllib.parse.urlsplit(url)
 need(u.scheme=='https' and u.hostname in ('codeload.github.com','storage.googleapis.com','registry.npmjs.org') and not u.username and not u.password and not u.fragment and not u.port,'unapproved acquisition authority')
def check_gcs(headers,p):
 need(headers.get('content-length')==str(p['bytes']) and headers.get('x-goog-generation')==p['generation'] and headers.get('etag')==p['priorETag'],'SDK generation/length/etag metadata differs')
 hashes=[x.strip() for h in headers.get_all('x-goog-hash') or [] for x in h.split(',')]
 need('crc32c='+p['crc32cBase64'] in hashes,'SDK HEAD CRC32C differs')
 if 'md5Base64' in p:need('md5='+p['md5Base64'] in hashes,'Node HEAD MD5 differs')
 return {'content-length':headers.get('content-length'),'generation':headers.get('x-goog-generation'),'etag':headers.get('etag'),'hashes':hashes}
def receive(p,file,maxsize,expected_sha=None):
 url=p.get('url') or p['resolved'];authority(url)
 head=None
 if p.get('generation'):
  with OPENER.open(urllib.request.Request(url,method='HEAD',headers={'Accept-Encoding':'identity'}),timeout=60) as r:
   need(r.status==200 and r.geturl()==url,'SDK HEAD URL/status');head=check_gcs(r.headers,p)
 h=hashlib.sha256();h512=hashlib.sha512();md=hashlib.md5();crc=0xffffffff;size=0
 with OPENER.open(urllib.request.Request(url,headers={'Accept-Encoding':'identity'}),timeout=90) as r:
  need(r.status==200 and r.geturl()==url and not r.headers.get('Content-Encoding'),'GET URL/status/encoding')
  getmeta=check_gcs(r.headers,p) if p.get('generation') else {'content-length':r.headers.get('content-length'),'etag':r.headers.get('etag')}
  with open(file,'xb') as f:
   while True:
    b=r.read(1024*1024)
    if not b:break
    size+=len(b);need(size<=maxsize,'download size cap')
    h.update(b);h512.update(b)
    if p.get('generation'):
     crc=crc_update(crc,b);md.update(b)
    f.write(b)
 actual=h.hexdigest()
 if p.get('bytes') is not None:need(size==p['bytes'],'artifact size differs')
 if p.get('sha256') or expected_sha:need(actual==(p.get('sha256') or expected_sha),'artifact SHA256 differs')
 if p.get('integrity'):need('sha512-'+base64.b64encode(h512.digest()).decode()==p['integrity'],'lockfile SHA512 differs')
 if p.get('generation'):
  need(crc_b64(crc)==p['crc32cBase64'],'SDK actual CRC32C differs')
  if 'md5Base64'in p:need(base64.b64encode(md.digest()).decode()==p['md5Base64'],'Node actual MD5 differs')
  need(head==getmeta,'HEAD/GET metadata differs')
 return {'url':url,'bytes':size,'sha256':actual,'sha512Hex':h512.hexdigest(),'crc32cBase64':crc_b64(crc) if head else None,'HEAD':head,'GET':getmeta}
def verify_inputs():
 p=load(BASE/'pins.json')
 for n,h in p['lockInputs'].items():need(sha_file(BASE/'locks'/n)==h,'frozen lock input changed')
 return p,load(BASE/'locks/npm-closure.json'),load(BASE/'locks/official-source-sha-map.json')
def main():
 ap=argparse.ArgumentParser();ap.add_argument('--phase',choices=['acquire-only'],required=True);ap.add_argument('--out',required=True);ap.add_argument('--admission',required=True);ap.add_argument('--approved-acquisition');args=ap.parse_args()
 p,npm,source=verify_inputs()
 a=load(args.admission);need(a.get('officialBound') is True and a.get('independentGO') is True and a.get('phase')==args.phase and a.get('product') is False,'no approved bound diagnostic')
 need(os.environ.get('GITHUB_ACTIONS')=='true' and os.environ.get('RUNNER_OS')=='Linux' and os.environ.get('R70S_REMOTE_GO')=='root-approved-r70s-acquire-r2-only','explicit CI phase GO required')
 approved=None
 if args.phase=='build-input-only':
  need(args.approved_acquisition and a.get('approvedAcquisitionSHA256'),'missing independently approved acquisition digest')
  need(sha_file(args.approved_acquisition)==a['approvedAcquisitionSHA256'],'approved receipt SHA differs');approved=load(args.approved_acquisition)
  need(approved.get('success') and approved.get('downloadedCodeExecuted') is False and approved.get('phase')=='acquire-only','invalid old receipt')
 out=Path(args.out).resolve();out.mkdir(parents=True,exist_ok=False);control=out/'control';control.mkdir();raw=out/'bytes';raw.mkdir()
 receipt={'scope':'R70S official bytes only; no downloaded executable, npm lifecycle, CMake, native simulation','phase':args.phase,'startJST':now(),'success':False,'downloadedCodeExecuted':False,'artifacts':{},'product':False}
 try:
  need(shutil.disk_usage(out).free>=p['limits']['minStartFreeGiB']*(1024**3),'runner disk floor at start')
  host=host_state();dump(control/'host-manifest.json',host)
  host_hash=digest(host);receipt['hostManifestSHA256']=host_hash
  tool_closure={k:v for k,v in host.items() if k!='platform'}
  receipt['hostToolAndImageClosureSHA256']=digest(tool_closure)
  if approved:need(receipt['hostToolAndImageClosureSHA256']==approved['hostToolAndImageClosureSHA256'],'host preinstalled tool/image closure changed; stop for independent review')
  all_jobs=[(s['key'],s,s['bytes'],p['limits']['maxUnpackedSDKBytes'],False,None)for s in p['source']]+[(s['key'],s,s['bytes'],p['limits']['maxUnpackedSDKBytes'] if s['key']=='sdk' else p['limits']['maxUnpackedNodeBytes'],True,None)for s in p['sdk']]+[(s['key'],s,p['limits']['maxNpmTarBytesEach'],p['limits']['maxUnpackedNpmBytesEach'],False,s)for s in npm['uniqueTarballs']]
  npm_bytes=0;npm_unpacked=0
  for key,sp,cap,max_unpacked,links,pkg in all_jobs:
   need(shutil.disk_usage(out).free>=p['limits']['minDiskFloorGiB']*(1024**3),'runner disk floor')
   dest=raw/(key+'.tar');expected=approved['artifacts'][key]['archive']['sha256'] if approved else None
   arch=receive(sp,dest,cap,expected)
   m=inspect_tar(dest,max_unpacked,p['limits']['maxMembersPerArchive'],links,pkg)
   if key in ('wrapper','native'):m['exactSourceLeaves']=validate_source(m,sp,source)
   if pkg:
    npm_bytes+=arch['bytes'];npm_unpacked+=m['totalRegularBytes'];need(npm_bytes<=p['limits']['maxNpmTarBytesAll'] and npm_unpacked<=p['limits']['maxUnpackedNpmBytesAll'],'npm closure budget')
   final={'archive':arch,'membersSHA256':m['membersSHA256'],'regularBytes':m['totalRegularBytes'],'memberCount':len(m['members']),'exactSourceLeaves':m.get('exactSourceLeaves'),'packageJson':m['packageJson']}
   if 'canonicalAliasProof' in m:final['canonicalAliasProof']=m['canonicalAliasProof']  # raw+canonical counts and both exact headers in receipt
   if approved:need(final==approved['artifacts'][key],'acquired byte/member/metadata receipt differs before build')
   dump(control/(key+'.members.json'),m)
   receipt['artifacts'][key]=final;dump(control/'acquisition-receipt.json',receipt)
  need(len(receipt['artifacts'])==135,'4 source/SDK + 131 npm closure')
  receipt['success']=True
 except Exception as e:receipt['fault']=str(e);raise
 finally:
  receipt['endJST']=now();dump(control/'acquisition-receipt.json',receipt)
if __name__=='__main__':main()
