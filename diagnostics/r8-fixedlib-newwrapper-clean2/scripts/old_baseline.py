"""Pure strict validation of the previous actual #426 old-wrapper-only PASS archive."""
import json,zipfile,stat,hashlib
from pathlib import Path
from phase2_contract import need,load,sha_file
from frozen_archive import regular,meta
BASE=Path(__file__).resolve().parents[1]
def pins():
 p=load(BASE/'oldwrapper-baseline-pins.json')
 need(p['run']==53293344603 and p['job']==165042542522 and p['attempt']==1 and p['artifact']==18464046821 and p['repository']=='takunet/junsei-simulator' and p['head']=='9cba8e64e3ff36a6ea27bb3b9127691c418463ab'and p['priorFullNativeNGPreserved'] is True,'wrong old-wrapper baseline')
 return p
def verify_baseline_zip(path,p,manifest,result,current_acq=None,fixed_original=None):
 regular(path,{'bytes':p['rawZIPBytes'],'sha256':p['rawZIP']})
 need(meta(result)['sha256']==p['resultSHA256'] and len(manifest)==882,'old baseline metadata')
 with zipfile.ZipFile(path)as z:
  info=z.infolist();names=[i.filename for i in info]
  need(len(names)==len(set(names))==len(manifest)==p['rawMembers']==882 and set(names)==set(manifest)and sum(i.file_size for i in info)==p['rawTotalUncompressedBytes']==98882375,'old baseline ZIP count/size')
  for i in info:
   n=i.filename;need(not i.is_dir()and not i.flag_bits&1 and stat.S_IFMT(i.external_attr>>16)==stat.S_IFREG and all(t not in ('','.','..')for t in n.split('/'))and '\\'not in n and '\x00'not in n,'unsafe old baseline member')
   need(i.file_size==manifest[n]['bytes'] and f'{i.CRC:08x}'==manifest[n]['CRC32'] and i.file_size<=32*1024**2,'old baseline header')
   need(meta(z.read(n))=={k:manifest[n][k]for k in ('bytes','sha256')},'old baseline raw SHA')
  r=json.loads(z.read('old-wrapper-clean2-result.json'))
  need(z.read('old-wrapper-clean2-result.json')==result and r['pass']and r['originalFullNativeClean2NGPreserved']and r['oldFourActualBothExact']and r['frozenNativeArchiveExactBoth']and r['generatedRawByteExact']and r['generatedRawCountOne']==r['generatedRawCountTwo']==7 and r['linkInputClosureExact']and r['toolArgvExact']and r['wrapperEnvironmentExact']and not any(r[k]for k in ('newWrapper','nativeWorldExecuted','nativeEngineRecompiled','compiledPCHProduced','timestampNormalizationExecuted','product')),'old baseline PASS/old NG distinction')
  four=[];gen=[];receipts=[]
  for a,s,oldraw in [('control-old-wrapper1','firstArmReceiptSHA256','control-oldB1'),('control','secondArmReceiptSHA256','control')]:
   b=z.read(a+'/old-wrapper-arm-receipt.json');need(meta(b)['sha256']==p[s],'old baseline receipt')
   d=json.loads(b);need(d['pass']and d['complete']and d['originalOverallNG']and d['nativeCompiledOutputsAbsent']and not d['newWrapper'],'wrong old arm')
   acq=json.loads(z.read(a+'/acquisition-receipt.json'))
   need(len(acq['artifacts'])==135 and acq['success'] and not acq['downloadedCodeExecuted']and acq['hostToolAndImageClosureSHA256']=='184f89069d64b9acae86d7ebf1f23c3d07e821a40f7e98270eb5e4072df3e406','old baseline source closure')
   if current_acq is not None:need(acq['artifacts']==current_acq['artifacts']and current_acq['success']and not current_acq['downloadedCodeExecuted'],'new135 receipt differs from old baseline')
   need(d['frozenArchive']==p['oldLib']and d['linkInputs']==p['oldLinkClosure'],'old baseline link closure')
   f={n:z.read(a+'/'+n)for n in p['oldFour']};g={n:z.read(a+'/generated-raw/'+n)for n in p['oldGenerated7']}
   need({n:meta(b)for n,b in f.items()}==p['oldFour']and {n:meta(b)for n,b in g.items()}==p['oldGenerated7'],'old baseline raw old4/glue7')
   if fixed_original is not None:
    with zipfile.ZipFile(fixed_original)as q:need(all(b==q.read(oldraw+'/'+n)for n,b in f.items()),'old baseline old4 differs from fixed archive origin')
   four.append(f);gen.append(g);receipts.append(d)
  need(four[0]==four[1]and gen[0]==gen[1]and receipts[0]['linkInputs']==receipts[1]['linkInputs'],'old baseline raw arms differ')
 return four[0],gen[0]
def verify_baseline(inputroot):
 p=pins();manifest=BASE/'locks/oldwrapper-426-raw-members.json';result=BASE/'locks/oldwrapper-426-PASS.json';need(sha_file(manifest)==p['rawManifestSHA256']and sha_file(result)==p['resultSHA256'],'old baseline lock SHA')
 raw=inputroot/'oldwrapper-baseline/raw-baseline.zip';regular(raw,{'bytes':p['rawZIPBytes'],'sha256':p['rawZIP']},0o444)
 out=verify_baseline_zip(raw,p,load(manifest),result.read_bytes(),load(inputroot/'control/acquisition-receipt.json'),inputroot/'fixedlib-original/raw-original.zip')
 r=load(inputroot/'control/oldwrapper-baseline-acquisition-receipt.json');need(r['success']and r['oldWrapperOnlyPASS']and r['originalFullNativeNGPreserved']and r['sourceArtifact']==p['artifact']and r['rawZIP']==p['rawZIP'],'old baseline acquisition receipt absent')
 return p,out
