#!/bin/bash
# Entered only via sudo unshare --net. No host network changes.
set -euo pipefail
uid="$1";gid="$2";approved_py="$3";script_root="$4";input="$5";work="$6";admission="$7";runid="$8";attempt="$9";head="${10}";arm="${11}"
[ "$arm" = 1 ] || [ "$arm" = 2 ]
ip -j link show > "$input/control/build-net-links.json"
ip -j route show table all > "$input/control/build-net-routes.json"
"$approved_py" - "$input/control/build-net-links.json" "$input/control/build-net-routes.json" <<'PY'
import json,sys
links=json.load(open(sys.argv[1]));routes=json.load(open(sys.argv[2]))
assert [x['ifname'] for x in links]==['lo'] and 'UP' not in links[0].get('flags',[]) and not routes
PY
exec setpriv --reuid "$uid" --regid "$gid" --init-groups --no-new-privs --bounding-set=-all --inh-caps=-all --ambient-caps=-all env -i \
 GITHUB_ACTIONS=true RUNNER_OS=Linux R8_BOUND_RELEASE=r8-fixedlib-newwrapper-clean2-input-and-isolated-v1 GITHUB_JOB=fixedlib_newwrapper_clean2 GITHUB_REPOSITORY=takunet/junsei-simulator R70S_REMOTE_GO=root-approved-r8-fixedlib-newwrapper-clean2-isolated-v1 GITHUB_RUN_ID="$runid" GITHUB_RUN_ATTEMPT="$attempt" R70S_EVENT_HEAD="$head" R8_FIXEDLIB_ARM="$arm" HOME="$work-home" PATH=/usr/bin:/bin \
 PYTHONNOUSERSITE=1 PYTHONDONTWRITEBYTECODE=1 LANG=C.UTF-8 LC_ALL=C.UTF-8 \
 /bin/bash "$script_root/build-inner.sh" "$approved_py" "$script_root" "$input" "$work" "$admission"
