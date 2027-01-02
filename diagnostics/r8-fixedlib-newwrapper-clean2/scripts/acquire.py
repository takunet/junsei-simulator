"""R70-S only. Official pinned bytes acquisition / archive inspection. Never executes downloaded code."""
import argparse,base64,datetime,hashlib,json,os,platform,posixpath,shutil,subprocess,sys,sysconfig,tarfile,urllib.parse,urllib.request
from pathlib import Path,PurePosixPath
from strict_three_exact import inspect_tar
from npmraw import inspect_inventory
from phase2_contract import contract,run_identity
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
def verify_manifest_safety(manifest,rootprefix,allow_links):
 members=manifest['members'];need(manifest.get('rootHeader')is None or manifest['rootHeader']['mode']<=0o777,'unsafe root header')
 need(all(n==clean(n)and (n==rootprefix or n.startswith(rootprefix+'/'))for n in members),'archive root/prefix mismatch')
 links={n for n,x in members.items()if x['kind'] in ('symlink','hardlink')}
 need(allow_links or not links,'unexpected links')
 for n,x in members.items():
  need(x['kind']in ('file','dir','symlink','hardlink')and 0<=x['mode']<=0o777,'unsafe type/mode')
  need(not (set(str(p)for p in PurePosixPath(n).parents)&links),'member under link')
  need(all(str(p)not in members or members[str(p)]['kind']=='dir'for p in PurePosixPath(n).parents),'member under file')
  if x['kind']in ('symlink','hardlink'):
   need(x['resolved']==target(n,x['link'],x['kind']=='symlink') and x['resolved']in members and x['resolved'].startswith(rootprefix+'/'),'link outside exact tree')
   if x['kind']=='hardlink':need(members[x['resolved']]['kind']=='file','hardlink target must be file')
   seen={n};dest=x['resolved']
   while members[dest]['kind']=='symlink':
    need(dest not in seen,'symlink cycle');seen.add(dest);dest=members[dest]['resolved'];need(dest in members,'broken link')
 return True
def verify_npm_expected(q,arch,m,inventory,exp):
 e=exp['npm'][q['key']];need(e['package']==q,'lock package differs')
 old=e['expectedArchive'];need(arch['url']==old['url']and arch['bytes']==old['bytes']and arch['sha256']==old['sha256']and arch['GET']==old['GET'] and 'sha512-'+base64.b64encode(bytes.fromhex(arch['sha512Hex'])).decode()==old['sha512Integrity']==q['integrity'],'npm official byte/metadata mismatch')
 need(inventory['scanComplete']and not inventory['unsafeIssues']and inventory['rawMembers']==e['rawMembers']and inventory['rawDeclaredBytes']==e['rawDeclaredBytes']and inventory['validatedZeroTailBytes']==e['expectedTailZeroBytes']and inventory['packageIdentityHeaders']==e['expectedIdentityHeaders']and digest(inventory['rawRecords'])==e['expectedRawRecordsSHA256'],'npm entire raw inventory differs')
 s=e['expectedStrictManifest'];need(s=={'membersSHA256':m['membersSHA256'],'memberCount':len(m['members']),'rawRegularBytes':m['totalRegularBytes'],'canonicalAliasProof':m.get('canonicalAliasProof')},'npm strict canonical manifest mismatch')
 need(m['packageJson']['name']==q['name']and m['packageJson']['version']==q['version'],'npm exact identity')
 if 'prior394AdditionalFullStrictReceipt'in e:
  n=e['prior394AdditionalFullStrictReceipt'];need(arch==n['archive'] and m['membersSHA256']==n['membersSHA256']and m['packageJson']==n['packageJson'] and len(m['members'])==n['memberCount']and m['totalRegularBytes']==n['regularBytes'],'old first59 strict receipt drift')
 verify_manifest_safety(m,'package',False)
def main():
 ap=argparse.ArgumentParser();ap.add_argument('--out',required=True,type=Path);ap.add_argument('--admission',required=True,type=Path);args=ap.parse_args()
 a,exp,layout,scope=contract(args.admission,'root-approved-r8-fixedlib-newwrapper-clean2-input-v1')
 p,npm,source=verify_inputs();need(len(npm['uniqueTarballs'])==131 and len(npm['packages'])==134,'npm closure count')
 rawpins=load(BASE/'locks/npm-inventory-pins.json')['limits']
 out=args.out.resolve();out.mkdir(parents=True,exist_ok=False);control=out/'control';control.mkdir();raw=out/'bytes';raw.mkdir()
 receipt={'scope':'new actual same-run composite build inputs only, no downloaded code execution','phase':'build-input-only','startJST':now(),'success':False,'downloadedCodeExecuted':False,'artifacts':{},'product':False,'runIdentity':run_identity(a)}
 try:
  need(shutil.disk_usage(out).free>=p['limits']['minStartFreeGiB']*(1024**3),'runner space floor at start')
  host=host_state();dump(control/'host-manifest.json',host)
  receipt['hostManifestSHA256']=digest(host);receipt['hostToolAndImageClosureSHA256']=digest({k:v for k,v in host.items()if k!='platform'})
  need(receipt['hostToolAndImageClosureSHA256']==exp['hostToolAndImageClosureSHA256']==a['approvedHostClosureSHA256'],'host preinstalled tool/image closure changed')
  need(host['tools']['python3']==exp['priorHostTools']['python3']and host['tools']['cmake']==exp['priorHostTools']['cmake'],'host Python/CMake exact')
  all_jobs=[(s['key'],s,s['bytes'],p['limits']['maxUnpackedSDKBytes'],False,None)for s in p['source']]+[(s['key'],s,s['bytes'],p['limits']['maxUnpackedSDKBytes']if s['key']=='sdk'else p['limits']['maxUnpackedNodeBytes'],True,None)for s in p['sdk']]+[(s['key'],s,p['limits']['maxNpmTarBytesEach'],p['limits']['maxUnpackedNpmBytesEach'],False,s)for s in npm['uniqueTarballs']]
  npm_bytes=0;npm_raw=0;npm_members=0
  for key,sp,cap,max_unpacked,links,pkg in all_jobs:
   need(shutil.disk_usage(out).free>=p['limits']['minDiskFloorGiB']*(1024**3),'runner disk floor')
   expected=exp['npm'][key]['expectedArchive']if pkg else exp['sourceSDKNodeActualPrior'][key]['expectedReceiptExact']['archive']
   receipt['currentKey']=key;dump(control/'acquisition-receipt.json',receipt)
   dest=raw/(key+'.tar');arch=receive(sp,dest,min(cap,expected['bytes']),expected['sha256'])
   need(arch['bytes']==expected['bytes']and arch['sha256']==expected['sha256'],'exact current input length/SHA256')
   if pkg:
    npm_bytes+=arch['bytes'];need(npm_bytes<=rawpins['maxTarCompressedTotal'],'total npm compressed cap')
    inv=inspect_inventory(dest,pkg,rawpins,{'bytes':rawpins['maxTarRawDeclaredTotal']-npm_raw,'members':rawpins['maxTarMembersTotal']-npm_members})
    npm_raw+=inv['rawDeclaredBytes'];npm_members+=inv['rawMembers']
    dump(control/(key+'.inventory.json'),inv)
   m=inspect_tar(dest,max_unpacked,p['limits']['maxMembersPerArchive'],links,pkg)
   if pkg:verify_npm_expected(pkg,arch,m,inv,exp)
   else:
    if key in ('wrapper','native'):m['exactSourceLeaves']=validate_source(m,sp,source)
    prefix=sp['root']if key in ('wrapper','native')else 'install'if key=='sdk'else 'node-v24.19.0-linux-x64'
    verify_manifest_safety(m,prefix,links)
   final={'archive':arch,'membersSHA256':m['membersSHA256'],'regularBytes':m['totalRegularBytes'],'memberCount':len(m['members']),'exactSourceLeaves':m.get('exactSourceLeaves'),'packageJson':m['packageJson']}
   if not pkg:need(final==exp['sourceSDKNodeActualPrior'][key]['expectedReceiptExact'],'current source/SDK/Node actual receipt differs from both prior exact receipts')
   dump(control/(key+'.members.json'),m)
   receipt['artifacts'][key]=final;dump(control/'acquisition-receipt.json',receipt)
  need(len(receipt['artifacts'])==135 and len(set(receipt['artifacts']))==135 and npm_bytes==exp['npmExpectedCompressedBytes']and npm_raw==exp['npmExpectedRawDeclaredBytes']and npm_members==exp['npmExpectedRawMembers'],'actual all135 or totals differ')
  receipt.update(success=True,npmRawMembers=npm_members,npmRawDeclaredBytes=npm_raw,npmCompressedBytes=npm_bytes,strictAcceptedNow=135,downloadedCodeExecuted=False)
 except Exception as e:receipt['fault']=str(e);raise
 finally:receipt['endJST']=now();dump(control/'acquisition-receipt.json',receipt)
if __name__=='__main__':main()
