"""Pure exact #424 raw archive verifier; no tool execution or network."""
import collections,hashlib,json,os,re,stat,zipfile
from pathlib import Path
from phase2_contract import need,load,sha_file,digest
def H(b):return hashlib.sha256(b).hexdigest()
def meta(b):return {"bytes":len(b),"sha256":H(b)}
def parse_ar(b):
 need(b.startswith(b'!<arch>\n'),'nonstandard/thin archive');pos=8;strings=None;rows=[];special=[]
 while pos<len(b):
  need(pos+60<=len(b),'truncated ar header');h=b[pos:pos+60];pos+=60
  need(h[58:60]==b'`\n','invalid ar header terminator');name=h[:16].decode('ascii').rstrip()
  try:n=int(h[48:58].decode('ascii').strip())
  except ValueError:raise RuntimeError('invalid ar member size')
  need(n>=0 and pos+n<=len(b),'truncated ar payload');data=b[pos:pos+n];pos+=n
  if n%2:need(pos<len(b)and b[pos:pos+1]==b'\n','invalid ar padding');pos+=1
  if name=='//':
   need(strings is None,'duplicate ar long names');strings=data;special.append({'name':name,'bytes':len(data),'sha256':H(data)});continue
  if name in ('/','/SYM64/','__.SYMDEF','__.SYMDEF SORTED'):
   special.append({'name':name,'bytes':len(data),'sha256':H(data)});continue
  if name.startswith('#1/'):
   nlen=int(name[3:]);need(0<nlen<=len(data),'invalid BSD filename length')
   name=data[:nlen].rstrip(b'\0').decode('utf-8');data=data[nlen:]
  elif re.fullmatch(r'/[0-9]+',name):
   off=int(name[1:]);need(strings is not None and off<len(strings),'invalid ar long-name offset')
   need(off==0 or strings[off-1:off]==b'\n','non-entry ar name offset')
   end=strings.find(b'/\n',off);need(end>off,'unterminated ar filename')
   name=strings[off:end].decode('utf-8')
  else:name=name.rstrip('/')
  need(name and '/' not in name and name not in ('.','..') and name.endswith('.o'),'unexpected ar object filename '+name)
  rows.append({'name':name,'bytes':len(data),'sha256':H(data)})
 need(pos==len(b),'trailing ar bytes');return {'objects':rows,'special':special}
BASE=Path(__file__).resolve().parents[1]
def regular(p,expected,mode=None):
 need(p.is_file()and not p.is_symlink()and p.resolve()==p and stat.S_ISREG(p.stat().st_mode),'unsafe/missing fixed item')
 need(p.stat().st_size==expected['bytes']and sha_file(p)==expected['sha256'],'fixed item bytes differ')
 if mode is not None:need(stat.S_IMODE(p.stat().st_mode)==mode,'fixed archive mode differs')
def pins():
 p=load(BASE/'fixedlib-input-pins.json')
 need(p['scope']=='fixedlib-oldwrapper-clean2' and p['originalOverallNG'] is True and p['newWrapperAllowed'] is False and p['pchNeedNotReproducedInNewExperiment'] is True,'wrong frozen archive scope')
 need(p['run']==53289903885 and p['attempt']==1 and p['job']==165031747659 and p['artifact']==18461409570 and p['head']=='196919cb00f50d69bb709750ff8f8551238e7287' and p['repository']=='takunet/junsei-simulator','wrong original run')
 return p
def verify_raw_zip(path,p,manifest,original,oldpins,current_acq=None):
 regular(path,{'bytes':p['rawZIPBytes'],'sha256':p['rawZIP']})
 need(len(manifest)==p['rawMembers'] and meta(original)['sha256']==p['originalNGSHA256'],'fixed raw metadata pin')
 with zipfile.ZipFile(path,'r')as z:
  info=z.infolist();names=[i.filename for i in info]
  need(len(info)==p['rawMembers']==1134 and len(names)==len(set(names)) and set(names)==set(manifest),'fixed zip count/path set')
  need(sum(i.file_size for i in info)==p['rawTotalUncompressedBytes']==126109807,'fixed ZIP expanded cap')
  for i in info:
   n=i.filename;need(not i.is_dir()and not i.flag_bits&1 and stat.S_IFMT(i.external_attr>>16)==stat.S_IFREG and all(x not in ('','.','..')for x in n.split('/'))and '\\'not in n and '\x00'not in n,'unsafe original ZIP member')
   need(i.file_size==manifest[n]['bytes'] and f'{i.CRC:08x}'==manifest[n]['CRC32'] and i.file_size<=32*1024**2,'fixed ZIP entry header')
   b=z.read(n);need(meta(b)=={k:manifest[n][k]for k in ('bytes','sha256')},'fixed member SHA')
  r=json.loads(z.read('oldB-clean2-result.json'))
  need(z.read('oldB-clean2-result.json')==original and r['pass'] is False and r['oldOriginalArtifactExact'] and r['libJoltArchiveWholeExact'] and r['archiveOrderAndAllMembersExact'] and not r['nativeObjectAndCompiledPCHExact'] and not r['timestampNormalizationExecuted'],'original PCH NG altered')
  rec=[];libs=[]
  for a,rs in [('control-oldB1','oneReceiptSHA256'),('control','twoReceiptSHA256')]:
   b=z.read(a+'/oldB-arm-receipt.json');need(H(b)==p[rs],'old arm receipt drift')
   d=json.loads(b);need(d['complete'] and d['pass'] and not d['compiledPCHReproducibilityEstablished'] and not d['nativeWorldExecuted']and not d['product'],'original old build scope')
   acquisition=json.loads(z.read(a+'/acquisition-receipt.json'));need(len(acquisition['artifacts'])==135 and digest(acquisition['artifacts'])==p['inputRows135SHA256'] and acquisition['hostToolAndImageClosureSHA256']=='184f89069d64b9acae86d7ebf1f23c3d07e821a40f7e98270eb5e4072df3e406','old 135 receipt')
   if current_acq is not None:need(current_acq['success'] and current_acq['downloadedCodeExecuted']is False and current_acq['artifacts']==acquisition['artifacts'],'new acquisition receipt differs from fixed raw135')
   n=d['native'];rows=n['objects'];need(len(rows)==136 and collections.Counter(x['role']for x in rows)=={'pch':1,'object':135},'old native rows')
   for x in rows:need(meta(z.read(a+'/'+x['artifact']))=={k:x[k]for k in ('bytes','sha256')},'original raw object changed')
   lib=z.read(a+'/'+n['archive']['artifact']);need(meta(lib)==p['frozenLib']=={k:n['archive'][k]for k in ('bytes','sha256')},'fixed lib input bytes')
   ar=parse_ar(lib);need(ar==n['archiveMembers']and [x['name']for x in ar['objects']]==oldpins['archiveObjectNamesOrdered'],'old lib member order')
   need(collections.Counter((x['name'],x['bytes'],x['sha256'])for x in ar['objects'])==collections.Counter((Path(x['path']).name,x['bytes'],x['sha256'])for x in rows if x['role']=='object'),'fixed lib object closure')
   for n,v in p['oldFiles4'].items():need(meta(z.read(a+'/'+n))==v==oldpins['oldFiles'][n],'old4 raw pin')
   rec.append(d);libs.append(lib)
  need(libs[0]==libs[1] and rec[0]['native']['archiveMembers']==rec[1]['native']['archiveMembers'],'frozen library bytes/order differ')
  need([x for x,y in zip(rec[0]['native']['objects'],rec[1]['native']['objects'])if x['sha256']!=y['sha256']]==[x for x in rec[0]['native']['objects']if x['role']=='pch'],'prior exact NG reason changed')
 return libs
def all_frozen(input_root):
 p=pins();manifest=BASE/'locks/frozen-424-raw-members.json';orig=BASE/'locks/original-424-NG.json'
 need(sha_file(manifest)==p['rawManifestSHA256'] and sha_file(orig)==p['originalNGSHA256'],'pinned fixed metadata SHA')
 path=input_root/'fixedlib-original/raw-original.zip'
 regular(path,{'bytes':p['rawZIPBytes'],'sha256':p['rawZIP']},0o444)
 libs=verify_raw_zip(path,p,load(manifest),orig.read_bytes(),load(BASE/'oldb-original-pins.json'),load(input_root/'control/acquisition-receipt.json'))
 for i,b in enumerate(libs,1):
  f=input_root/f'fixedlib-original/oldB{i}-libJolt.a';regular(f,p['frozenLib'],0o444);need(f.read_bytes()==b,'fixed raw arm archive differs from original')
 receipt=load(input_root/'control/fixedlib-acquisition-receipt.json')
 need(receipt['success'] is True and receipt['originalOverallNG'] is True and receipt['rawZIP']==p['rawZIP']and receipt['frozenLib']==p['frozenLib'] and receipt['sourceArtifact']==p['artifact'],'fixed input proof not accepted')
 return p
