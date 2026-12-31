#!/usr/bin/env bash
# Ephemeral hosted-runner only. No product changes, browser download or system font installation.
set -euo pipefail
c="$RUNNER_TEMP/r54-render-control"
d="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
mkdir -p "$c"
stage=inventory
trap 'rc=$?; if ((rc!=0)); then printf "{\"actualStarted\":false,\"failedStage\":\"%s\",\"exitCode\":%s,\"browserDownload\":false}\n" "$stage" "$rc" > "$c/environment.json"; fi' EXIT
# Record all initially available dependencies before any setup; absent ffmpeg/ffprobe were previously not reached.
{
  cat /etc/os-release
  uname -m
  for tool in google-chrome google-chrome-stable chromium fc-list fc-query fc-match fc-cache ffmpeg ffprobe python3 apt-get apt-cache dpkg-query sudo timeout; do
    printf '%s=' "$tool"
    command -v "$tool" || true
  done
  python3 --version || true
  python3 -c 'import venv,ensurepip; print("venv+ensurepip available")' || true
  df -Pk "$RUNNER_TEMP" /tmp
} > "$c/environment-inventory.txt" 2>&1
test "$(uname -m)" = x86_64
source /etc/os-release
test "$ID" = ubuntu && test "$VERSION_CODENAME" = noble
for tool in fc-list fc-query fc-match fc-cache python3 timeout; do command -v "$tool" >/dev/null; done
stage=chrome
chrome="$(command -v google-chrome || command -v google-chrome-stable || command -v chromium || true)"
test -n "$chrome" && "$chrome" --version > "$c/chromium-version.txt" 2>&1
mkdir -p "$RUNNER_TEMP/r54-bin"
ln -s "$chrome" "$RUNNER_TEMP/r54-bin/chromium"
stage=font
fc-list :lang=ja family > "$c/hosted-japanese-fonts.txt"
python3 "$d/font-preflight.py" > "$c/font-preflight.log" 2>&1
export FONTCONFIG_FILE="$RUNNER_TEMP/r54-fonts/fonts.conf"
test -s "$c/font-preflight.json" && test -s "$FONTCONFIG_FILE"
stage=python
timeout 30s python3 -m venv "$RUNNER_TEMP/r54-python" > "$c/python-venv.log" 2>&1
py="$RUNNER_TEMP/r54-python/bin/python"
timeout 90s "$py" -m pip --isolated --disable-pip-version-check install --index-url https://pypi.org/simple --no-cache-dir --only-binary=:all: --timeout 20 --retries 1 playwright==1.62.0 Pillow==13.0.0 > "$c/python-install.log" 2>&1
"$py" -m pip check > "$c/python-check.txt" 2>&1
"$py" -m pip freeze > "$c/python-packages.txt"
"$py" - <<'PY'
import importlib.metadata as m
from PIL import Image
from playwright.sync_api import sync_playwright
assert m.version("playwright")=="1.62.0" and m.version("Pillow")=="13.0.0"
PY
stage=media-inventory
(command -v ffmpeg || true) > "$c/ffmpeg-before.txt"
(command -v ffprobe || true) > "$c/ffprobe-before.txt"
if ! command -v ffmpeg >/dev/null || ! command -v ffprobe >/dev/null; then
  stage=apt-prechecks
  for tool in apt-get apt-cache dpkg-query sudo; do command -v "$tool" >/dev/null; done
  sudo -n true
  key=/usr/share/keyrings/ubuntu-archive-keyring.gpg
  test -r "$key"
  a="$RUNNER_TEMP/r54-apt"
  mkdir -p "$a/lists/partial" "$a/archives/partial"
  # Known official, signed Noble archive only. Neither runner's third-party repos nor ESM credentials are used.
  cat > "$a/ubuntu.list" <<EOF
deb [arch=amd64 signed-by=$key] https://archive.ubuntu.com/ubuntu noble main universe
deb [arch=amd64 signed-by=$key] https://archive.ubuntu.com/ubuntu noble-updates main universe
deb [arch=amd64 signed-by=$key] https://security.ubuntu.com/ubuntu noble-security main universe
EOF
  cp "$a/ubuntu.list" "$c/apt-official-sources.txt"
  aptopts=(-o "Dir::Etc::sourcelist=$a/ubuntu.list" -o "Dir::Etc::sourceparts=-" -o "Dir::State::lists=$a/lists" -o "Dir::Cache::archives=$a/archives" -o "Dir::Cache::pkgcache=$a/pkgcache.bin" -o "Dir::Cache::srcpkgcache=$a/srcpkgcache.bin" -o 'Acquire::AllowInsecureRepositories=false' -o 'Acquire::AllowDowngradeToInsecureRepositories=false' -o 'APT::Get::AllowUnauthenticated=false' -o 'Acquire::Retries=1' -o 'Acquire::https::Timeout=20' -o 'APT::Update::Error-Mode=any')
  stage=apt-signed-index
  sudo -n timeout 90s apt-get "${aptopts[@]}" update > "$c/apt-update.log" 2>&1
  # Pin the current signed archive candidate from the restricted sources, never force an older version.
  apt-cache "${aptopts[@]}" policy ffmpeg > "$c/apt-ffmpeg-policy.txt"
  version="$(awk '/^[[:space:]]*Candidate:/ {print $2;exit}' "$c/apt-ffmpeg-policy.txt")"
  test -n "$version" && test "$version" != '(none)'
  apt-cache "${aptopts[@]}" show "ffmpeg=$version" > "$c/apt-ffmpeg-metadata.txt"
  stage=apt-resolve
  apt-get "${aptopts[@]}" -s --no-install-recommends --no-upgrade --no-remove install "ffmpeg=$version" > "$c/apt-plan.txt" 2>&1
  apt-get "${aptopts[@]}" --print-uris --download-only --yes --no-install-recommends --no-upgrade --no-remove install "ffmpeg=$version" > "$c/apt-download-plan.txt" 2>&1
  python3 - "$c" "$version" <<'PY'
import json,re,shlex,sys,urllib.parse
from pathlib import Path
c=Path(sys.argv[1]);version=sys.argv[2]
policy=(c/'apt-ffmpeg-policy.txt').read_text();meta=(c/'apt-ffmpeg-metadata.txt').read_text();plan=(c/'apt-plan.txt').read_text();uris=(c/'apt-download-plan.txt').read_text()
assert re.search(r'^Version: '+re.escape(version)+r'$',meta,re.M) and re.search(r'^Architecture: amd64$',meta,re.M)
assert re.search(r'^SHA256: [0-9a-f]{64}$',meta,re.M) and re.search(r'^Filename: pool/universe/f/ffmpeg/',meta,re.M)
assert re.search(r'archive\.ubuntu\.com/ubuntu\s+noble(?:-updates)?/universe',policy) or re.search(r'security\.ubuntu\.com/ubuntu\s+noble-security/universe',policy)
assert not re.search(r'^(?:Remv|Purg)\s',plan,re.M)
pkgs=[]
for ln in plan.splitlines():
 if not ln.startswith('Inst '):continue
 m=re.fullmatch(r'Inst\s+(\S+)\s+\((.*)\)',ln)
 assert m,('existing package upgrade or unexpected install',ln)
 name=m.group(1).split(':')[0]
 assert not re.search(r'^(?:google-chrome|chromium|firefox|fonts-|fontconfig(?:$|-)|playwright)',name),('prohibited dependency',name)
 pkgs.append(name)
assert 'ffmpeg' in pkgs and len(pkgs)<=128
downloads=[]
for ln in uris.splitlines():
 if not ln.startswith("'"):continue
 u,filename,size,*digest=shlex.split(ln);p=urllib.parse.urlsplit(u)
 assert p.scheme=='https' and p.hostname in {'archive.ubuntu.com','security.ubuntu.com'} and p.path.startswith('/ubuntu/pool/') and not p.username and not p.password,ln
 downloads.append({'url':u,'file':filename,'bytes':int(size),'reportedDigest':digest})
assert downloads and len(downloads)<=128 and sum(x['bytes'] for x in downloads)<=256*1024**2
(c/'apt-plan-receipt.json').write_text(json.dumps({'candidateVersion':version,'source':'signed explicit Ubuntu Noble archive','newPackages':pkgs,'upgrades':0,'removals':0,'downloads':downloads,'downloadBytes':sum(x['bytes'] for x in downloads),'maxDownloadBytes':256*1024**2},indent=2)+'\n')
PY
  stage=apt-install
  sudo -n timeout 180s apt-get "${aptopts[@]}" --yes --no-install-recommends --no-upgrade --no-remove install "ffmpeg=$version" > "$c/apt-install.log" 2>&1
  dpkg-query -W -f='${Version}\n' ffmpeg > "$c/apt-installed-version.txt"
  test "$(cat "$c/apt-installed-version.txt")" = "$version"
  dpkg-query -L ffmpeg > "$c/apt-installed-file-list.txt"
  grep -Fx /usr/bin/ffmpeg "$c/apt-installed-file-list.txt"
  grep -Fx /usr/bin/ffprobe "$c/apt-installed-file-list.txt"
fi
stage=media-smoke
command -v ffmpeg > "$c/ffmpeg-path.txt"
command -v ffprobe > "$c/ffprobe-path.txt"
ffmpeg -version > "$c/ffmpeg-version.txt"
ffprobe -version > "$c/ffprobe-version.txt"
ffmpeg -hide_banner -encoders > "$c/ffmpeg-encoders.txt" 2>&1
grep -w libx264 "$c/ffmpeg-encoders.txt"
# Actual exact media requirements on two locally generated PNGs, not game footage or audio.
"$py" - "$RUNNER_TEMP" <<'PY'
from PIL import Image
from pathlib import Path
import sys
p=Path(sys.argv[1])/'r54-media-smoke.png'
Image.new('RGB',(64,64),(110,130,150)).save(p)
PY
cat "$RUNNER_TEMP/r54-media-smoke.png" "$RUNNER_TEMP/r54-media-smoke.png" | timeout 25s ffmpeg -v error -nostdin -f image2pipe -vcodec png -framerate 30 -i - -c:v libx264 -preset veryfast -crf 21 -maxrate 5M -bufsize 10M -pix_fmt yuv420p -an -movflags +faststart "$RUNNER_TEMP/r54-media-smoke.mp4" > "$c/media-smoke.log" 2>&1
ffprobe -v error -count_frames -show_streams -show_format -of json "$RUNNER_TEMP/r54-media-smoke.mp4" > "$c/media-smoke.json"
python3 - "$c/media-smoke.json" <<'PY'
import json,sys
j=json.load(open(sys.argv[1]));a=j['streams'];assert len(a)==1 and a[0]['codec_type']=='video' and a[0]['codec_name']=='h264' and a[0]['pix_fmt']=='yuv420p' and a[0]['nb_read_frames']=='2' and a[0]['avg_frame_rate']=='30/1'
PY
stage=chrome-webgl2-smoke
export PATH="$RUNNER_TEMP/r54-bin:$PATH"
timeout 35s "$py" - "$c" "$chrome" <<'PY'
import json,sys
from pathlib import Path
from playwright.sync_api import sync_playwright
c=Path(sys.argv[1]);chrome=sys.argv[2]
flags=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-background-timer-throttling','--disable-renderer-backgrounding']
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=chrome,headless=True,args=flags)
 try:
  page=b.new_page(viewport={'width':128,'height':128})
  page.route('**/*',lambda r:r.abort())
  page.set_content('<html lang="ja"><style>body{font-family:"Noto Sans CJK JP";font-weight:400}b{font-weight:700}</style><p>潮鋼</p><b>実物理</b><canvas id="c" width="16" height="16"></canvas></html>')
  result=page.evaluate('''async ()=>{await document.fonts.ready;
   const gl=document.getElementById('c').getContext('webgl2');
   const ext=gl?.getExtension('WEBGL_debug_renderer_info');
   if(!gl||gl.isContextLost())return {webgl2:false};
   gl.clearColor(.3,.5,.7,1);gl.clear(gl.COLOR_BUFFER_BIT);
   const pix=new Uint8Array(4);gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,pix);
   return {webgl2:true,contextLost:gl.isContextLost(),vendor:ext?gl.getParameter(ext.UNMASKED_VENDOR_WEBGL):gl.getParameter(gl.VENDOR),renderer:ext?gl.getParameter(ext.UNMASKED_RENDERER_WEBGL):gl.getParameter(gl.RENDERER),pixel:[...pix],fontRegular:document.fonts.check('400 16px "Noto Sans CJK JP"','潮鋼'),fontBold:document.fonts.check('700 16px "Noto Sans CJK JP"','実物理')};
  }''')
  assert result['webgl2'] and not result['contextLost'] and result['fontRegular'] and result['fontBold'] and result['pixel'][3]==255 and all(abs(a-d)<=1 for a,d in zip(result['pixel'][:3],[77,128,179]))
  result.update({'browserVersion':b.version,'scope':'actual preflight synthetic pixels only; no R54 replay/native/gameplay or performance evidence'})
  (c/'chrome-webgl2-smoke.json').write_text(json.dumps(result,indent=2)+'\n')
 finally:b.close()
PY
stage=final-environment
"$py" - "$c" <<'PY'
import importlib.metadata as m,json,sys,shutil
from pathlib import Path
c=Path(sys.argv[1]);p=c/'apt-plan-receipt.json'
for n in ['chromium-version.txt','font-preflight.json','python-check.txt','ffmpeg-version.txt','ffprobe-version.txt','media-smoke.json','chrome-webgl2-smoke.json']:assert (c/n).is_file()
assert all(shutil.disk_usage(p).free>1024**3+384*1024**2 for p in [c,Path('/tmp')])
(c/'environment.json').write_text(json.dumps({'actualStarted':False,'readyForFrozenR54':True,'browserAvailable':True,'browserDownload':False,'fontEnvironment':'runner-private exact OFL JP subset','mediaInstall':'signed current candidate '+json.loads(p.read_text())['candidateVersion'] if p.exists() else 'existing ffmpeg+ffprobe','python':sys.version,'playwright':m.version('playwright'),'Pillow':m.version('Pillow'),'allSmokesPassed':True,'scope':'environment-only preflight; original R54 not yet executed'},indent=2)+'\n')
PY
