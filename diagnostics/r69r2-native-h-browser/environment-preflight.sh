#!/usr/bin/env bash
# Ephemeral hosted runner: no browser download, no system update/installation, no product change.
set -euo pipefail
c="$RUNNER_TEMP/r69-control"
d="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
mkdir -p "$c"
stage=inventory
trap 'rc=$?; if ((rc!=0)); then printf "{\"actualStarted\":false,\"readyForR69\":false,\"failedStage\":\"%s\",\"exitCode\":%s,\"browserDownload\":false}\n" "$stage" "$rc" > "$c/environment.json"; fi' EXIT
test -s "$c/prepare-receipt.json"
{
  cat /etc/os-release
  uname -m
  for p in python3 google-chrome google-chrome-stable chromium sudo unshare ip setpriv timeout fc-match fc-query; do printf '%s=' "$p"; command -v "$p" || true; done
  python3 --version
  df -Pk "$RUNNER_TEMP" /tmp
} > "$c/environment-inventory.txt" 2>&1
test "$(uname -m)" = x86_64
source /etc/os-release
test "$ID" = ubuntu && test "$VERSION_CODENAME" = noble
stage=chrome
python3 - "$c" <<'PY'
import json,pathlib,os,shutil,hashlib,subprocess,sys
c=pathlib.Path(sys.argv[1]);candidates=[pathlib.Path('/opt/google/chrome/chrome'),pathlib.Path('/usr/lib/chromium/chromium')]
for name in ['google-chrome','google-chrome-stable','chromium']:
 p=shutil.which(name)
 if p:candidates.append(pathlib.Path(p).resolve())
real=None;inventory=[]
for p in dict.fromkeys(candidates):
 if not p.is_file() or not os.access(p,os.X_OK):continue
 with p.open('rb') as f:b=f.read(4)
 inventory.append({'path':str(p),'elf':b==b'\x7fELF'})
 if b==b'\x7fELF' and real is None:real=p
assert real is not None,'real installed Chrome ELF unavailable; no download'
version=subprocess.check_output([str(real),'--version'],text=True,timeout=15).strip();h=hashlib.file_digest(real.open('rb'),'sha256').hexdigest()
(c/'chrome-path.txt').write_text(str(real)+'\n');(c/'chrome-proof.json').write_text(json.dumps({'path':str(real),'version':version,'sha256':h,'bytes':real.stat().st_size,'otherCandidates':inventory,'browserDownload':False},indent=2)+'\n')
PY
chrome="$(cat "$c/chrome-path.txt")"
stage=python
timeout 30s python3 -m venv "$RUNNER_TEMP/r69-python" > "$c/python-venv.log" 2>&1
py="$RUNNER_TEMP/r69-python/bin/python"
timeout 90s "$py" -m pip --isolated --disable-pip-version-check install --index-url https://pypi.org/simple --no-cache-dir --only-binary=:all: --no-deps --timeout 20 --retries 1 -r "$d/requirements.txt" > "$c/python-install.log" 2>&1
"$py" -m pip check > "$c/python-check.txt"
"$py" -m pip freeze > "$c/python-packages.txt"
"$py" - "$d/requirements.txt" <<'PY'
import importlib.metadata as m,pathlib,sys
from playwright.sync_api import sync_playwright
for line in pathlib.Path(sys.argv[1]).read_text().splitlines():
 n,v=line.split('==');assert m.version(n)==v,(n,m.version(n),v)
PY
stage=font-inventory
python3 - "$c" "$RUNNER_TEMP/r69-source" <<'PY'
import pathlib,subprocess,shutil,json,sys,re
c=pathlib.Path(sys.argv[1]);s=pathlib.Path(sys.argv[2]);chars=set(range(32,127))
for n in ['index.html','browser/live-main.mjs']:chars|={ord(x) for x in (s/n).read_text() if ord(x)>127}
paths=[];available=set()
if shutil.which('fc-match') and shutil.which('fc-query'):
 for spec in ['sans:lang=ja','sans:lang=en']:
  try:
   p=subprocess.check_output(['fc-match','-f','%{file}',spec],text=True,stderr=subprocess.DEVNULL)
   if not p:continue
   paths.append(p)
   charset=subprocess.check_output(['fc-query','-f','%{charset}',p],text=True,stderr=subprocess.DEVNULL)
  except (OSError,subprocess.CalledProcessError):continue
  for block in charset.split():
   if not re.fullmatch(r'[a-fA-F0-9]+(?:-[a-fA-F0-9]+)?',block):continue
   a,*b=block.split('-');x=int(a,16);y=int(b[0],16) if b else x;available.update(range(x,y+1))
(c/'font-inventory.json').write_text(json.dumps({'scope':'hosted default font inventory; Japanese label coverage separate, no font download/install; actual H cabinet/coin shaders unchanged','requiredScalars':len(chars),'missingInTwoMatchedFonts':sorted(chars-available),'matchedFonts':paths,'fontControlNotIdenticalR66':True},indent=2)+'\n')
PY
stage=namespace
for p in sudo unshare ip setpriv timeout; do command -v "$p" >/dev/null; done
sudo -n true
uid="$(id -u)";gid="$(id -g)";test "$uid" -gt 0 && test "$gid" -gt 0
parent="$(readlink /proc/self/ns/net)"
timeout --signal=TERM --kill-after=5s 45s sudo -n unshare --net -- bash "$d/namespace-entry.sh" "$uid" "$gid" "$HOME" "$parent" preflight "$py" "$d/preflight-smoke.py" "$chrome" "$c/webgl-smoke.json" "$uid" > "$c/namespace-preflight.log" 2>&1
grep -F '{"scope":"ephemeral loopback-only namespace then dropped UID"' "$c/namespace-preflight.log" > "$c/namespace-preflight.json"
stage=final
"$py" - "$c" <<'PY'
import pathlib,json,sys,shutil
c=pathlib.Path(sys.argv[1]);n=json.loads((c/'namespace-preflight.json').read_text());v=json.loads((c/'webgl-smoke.json').read_text())
assert n['interfaceCount']==1 and n['ipv4DefaultRoutes']==n['ipv6DefaultRoutes']==0 and n['netNamespace']!=n['hostNamespace'] and n['uid']>0 and not n['globalNetworkModified']
assert v['webgl2'] and v['syntheticOnly'] and not v['actualStarted'] and not v['externalBlocked'] and v['uid']==n['uid']
assert all(shutil.disk_usage(p).free>1024**3+600*1024**2 for p in [c,pathlib.Path('/tmp')])
(c/'environment.json').write_text(json.dumps({'scope':'hosted process, installed browser, exact pinned Python deps, loopback-only network namespace, normal UID, synthetic WebGL only','readyForR69':True,'actualStarted':False,'browserDownload':False,'namespace':n,'webglSmoke':v,'chrome':json.loads((c/'chrome-proof.json').read_text()),'fontInventory':json.loads((c/'font-inventory.json').read_text()),'product':False},indent=2)+'\n')
PY
