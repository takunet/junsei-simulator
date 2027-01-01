#!/bin/bash
# Future only; gated by approved exact layout + acquisition digest; no downloaded code in acquisition-only.
set -euo pipefail
[ "$(id -u)" != 0 ] && [ "$R70S_REMOTE_GO" = root-approved-r70s-build-pair-isolated ]
py="$1";scripts="$2";input="$3";work="$4";admission="$5";layout="$(dirname "$admission")/approved-sdk-layout.json"
# Explicit capability/no-new-privilege evidence before any downloaded executable.
"$py" - "$input/control/isolation-process-proof.json" <<'INNERPY'
import json,sys,os
x=dict(line.split(':',1) for line in open('/proc/self/status') if ':' in line)
assert os.getuid()!=0 and x['NoNewPrivs'].strip()=='1'
assert all(int(x[k].strip(),16)==0 for k in ('CapEff','CapPrm','CapInh','CapBnd','CapAmb'))
json.dump({'ordinaryUID':os.getuid(),'noNewPrivileges':True,'allCapabilitiesZero':True},open(sys.argv[1],'w'))
INNERPY
"$py" "$scripts/prepare_offline.py" --input-root "$input" --work "$work" --admission "$admission"
scope="$("$py" -c 'import json,sys;print(json.load(open(sys.argv[1]))["executionScope"])' "$admission")"
[ "$scope" = build-pair ]
test -f "$layout" && test -f "$work/prepared-offline.json"
"$py" -c 'import json,sys;x=json.load(open(sys.argv[1]));assert x["actualInput135Verified"] and x["layoutApproved"] and x["downloadedExecutableInvoked"] is False' "$work/prepared-offline.json"
# Current actual full layout compared to exact #404 receipt and approved scope; before any downloaded executable.
"$py" - "$input/control" "$work/prepared-offline.json" <<'INNERPY'
import hashlib,json,sys
from pathlib import Path
p=Path(sys.argv[1]);prepared=json.load(open(sys.argv[2]));x=json.load(open(p/'layout-against-404-proof.json'));layout=json.load(open(p/'realized-layout-receipt.json'))
assert x['originalActualLayoutSHA256']=='d813b6d3f7eeed739a7c95f4cf45827ab61b4936429e62502169a58025a1709e' and x['stableFieldsExact']==18 and x['downloadedExecutableInvoked'] is False and x['actualInput135'] and x['actualInstalled134']
assert hashlib.sha256((p/'realized-layout-receipt.json').read_bytes()).hexdigest()==x['currentActualLayoutSHA256']==prepared['currentActualLayoutSHA256']
assert hashlib.sha256((p/'layout-against-404-proof.json').read_bytes()).hexdigest()==prepared['layoutAgainst404ProofSHA256'] and layout['runIdentity']==prepared['runIdentity']==x['currentRunIdentity']
assert layout['scope']=='build-pair' and layout['downloadedExecutablesApproved'] is True and layout['downloadedExecutableInvoked'] is False and layout['configurationApproved'] is True and not layout['buildPrepared']
INNERPY
# First downloaded executable is below this line, after actual input+layout+isolated gates.
get(){ "$py" -c 'import json,sys;print(json.load(open(sys.argv[1]))[sys.argv[2]])' "$work/prepared-offline.json" "$1"; }
check(){ actual="$(sha256sum "$(get "$1")" | cut -d' ' -f1)";[ "$actual" = "$(get "$1SHA256")" ]; }
for n in emcc empp wasmDis binder toolchain node cli python cmake emconfig;do check "$n";done
export EMSDK="$(get emsdk)" EM_CONFIG="$(get emconfig)" EMSDK_NODE="$(get node)"
export R70_NODE="$(get node)" R70_CLI="$(get cli)"
export NPM_CONFIG_OFFLINE=true NPM_CONFIG_IGNORE_SCRIPTS=true NPM_CONFIG_YES=false NPM_CONFIG_UPDATE_NOTIFIER=false
export PATH="$(get shim):$(dirname "$(get emcc)"):$(dirname "$(get wasmDis)"):$(dirname "$(get node)"):/usr/bin:/bin"
mkdir -p "$HOME" "$work/tmp";export TMPDIR="$work/tmp"
"$py" "$scripts/verify_source_cache.py" --stage before --work "$work" --input "$input"
export EM_CACHE="$work/cache-probe"
"$py" - "$input/control/build-execution-start.json" <<'INNERPY'
import json,datetime,sys
json.dump({'scope':'independently approved isolated build-pair only','downloadedExecutableAttempted':True,'first':'pinned-node --version','startJST':datetime.datetime.now(datetime.timezone(datetime.timedelta(hours=9))).isoformat(),'product':False},open(sys.argv[1],'w'))
INNERPY
"$R70_NODE" --version > "$input/control/node-version.txt"
[ "$(cat "$input/control/node-version.txt")" = v24.19.0 ]
"$(get emcc)" --version > "$input/control/emcc-version.txt"
grep -q '6\.0\.13' "$input/control/emcc-version.txt"
"$(get cmake)" --version > "$input/control/build-cmake-version.txt"
"$py" --version > "$input/control/build-python-version.txt"
# approved layout includes exact initial SDK cache tree policy; future binding required.
"$py" - "$layout" <<'PY'
import json,sys
x=json.load(open(sys.argv[1]))
assert x.get('approved') and x.get('cachePolicy')=='same-verified-sdk-initial-cache-copy-per-variant'
PY
cacheRoot="$(get sdkCache)"; test -d "$cacheRoot"
# Generated PCH input snapshots use only already pinned host Python; no new executable/tool.
capture_pch() {
  "$py" - "$1" "$input/control" "$2" "$3" <<'PCHPY'
from pathlib import Path
import hashlib,json,stat,sys
root,ctrl,mode,stage=Path(sys.argv[1]),Path(sys.argv[2]),sys.argv[3],sys.argv[4]
assert mode in ('A','B') and stage in ('before','after')
rows={}
for suffix in ('hxx.cxx','hxx'):
 p=root/('cmake_pch.'+suffix);dst=ctrl/(mode+'.cmake_pch.'+suffix)
 assert p.is_file() and not p.is_symlink() and p.resolve(strict=True)==p
 assert stat.S_ISREG(p.stat().st_mode) and 0<p.stat().st_size<=1048576
 raw=p.read_bytes()
 if stage=='before':
  assert not dst.exists()
  with dst.open('xb') as f:f.write(raw)
 else:
  assert dst.is_file() and not dst.is_symlink() and dst.read_bytes()==raw
 rows[suffix]={'path':str(p),'artifact':dst.name,'bytes':len(raw),'sha256':hashlib.sha256(raw).hexdigest()}
 if stage=='after':assert rows[suffix]['sha256']==hashlib.sha256(dst.read_bytes()).hexdigest()
if stage=='after':
 with (ctrl/(mode+'.pch-input-post-proof.json')).open('x') as f:json.dump({'mode':mode,'generatedInputStableBeforeAfterBuild':True,'files':rows},f,indent=2)
PCHPY
}
for mode in A B; do
  # The same original cache state, separately copied; no A→B warmed cache advantage.
  src="$(get "$mode")"; bd="$src/Build/R70S"; mkdir "$src/dist"; test -d "$work/cache-$mode"
  "$py" -c 'import shutil,sys;assert shutil.disk_usage(sys.argv[1]).free>=3*1024**3' "$work"
  "$py" "$scripts/verify_source_cache.py" --stage "before-$mode" --work "$work" --input "$input"
  export EM_CACHE="$work/cache-$mode" R70_SOURCE="$src"
  simd=OFF; [ "$mode" = A ] || simd=ON
  "$(get cmake)" -S "$src" -B "$bd" -G 'Unix Makefiles' -DCMAKE_BUILD_TYPE=Distribution \
    -DENABLE_MULTI_THREADING=OFF "-DENABLE_SIMD=$simd" -DBUILD_WASM_COMPAT_ONLY=ON \
    -DENABLE_MEMORY_PROFILER=OFF -DDOUBLE_PRECISION=OFF -DCROSS_PLATFORM_DETERMINISTIC=OFF \
    -DALLOW_MEMORY_GROWTH=OFF -DINITIAL_MEMORY=134217728 -DCMAKE_EXPORT_COMPILE_COMMANDS=ON \
    -DCMAKE_VERBOSE_MAKEFILE=ON -DFETCHCONTENT_FULLY_DISCONNECTED=ON \
    "-DFETCHCONTENT_SOURCE_DIR_JOLTPHYSICS=$(get nativeSource)" "-DPython3_EXECUTABLE=$py" "-DPYTHON=$py" \
    > "$input/control/configure-$mode.log" 2>&1
  cp "$bd/CMakeCache.txt" "$input/control/cache-$mode.txt"
  cp "$bd/compile_commands.json" "$input/control/compile-$mode.json"
  pch_dir="$bd/_deps/joltphysics-build/CMakeFiles/Jolt.dir"
  capture_pch "$pch_dir" "$mode" before
  "$(get cmake)" --build "$bd" --target jolt-wasm-compat --parallel 2 --verbose > "$input/control/build-$mode.log" 2>&1
  capture_pch "$pch_dir" "$mode" after
  cp "$src/dist/jolt-physics.wasm-compat.js" "$input/control/$mode.wasm-compat.js"
  cp "$src/dist/types.d.ts" "$input/control/$mode.types.d.ts"
  "$py" - "$scripts" "$input/control/$mode.wasm-compat.js" "$input/control/$mode.wasm" <<'PY'
import sys
from pathlib import Path
sys.path.insert(0,sys.argv[1]);from inspect_wasm import embedded
Path(sys.argv[3]).write_bytes(embedded(Path(sys.argv[2]).read_bytes()))
PY
  "$(get wasmDis)" "$input/control/$mode.wasm" -o "$input/control/$mode.wat"
done
"$py" "$scripts/verify_source_cache.py" --stage after --work "$work" --input "$input"
"$py" "$scripts/compare_argv.py" --a-compile "$input/control/compile-A.json" --b-compile "$input/control/compile-B.json" \
 --a-log "$input/control/build-A.log" --b-log "$input/control/build-B.log" --a-cache "$input/control/cache-A.txt" --b-cache "$input/control/cache-B.txt" \
 --a-src "$(get A)" --b-src "$(get B)" --a-build "$(get A)/Build/R70S" --b-build "$(get B)/Build/R70S" --a-cache-root "$work/cache-A" --b-cache-root "$work/cache-B" --native-root "$(get nativeSource)" \
 --a-pch-source "$input/control/A.cmake_pch.hxx.cxx" --a-pch-header "$input/control/A.cmake_pch.hxx" \
 --b-pch-source "$input/control/B.cmake_pch.hxx.cxx" --b-pch-header "$input/control/B.cmake_pch.hxx" \
 --a-pch-post "$input/control/A.pch-input-post-proof.json" --b-pch-post "$input/control/B.pch-input-post-proof.json" --out "$input/control/argv-verdict.json"
"$py" "$scripts/inspect_wasm.py" --a "$input/control/A.wasm-compat.js" --b "$input/control/B.wasm-compat.js" \
 --a-wat "$input/control/A.wat" --b-wat "$input/control/B.wat" --types-a "$input/control/A.types.d.ts" --types-b "$input/control/B.types.d.ts" \
 --raw-a "$input/control/A.wasm" --raw-b "$input/control/B.wasm" --out "$input/control/abi-verdict.json"
"$py" - "$input/control/build-pair-receipt.json" "$input/control" <<'INNERPY'
import hashlib,json,sys
from pathlib import Path
p=Path(sys.argv[2]);names=['A.wasm-compat.js','B.wasm-compat.js','A.wasm','B.wasm','A.wat','B.wat','A.types.d.ts','B.types.d.ts','argv-verdict.json','abi-verdict.json','configure-A.log','configure-B.log','build-A.log','build-B.log','compile-A.json','compile-B.json','cache-A.txt','cache-B.txt','A.cmake_pch.hxx.cxx','A.cmake_pch.hxx','B.cmake_pch.hxx.cxx','B.cmake_pch.hxx','A.pch-input-post-proof.json','B.pch-input-post-proof.json','emcc-version.txt','node-version.txt','build-cmake-version.txt','build-python-version.txt','source-cache-before.json','source-cache-before-A.json','source-cache-before-B.json','source-cache-after.json','realized-layout-receipt.json','layout-against-404-proof.json','isolation-process-proof.json','build-net-links.json','build-net-routes.json','build-execution-start.json','acquisition-receipt.json','host-manifest.json']
items={n:{'bytes':(p/n).stat().st_size,'sha256':hashlib.sha256((p/n).read_bytes()).hexdigest()}for n in names}
json.dump({'buildPairComplete':True,'actualArtifacts':items,'nativeOrWasmWorldExecuted':False,'product':False},open(sys.argv[1],'w'),indent=2)
INNERPY
# No WASM instantiation, Jolt import, fixture, renderer, actual native steps.
