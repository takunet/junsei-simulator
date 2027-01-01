#!/usr/bin/env bash
set -euo pipefail
d="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)";c="$RUNNER_TEMP/front24-control";h="$RUNNER_TEMP/front24-harness";src="$RUNNER_TEMP/front24-source-root";py="$RUNNER_TEMP/front24-python/bin/python"
test "$FRONT24_ROOT_ACTUAL_GO" = "root-approved-H32-active-prefix-one-isolated-display-study";test -s "$c/prepare-receipt.json" && test -s "$c/environment.json" && test ! -e "$h/actual-run1"
test "$(cat "$d/expected-main.txt")" = "$FRONT24_EXPECTED_BASE"
"$py" - "$c" "$h" <<'PY'
import json,pathlib,hashlib,sys
c,h=map(pathlib.Path,sys.argv[1:]);e=json.loads((c/'environment.json').read_text());assert e['ready'] and not e['actualStarted'] and not e['browserDownload'];assert hashlib.sha256((h/'freeze.json').read_bytes()).hexdigest()=='ae5f0f21d4c5b3d1595682116e979f36f39035d81fd60e225c1a0a9cb5ba01ea';p=pathlib.Path(e['chrome']['path']);assert hashlib.file_digest(p.open('rb'),'sha256').hexdigest()==e['chrome']['sha256']
PY
check_main(){ test "$(git ls-remote --exit-code https://github.com/takunet/junsei-simulator.git refs/heads/main | cut -f1)" = "$FRONT24_EXPECTED_BASE";}
check_main
uid="$(id -u)";gid="$(id -g)";parent="$(readlink /proc/self/ns/net)";chrome="$(cat "$c/chrome-path.txt")"
set +e
timeout --signal=TERM --kill-after=10s 780s sudo -n unshare --net -- bash "$d/namespace-entry.sh" "$uid" "$gid" "$HOME" "$parent" actual env H_FRONT24_EXISTING_SOURCE_ROOT="$src" H_FRONT24_ROOT_ACTUAL_GO="root-approved-H32-active-prefix-one-isolated-display-study" H_FRONT24_FREEZE_SHA=ae5f0f21d4c5b3d1595682116e979f36f39035d81fd60e225c1a0a9cb5ba01ea H_FRONT24_ACTUAL_CHROME="$chrome" "$py" -B "$h/run-front24-ab.py" actual-run1 > "$c/actual-driver.log" 2>&1
rc=$?
set -e
printf '{"scope":"one isolated display-only A/B; no retry","exitCode":%s,"endedUTC":"%s","retry":0}\n' "$rc" "$(date -u +%FT%TZ)" > "$c/actual-driver-exit.json"
grep -F '{"scope":"ephemeral loopback-only namespace then dropped UID"' "$c/actual-driver.log" > "$c/actual-namespace.json" || true
cat "$c/actual-driver.log"
check_main
exit "$rc"
