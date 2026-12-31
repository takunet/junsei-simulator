"""No system install. Validate exact OFL subset and provide a runner-private CSS family alias."""
import hashlib,json,os,subprocess,zipfile,stat
from pathlib import Path
from xml.sax.saxutils import escape
h=lambda b:hashlib.sha256(b).hexdigest()
D=Path(__file__).resolve().parent;tmp=Path(os.environ['RUNNER_TEMP']).resolve();control=tmp/'r54-render-control'
control.mkdir(exist_ok=True)
archive=D/'font-environment.zip';assert archive.stat().st_size==173669 and h(archive.read_bytes())=='f17e57b5c2850511fb7adb67ba907eae777db689ecbd07961384fe0c39e5e073'
dest=tmp/'r54-fonts';assert not dest.exists();dest.mkdir();fontdir=dest/'faces';fontdir.mkdir();cache=dest/'cache';cache.mkdir()
with zipfile.ZipFile(archive) as z:
 assert z.testzip() is None and len(z.namelist())==4 and len(set(z.namelist()))==4
 manifest=json.loads(z.read('font-manifest.json'));u=set(manifest['unicodeScalars']);assert len(u)==185
 assert manifest['family']=='Shiogane Replay JP' and manifest['cssAlias']=='Noto Sans CJK JP' and manifest['license']=='SIL Open Font License 1.1'
 names={'OFL-1.1.txt','ShioganeReplayJP-Regular.otf','ShioganeReplayJP-Bold.otf'};assert set(z.namelist())==names|{'font-manifest.json'}==set(manifest['files'])|{'font-manifest.json'}
 for i in z.infolist():
  n=i.filename;assert not i.is_dir() and not stat.S_ISLNK(i.external_attr>>16) and Path(n).name==n
  raw=z.read(n)
  if n in names:
   v=manifest['files'][n];assert len(raw)==v['bytes'] and h(raw)==v['sha256']
  (fontdir/n).write_bytes(raw)
with zipfile.ZipFile(D/'binder.zip') as z:
 expected=set(range(32,127))
 for n in ['index.html','main-replay.mjs']:expected|={ord(c) for c in z.read(n).decode('utf-8') if ord(c)>127}
assert expected==u,'exact immutable R54 UI scalar coverage'
license_path=fontdir/'OFL-1.1.txt';assert 'SIL OPEN FONT LICENSE Version 1.1' in license_path.read_text() and 'Copyright 2014-2021 Adobe' in license_path.read_text()
config=dest/'fonts.conf'
config.write_text(f'''<?xml version="1.0"?>
<!DOCTYPE fontconfig SYSTEM "urn:fontconfig:fonts.dtd">
<fontconfig>
 <dir>{escape(str(fontdir))}</dir>
 <cachedir>{escape(str(cache))}</cachedir>
 <match target="pattern">
  <test name="family" qual="any" compare="eq"><string>Noto Sans CJK JP</string></test>
  <edit name="family" mode="prepend" binding="strong"><string>Shiogane Replay JP</string></edit>
 </match>
</fontconfig>
''')
env={**os.environ,'FONTCONFIG_FILE':str(config)}
def fc(cmd):return subprocess.check_output(cmd,env=env,text=True,stderr=subprocess.PIPE).strip()
subprocess.run(['fc-cache','-f',str(fontdir)],env=env,check=True,capture_output=True,text=True)
def parse_charset(txt):
 result=set()
 for block in txt.split():
  a,*b=block.split('-');start=int(a,16);end=int(b[0],16) if b else start
  result.update(range(start,end+1))
 return result
checks=[]
for style,weight in [('Regular','regular'),('Bold','bold')]:
 p=fontdir/f'ShioganeReplayJP-{style}.otf';actual=parse_charset(fc(['fc-query','-f','%{charset}',str(p)]))
 assert actual==u,(style,len(actual),sorted(u-actual))
 matched=fc(['fc-match','-f','%{family}|%{style}|%{file}',f'Noto Sans CJK JP:weight={weight}']).split('|')
 assert matched==['Shiogane Replay JP',style,str(p)],matched
 checks.append({'style':style,'coverage':len(actual),'missing':0,'family':matched[0],'file':str(p),'sha256':h(p.read_bytes())})
report={'scope':'runner-private OFL subset; no system font install, no network fetch, no product change','fontArchiveSHA':h(archive.read_bytes()),'allOriginalUICharactersExact':True,'requiredScalars':len(u),'originalAlias':'Noto Sans CJK JP','family':'Shiogane Replay JP','fontConfigPath':str(config),'fontConfigSHA':h(config.read_bytes()),'fontconfigMatches':checks,'licenseSHA':h(license_path.read_bytes()),'genericFallbackNotNeededForKnownUI':True,'actualBrowserFontRenderingNotYetExecuted':True}
(control/'font-preflight.json').write_text(json.dumps(report,indent=2)+'\n')
print(json.dumps(report))
