"""Old B native build evidence only. No Jolt/WASM execution. Pure file/log/AR reader."""
import argparse,hashlib,json,os,re,shlex,shutil,stat,collections
from pathlib import Path
from compare_argv import actual_native,match_actual_native,find_custom
MAX_PAYLOAD=1024**3
def need(x,m):
 if not x:raise RuntimeError(m)
def H(b):return hashlib.sha256(b).hexdigest()
def D(v):return H(json.dumps(v,ensure_ascii=False,sort_keys=True,separators=(',',':')).encode())
def filemeta(p):
 need(p.is_file()and not p.is_symlink()and p.resolve(strict=True)==p,'nonregular/unsafe artifact '+str(p))
 n=p.stat();need(stat.S_ISREG(n.st_mode)and n.st_size>0,'empty artifact')
 h=hashlib.sha256()
 with p.open('rb')as f:
  for b in iter(lambda:f.read(1024*1024),b''):h.update(b)
 return {'bytes':n.st_size,'sha256':h.hexdigest()}
def dump_new(p,q):
 with p.open('x')as f:json.dump(q,f,indent=2,sort_keys=True);f.write('\n')
def safe_rel(s):
 q=Path(s);need(isinstance(s,str) and not q.is_absolute()and all(x not in ('','.','..')for x in s.split('/')),'unsafe output reference')
 return q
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
def original_files(ctrl,pins):
 got={}
 for n,expected in pins['oldFiles'].items():
  q=filemeta(ctrl/n);need(q==expected,'old B actual artifact differs '+n);got[n]=q
 return got
def compile_proof(ctrl,pins):
 db=json.loads((ctrl/'compile-B.json').read_text());log=(ctrl/'build-B.log').read_text()
 need(len(db)==136,'actual compile row count')
 actual=actual_native(log,pins['native'],pins['source'],pins['build'],pins['cache'])
 need(match_actual_native(db,actual,pins['native'],pins['source'],pins['build'],pins['cache'])==136,'all actual compile rows')
 rows=sorted([{k:v for k,v in row.items()if k!='originalVerboseLine'}for row in actual],key=lambda r:r['file'])
 need(D(rows)==pins['actualNativeRowsDigest'],'actual old136 native command set differs')
 need(D(find_custom(log,pins['source'],pins['build'],pins['cache']))==pins['customArgvDigest'],'actual old glue/link command differs')
 ep=pins['work']+'/emsdk/upstream/emscripten/'
 ar=[shlex.split(l)for l in log.splitlines()if l.startswith(ep+'emar qc libJolt.a ')]
 ran=[shlex.split(l)for l in log.splitlines()if l==ep+'emranlib libJolt.a']
 need(len(ar)==len(ran)==1 and D(ar[0])==pins['archiveCommandDigest']and D(ran[0])==pins['ranlibCommandDigest'],'old archive/ranlib command differs')
 need([Path(x).name for x in ar[0][3:]]==pins['archiveObjectNamesOrdered'],'old archive member command order differs')
 return db
def collect_paths(db,bd):
 q=[]
 for x in db:
  rel=safe_rel(x['output']);need(str(rel).startswith('_deps/joltphysics-build/CMakeFiles/Jolt.dir/'),'wrong native object target')
  p=bd/rel;need(p.resolve(strict=True).is_relative_to(bd.resolve(strict=True)),'object escapes original build')
  q.append((rel,p,x['file']))
 need(len(q)==136 and len(set(x[0]for x in q))==136 and sum(x[0].suffix=='.o'for x in q)==135 and sum(x[0].suffix=='.pch'for x in q)==1,'native object/PCH set')
 return q
def snapshot_sources(paths):
 rows=[]
 for rel,p,name in paths:
  f=Path(name);m=filemeta(f);rows.append({'output':str(rel),'source':name,'sourceSHA256':m['sha256'],'sourceBytes':m['bytes'],'mtimeNs':f.stat().st_mtime_ns})
 return rows
def collect_native(ctrl,work,pins,db):
 bd=Path(pins['build']);need(work==Path(pins['work']) and bd.is_dir(),'wrong old B root')
 paths=collect_paths(db,bd);lib=bd/'_deps/joltphysics-build/libJolt.a'
 metas=[filemeta(p)for _,p,_ in paths];libmeta=filemeta(lib);total=sum(m['bytes']for m in metas)+libmeta['bytes']
 need(total<=MAX_PAYLOAD and shutil.disk_usage(ctrl).free>=3*1024**3+total,'raw payload/disk floor')
 ar=parse_ar(lib.read_bytes())
 need([x['name']for x in ar['objects']]==pins['archiveObjectNamesOrdered'],'actual archive member order differs')
 member_set=collections.Counter((x['name'],x['bytes'],x['sha256'])for x in ar['objects'])
 object_set=collections.Counter((p.name,m['bytes'],m['sha256'])for (r,p,_),m in zip(paths,metas)if r.suffix=='.o')
 need(member_set==object_set and len(ar['objects'])==135,'archive membership/object bytes differ')
 target=ctrl/'native-raw';target.mkdir(exist_ok=False);rows=[]
 for i,((rel,p,source),m)in enumerate(zip(paths,metas)):
  name=f'{i:03d}-{p.name}';dst=target/name
  need(not dst.exists(),'duplicate raw output');shutil.copyfile(p,dst);need(filemeta(dst)==m,'native raw copy mismatch')
  rows.append({'path':str(rel),'artifact':'native-raw/'+name,'role':'pch'if rel.suffix=='.pch'else'object',**m,'mtimeNs':p.stat().st_mtime_ns})
 dst=target/'libJolt.a';shutil.copyfile(lib,dst);need(filemeta(dst)==libmeta,'archive raw copy mismatch')
 return {'objects':rows,'archive':{'artifact':'native-raw/libJolt.a',**libmeta,'mtimeNs':lib.stat().st_mtime_ns},'archiveMembers':ar,'sourceMetadata':snapshot_sources(paths),'rawPayloadBytes':total}
def partial_record(ctrl,work,pins):
 # Preserve partial control/log output; copy only compiler outputs from the bounded expected target subtree.
 seen=[];total=0;target=ctrl/'partial-native-raw';fault=None
 try:
  bd=Path(pins['build'])
  if work==Path(pins['work']) and bd.is_dir():
   obj=bd/'_deps/joltphysics-build/CMakeFiles/Jolt.dir';paths=[]
   if obj.is_dir() and not obj.is_symlink():paths=sorted(p for p in obj.rglob('*')if p.is_file()and p.suffix in ('.o','.pch'))
   lib=bd/'_deps/joltphysics-build/libJolt.a'
   if lib.is_file():paths.append(lib)
   need(len(paths)<=137,'partial native object count')
   target.mkdir(exist_ok=False)
   for i,p in enumerate(paths):
    need(p.resolve(strict=True).is_relative_to(bd.resolve(strict=True)),'partial path escapes build')
    m=filemeta(p);total+=m['bytes'];need(total<=MAX_PAYLOAD and shutil.disk_usage(ctrl).free>=3*1024**3+m['bytes'],'partial raw preservation cap')
    dst=target/f'{i:03d}-{p.name}';shutil.copyfile(p,dst);need(filemeta(dst)==m,'partial copy differs')
    seen.append({'path':str(p.relative_to(bd)),'artifact':str(dst.relative_to(ctrl)),**m})
 except Exception as e:fault=str(e)
 dump_new(ctrl/'oldB-partial-receipt.json',{'complete':False,'pass':False,'nativeWorldExecuted':False,'product':False,'retainedPartialNative':seen,'partialCaptureFault':fault})
def main():
 ap=argparse.ArgumentParser();ap.add_argument('--work',type=Path,required=True);ap.add_argument('--control',type=Path,required=True);ap.add_argument('--pins',type=Path,required=True);ap.add_argument('--partial',action='store_true');a=ap.parse_args()
 ctrl=a.control.resolve();work=a.work.resolve();pins=json.loads(a.pins.read_text());need(work==Path(pins['work']),'exact old B path')
 if a.partial:partial_record(ctrl,work,pins);return
 old=original_files(ctrl,pins);db=compile_proof(ctrl,pins);outputs=collect_native(ctrl,work,pins,db)
 srcproof=json.loads((ctrl/'source-cache-after.json').read_text());need(srcproof['allOriginalSourceLeavesExact']and srcproof['originalSdkCacheExact'],'unchanged original source/cache')
 lay=json.loads((ctrl/'layout-against-404-proof.json').read_text());need(lay['actualInput135']and lay['actualInstalled134']and lay['stableFieldsExact']==18,'actual layout')
 dump_new(ctrl/'oldB-arm-receipt.json',{'complete':True,'pass':True,'oldOriginalArtifactExact':old,'actualNative136ArgvExact':True,'customAndArchiveArgvExact':True,'native':outputs,'sourceLayoutExact':True,'oldOriginalNativeObjectsAbsent':True,'compiledPCHReproducibilityEstablished':False,'nativeWorldExecuted':False,'product':False})
if __name__=='__main__':main()
