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
assert hashlib.sha256((src/'freeze-r69.json').read_bytes()).hexdigest()=='029366005bc7b398d2d2ead366df970fe374dd745df977ce582ad58e5c8bd442'
PY
chrome="$(cat "$c/chrome-path.txt")";uid="$(id -u)";gid="$(id -g)";parent="$(readlink /proc/self/ns/net)"
check_main(){ test "$(git ls-remote --exit-code https://github.com/takunet/junsei-simulator.git refs/heads/main | cut -f1)" = "$R69_EXPECTED_BASE";}
trial(){
 local isolation="$1" port="$2" ttl="$3" rc
 check_main
 test ! -e "$src/actual-r69-pc-high-w2-$isolation-run1"
 # Browser and server inside same isolated namespace, root only configures its own lo then drops UID.
 set +e
 timeout --signal=TERM --kill-after=10s "$ttl" sudo -n unshare --net -- bash "$d/namespace-entry.sh" "$uid" "$gid" "$HOME" "$parent" "$isolation" "$py" "$src/run-r69-browser.py" --go root-approved-r69-isolated-browser-trial --freeze-sha 029366005bc7b398d2d2ead366df970fe374dd745df977ce582ad58e5c8bd442 --browser "$chrome" --viewport pc --quality high --worker 2 --isolation "$isolation" --port "$port" > "$c/$isolation-driver.log" 2>&1
 rc=$?
 set -e
 printf '{"scope":"one isolated native/browser diagnostic, no retry","isolation":"%s","exitCode":%s,"endUTC":"%s"}\n' "$isolation" "$rc" "$(date -u +%FT%TZ)" > "$c/$isolation-driver-exit.json"
 grep -F '{"scope":"ephemeral loopback-only namespace then dropped UID"' "$c/$isolation-driver.log" > "$c/$isolation-namespace.json" || true
 cat "$c/$isolation-driver.log"
 if [ "$isolation" = off ]; then
  test "$rc" = 0
  node "$src/verify-r69-actual.mjs" "$src/actual-r69-pc-high-w2-$isolation-run1" > "$c/$isolation-readback.json"
 else
  # Do not change originals. Derived view contains only read-only links to actual leaves and reconstructed result.json.
  set +e
  node "$src/durable-raw-readback.mjs" "$src/actual-r69-pc-high-w2-on-run1" "$RUNNER_TEMP/r69-derived-readback" "$c/on-driver-exit.json" > "$c/on-durable-readback.json"
  drc=$?
  nrc=2;grc=2;irc=2;rrc=2
  if [ -s "$RUNNER_TEMP/r69-derived-readback/result.json" ]; then
   node "$src/native-interface-raw-readback.mjs" "$RUNNER_TEMP/r69-derived-readback" > "$c/on-native-interface-readback.json"
   nrc=$?
   node "$src/verify-r69r1-actual-boundary.mjs" "$RUNNER_TEMP/r69-derived-readback" > "$c/on-initial-boundary-readback.json"
   irc=$?
   if [ "$nrc" = 0 ] && [ -s "$src/actual-r69-pc-high-w2-on-run1/browser-physics-receipt.json" ] && [ -s "$src/actual-r69-pc-high-w2-on-run1/browser-render-receipt.json" ]; then
    node "$src/general-readback.mjs" "$RUNNER_TEMP/r69-derived-readback" "$c/on-native-interface-readback.json" > "$c/on-readback.json" 2> "$c/on-legacy-general-stderr.log"
    grc=$?
    cat "$c/on-legacy-general-stderr.log"
    if [ "$drc" = 0 ] && [ "$irc" = 0 ]; then
     node "$src/cooperative-research-readback.mjs" "$RUNNER_TEMP/r69-derived-readback" "$c/on-native-interface-readback.json" "$c/on-durable-readback.json" "$c/on-initial-boundary-readback.json" > "$c/on-cooperative-research-readback.json" 2> "$c/on-cooperative-research-stderr.log"
     rrc=$?
     cat "$c/on-cooperative-research-stderr.log"
    fi
   fi
  fi
  set -e
  printf '{"driver":%s,"durable":%s,"native":%s,"initial":%s,"general":%s,"cooperativeResearch":%s,"retry":0}\n' "$rc" "$drc" "$nrc" "$irc" "$grc" "$rrc" > "$c/on-readback-exits.json"
  check_main
  if [ "$rc" != 0 ] || [ "$drc" != 0 ] || [ "$nrc" != 0 ] || [ "$irc" != 0 ] || [ "$rrc" != 0 ]; then return 1; fi
  # Maintain legacy general failure as workflow NG, after separate research report.
  python3 "$d/evaluate-result.py"
  if [ "$grc" != 0 ]; then return 1; fi
 fi
 check_main
}
trial off 18769 90s
# Only after verified negative capability. No accidental native work in off.
"$py" - "$c" "$src" <<'PY'
import json,pathlib,sys
c=pathlib.Path(sys.argv[1]);s=pathlib.Path(sys.argv[2])/'actual-r69-pc-high-w2-off-run1';r=json.loads((c/'off-readback.json').read_text());q=json.loads((s/'browser-fallback.json').read_text());n=json.loads((c/'off-namespace.json').read_text())
assert r['fallbackOnly'] and not r['actualPhysics'] and not q['cap']['isolated'] and q['classification']=='existing-2d-required' and not (s/'result.json').exists() and not (s/'result-parts-root.json').exists()
assert n['interfaceCount']==1 and n['ipv4DefaultRoutes']==n['ipv6DefaultRoutes']==0 and n['uid']>0
PY
trial on 18770 360s
