#!/bin/bash
# Future only; gated by approved exact layout + acquisition digest; no downloaded code in acquisition-only.
set -euo pipefail
[ "$(id -u)" != 0 ] && [ "$R70S_REMOTE_GO" = root-approved-r8-fixedlib-newwrapper-clean2-isolated-v1 ]
py="$1";scripts="$2";input="$3";work="$4";admission="$5";layout="$(dirname "$admission")/approved-sdk-layout.json"
# Preserve failed arm metadata/available exact output bytes without attempting another build.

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
[ "$scope" = fixedlib-newwrapper-clean2 ]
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
assert layout['scope']=='fixedlib-newwrapper-clean2' and layout['downloadedExecutablesApproved'] is True and layout['downloadedExecutableInvoked'] is False and layout['configurationApproved'] is True and not layout['buildPrepared']
INNERPY
# The new fixed library must also be fully hash/CRC/order reverified before the first downloaded executable.
"$py" - "$scripts" "$input" <<'FIXPY'
import sys
from pathlib import Path
sys.path.insert(0,sys.argv[1]);from frozen_archive import all_frozen
all_frozen(Path(sys.argv[2]))
from old_baseline import verify_baseline
verify_baseline(Path(sys.argv[2]))
FIXPY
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
json.dump({'scope':'independently approved isolated fixedlib new wrapper only','downloadedExecutableAttempted':True,'first':'pinned-node --version','startJST':datetime.datetime.now(datetime.timezone(datetime.timedelta(hours=9))).isoformat(),'product':False},open(sys.argv[1],'w'))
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
# Direct replay only; native CMake configure/build and PCH creation are not invoked.
src="$(get B)"; export EM_CACHE="$work/cache-B" R70_SOURCE="$src"
"$py" "$scripts/verify_source_cache.py" --stage before-B --work "$work" --input "$input"
"$py" "$scripts/wrapper-only.py" --input "$input" --work "$work" --admission "$admission"
# Candidate-only post-source verification is inside wrapper-only.py; old source leaves are intentionally changed in 2 exact files.
