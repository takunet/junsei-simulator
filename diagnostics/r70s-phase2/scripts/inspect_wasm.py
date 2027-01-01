"""Static Wasm ABI and Emscripten embedded byte inspection. Does not instantiate or execute Wasm."""
import argparse,hashlib,json,re
from pathlib import Path
sha=lambda b:hashlib.sha256(b).hexdigest()
def need(c,m):
 if not c:raise ValueError(m)
def leb(b,i):
 v=0;n=0
 while True:
  x=b[i];i+=1;v|=(x&127)<<n;n+=7
  if x<128:return v,i
def name(b,i):
 n,i=leb(b,i);return b[i:i+n].decode('utf8'),i+n
def typ(b,i):
 t=b[i];need(t in (0x7f,0x7e,0x7d,0x7c,0x7b,0x70,0x6f),'unsupported Wasm value type')
 return hex(t),i+1
def limits(b,i):
 fl,i=leb(b,i);mi,i=leb(b,i);ma=None
 if fl&1:ma,i=leb(b,i)
 return {'flags':fl,'min':mi,'max':ma,'shared':bool(fl&2),'memory64':bool(fl&4)},i
def table(b,i):
 t,i=typ(b,i);l,i=limits(b,i);return {'element':t,'limits':l},i
def glob(b,i):
 t,i=typ(b,i);mut=b[i];need(mut in (0,1),'bad global mutability');return {'type':t,'mutable':mut},i+1
def expression(b,i):
 # Ordinary Emscripten constant expressions. Fail unexplained initializer.
 while True:
  x=b[i];i+=1
  if x==0x0b:return i
  if x in (0x41,0x42,0x23,0xd2):_,i=leb(b,i)
  elif x==0x43:i+=4
  elif x==0x44:i+=8
  elif x==0xd0:_,i=leb(b,i)
  elif x==0xfd:
   sub,i=leb(b,i);need(sub==12,'unsupported SIMD initializer');i+=16
  else:raise ValueError('unsupported global initializer '+hex(x))
def parse(b):
 need(b[:8]==b'\0asm\x01\0\0\0','invalid Wasm')
 i=8;types=[];fn=[];tabs=[];mem=[];globals_=[];imports=[];exports=[];custom=[]
 def readvec(p,j,reader):
  n,j=leb(p,j);out=[]
  for _ in range(n):x,j=reader(p,j);out.append(x)
  return out,j
 while i<len(b):
  sec=b[i];n,i=leb(b,i+1);p=b[i:i+n];i+=n
  if sec==0:
   s,_=name(p,0);custom.append(s)
  elif sec==1:
   n,j=leb(p,0)
   for _ in range(n):
    need(p[j]==0x60,'unsupported function type');j+=1
    a,j=readvec(p,j,typ);r,j=readvec(p,j,typ);types.append({'params':a,'results':r})
   need(j==len(p),'type trailing bytes')
  elif sec==2:
   n,j=leb(p,0)
   for _ in range(n):
    mod,j=name(p,j);na,j=name(p,j);k=p[j];j+=1
    if k==0:q,j=leb(p,j);fn.append(types[q]);x=types[q]
    elif k==1:x,j=table(p,j);tabs.append(x)
    elif k==2:x,j=limits(p,j);mem.append({'kind':'import',**x})
    elif k==3:x,j=glob(p,j);globals_.append(x)
    else:raise ValueError('unknown import kind '+str(k))
    imports.append({'module':mod,'name':na,'kind':k,'signature':x})
   need(j==len(p),'import trailing bytes')
  elif sec==3:
   f,j=readvec(p,0,leb);fn+=list(types[q] for q in f);need(j==len(p),'function trailing bytes')
  elif sec==4:
   x,j=readvec(p,0,table);tabs+=x;need(j==len(p),'table trailing bytes')
  elif sec==5:
   x,j=readvec(p,0,limits);mem+=[{'kind':'defined',**a} for a in x];need(j==len(p),'memory trailing bytes')
  elif sec==6:
   n,j=leb(p,0)
   for _ in range(n):x,j=glob(p,j);globals_.append(x);j=expression(p,j)
   need(j==len(p),'global trailing bytes')
  elif sec==7:
   n,j=leb(p,0)
   for _ in range(n):
    na,j=name(p,j);k=p[j];j+=1;q,j=leb(p,j)
    need(k in range(4),'unsupported export kind')
    x=[fn,tabs,mem,globals_][k][q]
    exports.append({'name':na,'kind':k,'signature':x})
   need(j==len(p),'export trailing bytes')
 need(i==len(b),'section length mismatch')
 return {'bytes':len(b),'sha256':sha(b),'memories':mem,'imports':sorted(imports,key=lambda v:(v['module'],v['name'],v['kind'])),'exports':sorted(exports,key=lambda v:(v['name'],v['kind'])),'customSections':custom}
def embedded(js):
 s=js.decode('utf8');i=s.find("'\0asm")+1;need(i>0,'embedded string encoding differs; stop')
 table={'n':'\n','r':'\r','t':'\t','b':'\b','f':'\f','v':'\v','0':'\x00','\\':'\\',"'":"'",'"':'"'}
 out=bytearray()
 while True:
  a=s[i];i+=1
  if a=="'":break
  if a=='\\':
   k=s[i];i+=1
   if k in table:a=table[k]
   elif k=='x':a=chr(int(s[i:i+2],16));i+=2
   elif k=='u':a=chr(int(s[i:i+4],16));i+=4
   elif k in ('\n','\r'):
    if k=='\r' and s[i]=='\n':i+=1
    continue
   else:raise ValueError('unknown JS escape')
  f=ord(a);out.append(((~f>>8)&f)&255)
 need(s[i:i+2]==');','unexpected embedded string end')
 return bytes(out)
def wat_counts(s):
 # Binaryen wasm-dis prints instruction names as s-expressions. Count, not infer from bytes.
 tokens=re.findall(r'\(([A-Za-z0-9_.-]+)',s)
 simd=[x for x in tokens if re.match(r'^(v128|i8x16|i16x8|i32x4|i64x2|f32x4|f64x2)\.',x)]
 atomic=[x for x in tokens if '.atomic' in x or x.startswith('atomic.')]
 return {'instructionsSIMD':len(simd),'uniqueSIMD':sorted(set(simd)),'instructionsAtomic':len(atomic),'uniqueAtomic':sorted(set(atomic)),'memorySharedText':bool(re.search(r'\(memory\s+[^)]*\bshared\b',s))}
def module_policy(js,abi):
 need(abi['memories'] and all(not x['shared'] and not x['memory64'] for x in abi['memories']),'shared/wasm64 memory forbidden')
 for tok in (b'SharedArrayBuffer',b'em-pthread',b'PTHREAD_POOL_SIZE',b'worker_threads'):need(tok not in js,'threaded JS bootstrap token '+tok.decode())
 return True
def main():
 ap=argparse.ArgumentParser();ap.add_argument('--a',required=True,type=Path);ap.add_argument('--b',required=True,type=Path);ap.add_argument('--a-wat',required=True,type=Path);ap.add_argument('--b-wat',required=True,type=Path);ap.add_argument('--types-a',required=True,type=Path);ap.add_argument('--types-b',required=True,type=Path);ap.add_argument('--raw-a',required=True,type=Path);ap.add_argument('--raw-b',required=True,type=Path);ap.add_argument('--out',required=True,type=Path);a=ap.parse_args()
 need(not a.out.exists(),'receipt exists')
 jA,jB=a.a.read_bytes(),a.b.read_bytes();wA,wB=embedded(jA),embedded(jB)
 need(wA==a.raw_a.read_bytes() and wB==a.raw_b.read_bytes(),'disassembled Wasm bytes differ from compat JS')
 x,y=parse(wA),parse(wB);A,B=wat_counts(a.a_wat.read_text()),wat_counts(a.b_wat.read_text())
 policyA=module_policy(jA,x);policyB=module_policy(jB,y)
 abi=all(x[k]==y[k] for k in ('memories','imports','exports'))
 ty=a.types_a.read_bytes()==a.types_b.read_bytes()
 gates={'nonsharedA':policyA,'nonsharedB':policyB,'namedABIExact':abi,'generatedTypesExact':ty,'A_no_SIMD':A['instructionsSIMD']==0,'B_has_SIMD':B['instructionsSIMD']>0,'A_no_atomic':A['instructionsAtomic']==0,'B_no_atomic':B['instructionsAtomic']==0,'A_no_shared_wat':not A['memorySharedText'],'B_no_shared_wat':not B['memorySharedText']}
 receipt={'scope':'build-only artifact ABI static, no runtime or physics','gates':gates,'A':{**x,'compatSHA256':sha(jA),'typesSHA256':sha(a.types_a.read_bytes()),'disassemblySHA256':sha(a.a_wat.read_bytes()),'wat':A},'B':{**y,'compatSHA256':sha(jB),'typesSHA256':sha(a.types_b.read_bytes()),'disassemblySHA256':sha(a.b_wat.read_bytes()),'wat':B},'staticPass':all(gates.values()),'runtimeExecuted':False,'product':False,'officialOldACompatByteMatch':sha(jA)=='c2555fa7fdc09ab079f8cdbe6faf8f2a2fea0c7fa8d078fc486101aea6e06b7e'}
 a.out.write_text(json.dumps(receipt,indent=2)+'\n')
 need(receipt['staticPass'],'ABI/feature strict gate failed; raw retained')
if __name__=='__main__':main()
