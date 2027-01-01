#!/usr/bin/env bash
# Existing cloud hosted installed browser only; pinned Python diagnostic utility wheels, no new browser, SDK, font, system or media fetch.
set -euo pipefail
d="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)";c="$RUNNER_TEMP/front24-control";stage=inventory
trap 'rc=$?; if ((rc!=0)); then printf "{\"ready\":false,\"failedStage\":\"%s\",\"exitCode\":%s,\"actualStarted\":false}\n" "$stage" "$rc" > "$c/environment.json"; fi' EXIT
test -s "$c/prepare-receipt.json";test "$(uname -m)" = x86_64
source /etc/os-release;test "$ID" = ubuntu && test "$VERSION_CODENAME" = noble
{ cat /etc/os-release; uname -m; python3 --version; df -Pk "$RUNNER_TEMP" /tmp; } > "$c/environment-inventory.txt"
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
assert real is not None,'installed real Chrome ELF unavailable; no download'
(c/'chrome-path.txt').write_text(str(real)+'\n');(c/'chrome-proof.json').write_text(json.dumps({'path':str(real),'version':subprocess.check_output([str(real),'--version'],text=True,timeout=15).strip(),'sha256':hashlib.file_digest(real.open('rb'),'sha256').hexdigest(),'bytes':real.stat().st_size,'otherCandidates':inventory,'browserDownload':False},indent=2)+'\n')
PY
stage=python
timeout 30s python3 -m venv "$RUNNER_TEMP/front24-python" > "$c/python-venv.log" 2>&1
py="$RUNNER_TEMP/front24-python/bin/python"
timeout 120s "$py" -m pip --isolated --disable-pip-version-check install --index-url https://pypi.org/simple --no-cache-dir --only-binary=:all: --no-deps --timeout 20 --retries 1 -r "$d/requirements.txt" > "$c/python-install.log" 2>&1
"$py" -m pip check > "$c/python-check.txt";"$py" -m pip freeze > "$c/python-packages.txt"
"$py" - "$d/requirements.txt" <<'PY'
import importlib.metadata as m,pathlib,sys
from playwright.sync_api import sync_playwright
import numpy,PIL
for line in pathlib.Path(sys.argv[1]).read_text().splitlines():
 n,v=line.split('==');assert m.version(n)==v
PY
"$py" -B "$RUNNER_TEMP/front24-harness/verify-mask-gates-pure.py" > "$c/mask-pure-preflight.json"
"$py" - "$c" "$RUNNER_TEMP/front24-harness" <<'PY'
import json,sys,pathlib
a,b=map(pathlib.Path,sys.argv[1:]);assert json.loads((a/'mask-pure-preflight.json').read_bytes())==json.loads((b/'mask-gates-pure-proof.json').read_bytes())
PY
"$py" -B "$RUNNER_TEMP/front24-harness/verify-h32-upload-gate-pure.py" > "$c/h32-upload-pure-preflight.json"
"$py" - "$c" "$RUNNER_TEMP/front24-harness" <<'PYPROOF'
import json,sys,pathlib
a,b=map(pathlib.Path,sys.argv[1:]);assert json.loads((a/'h32-upload-pure-preflight.json').read_bytes())==json.loads((b/'h32-upload-pure-proof.json').read_bytes())
PYPROOF
stage=namespace
for p in sudo unshare ip setpriv timeout; do command -v "$p" >/dev/null; done
sudo -n true
uid="$(id -u)";gid="$(id -g)";test "$uid" -gt 0 && test "$gid" -gt 0
parent="$(readlink /proc/self/ns/net)"
timeout --signal=TERM --kill-after=5s 45s sudo -n unshare --net -- bash "$d/namespace-entry.sh" "$uid" "$gid" "$HOME" "$parent" preflight "$py" "$d/preflight-smoke.py" "$(cat "$c/chrome-path.txt")" "$c/webgl-smoke.json" "$uid" > "$c/namespace-preflight.log" 2>&1
grep -F '{"scope":"ephemeral loopback-only namespace then dropped UID"' "$c/namespace-preflight.log" > "$c/namespace-preflight.json"
stage=final
"$py" - "$c" <<'PY'
import pathlib,json,sys,shutil
c=pathlib.Path(sys.argv[1]);n=json.loads((c/'namespace-preflight.json').read_text());v=json.loads((c/'webgl-smoke.json').read_text())
assert n['interfaceCount']==1 and n['ipv4DefaultRoutes']==n['ipv6DefaultRoutes']==0 and n['netNamespace']!=n['hostNamespace'] and n['uid']>0 and not n['globalNetworkModified']
assert v['webgl2'] and v['syntheticOnly'] and not v['actualStarted'] and not v['externalBlocked'] and v['uid']==n['uid']
assert min(shutil.disk_usage(c).free,shutil.disk_usage('/tmp').free)>2**30+600*2**20
(c/'environment.json').write_text(json.dumps({'scope':'hosted installed browser, pinned measurement utilities, loopback-only namespace synthetic WebGL preflight only','ready':True,'actualStarted':False,'browserDownload':False,'chrome':json.loads((c/'chrome-proof.json').read_text()),'namespace':n,'webglSmoke':v,'product':False},indent=2)+'\n')
PY
