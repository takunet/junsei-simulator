#!/usr/bin/env bash
# Only explicit admitted diagnostic actual job. Off fallback then PC B2 once; no other viewports.
set -euo pipefail
d="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
c="$RUNNER_TEMP/r69-control";src="$RUNNER_TEMP/r69-source";py="$RUNNER_TEMP/r69-python/bin/python"
test "$R69_ROOT_ACTUAL_GO" = "root-approved-r69-isolated-browser-trial"
test -s "$c/prepare-receipt.json" && test -s "$c/environment.json"
test "$(cat "$d/expected-main.txt")" = "$R69_EXPECTED_BASE"
"$py" - "$c" "$src" <<'PY'
import pathlib,json,hashlib,sys
c=pathlib.Path(sys.argv[1]);src=pathlib.Path(sys.argv[2]);e=json.loads((c/'environment.json').read_text());assert e['readyForR69'] and not e['actualStarted'] and not e['browserDownload']
p=pathlib.Path(e['chrome']['path']);assert hashlib.file_digest(p.open('rb'),'sha256').hexdigest()==e['chrome']['sha256']
assert hashlib.sha256((src/'freeze-r69.json').read_bytes()).hexdigest()=='831cd99d18c625747d2512eda1c216ab7ef1527f4220ff347a80369d5243cf0f'
PY
chrome="$(cat "$c/chrome-path.txt")";uid="$(id -u)";gid="$(id -g)";parent="$(readlink /proc/self/ns/net)"
check_main(){ test "$(git ls-remote --exit-code https://github.com/takunet/junsei-simulator.git refs/heads/main | cut -f1)" = "$R69_EXPECTED_BASE";}
trial(){
 local isolation="$1" port="$2" ttl="$3" rc
 check_main
 test ! -e "$src/actual-r69-pc-high-w2-$isolation-run1"
 # Browser and server inside same isolated namespace, root only configures its own lo then drops UID.
 set +e
 timeout --signal=TERM --kill-after=10s "$ttl" sudo -n unshare --net -- bash "$d/namespace-entry.sh" "$uid" "$gid" "$HOME" "$parent" "$isolation" "$py" "$src/run-r69-browser.py" --go root-approved-r69-isolated-browser-trial --freeze-sha 831cd99d18c625747d2512eda1c216ab7ef1527f4220ff347a80369d5243cf0f --browser "$chrome" --viewport pc --quality high --worker 2 --isolation "$isolation" --port "$port" > "$c/$isolation-driver.log" 2>&1
 rc=$?
 set -e
 printf '{"scope":"one isolated native/browser diagnostic, no retry","isolation":"%s","exitCode":%s,"endUTC":"%s"}\n' "$isolation" "$rc" "$(date -u +%FT%TZ)" > "$c/$isolation-driver-exit.json"
 grep -F '{"scope":"ephemeral loopback-only namespace then dropped UID"' "$c/$isolation-driver.log" > "$c/$isolation-namespace.json" || true
 cat "$c/$isolation-driver.log"
 test "$rc" = 0
 if [ "$isolation" = off ]; then
  node "$src/verify-r69-actual.mjs" "$src/actual-r69-pc-high-w2-$isolation-run1" > "$c/$isolation-readback.json"
 else
  node "$src/verify-r69r3-actual-boundary.mjs" "$src/actual-r69-pc-high-w2-$isolation-run1" > "$c/on-paid-source-boundary-readback.json"
  node "$src/general-readback.mjs" "$src/actual-r69-pc-high-w2-$isolation-run1" "$c/on-paid-source-boundary-readback.json" > "$c/$isolation-readback.json"
 fi
 check_main
}
trial off 18769 90s
# Only after verified negative capability. No accidental native work in off.
"$py" - "$c" "$src" <<'PY'
import json,pathlib,sys
c=pathlib.Path(sys.argv[1]);s=pathlib.Path(sys.argv[2])/'actual-r69-pc-high-w2-off-run1';r=json.loads((c/'off-readback.json').read_text());q=json.loads((s/'browser-fallback.json').read_text());n=json.loads((c/'off-namespace.json').read_text())
assert r['fallbackOnly'] and not r['actualPhysics'] and not q['cap']['isolated'] and q['classification']=='existing-2d-required' and not (s/'result.json').exists()
assert n['interfaceCount']==1 and n['ipv4DefaultRoutes']==n['ipv6DefaultRoutes']==0 and n['uid']>0
PY
trial on 18770 360s
node "$src/verify-r69r1-actual-boundary.mjs" "$src/actual-r69-pc-high-w2-on-run1" > "$c/on-initial-boundary-readback.json"
python3 "$d/evaluate-result.py"
