#!/bin/bash
set -euo pipefail
[ "$GITHUB_ACTIONS" = true ] && [ "$R70S_REMOTE_GO" = root-approved-r8-fixedlib-newwrapper-clean2-isolated-v1 ] && [ "$R8_BOUND_RELEASE" = r8-fixedlib-newwrapper-clean2-input-and-isolated-v1 ] && [ "$GITHUB_JOB" = fixedlib_newwrapper_clean2 ] && [ "$GITHUB_REPOSITORY" = takunet/junsei-simulator ] && [ "$RUNNER_TEMP" = /home/runner/work/_temp ]
d="$(cd "$(dirname "$0")" && pwd)"
input="$1";work="$2";admission="$3";arm="$4"
[ "$arm" = 1 ] || [ "$arm" = 2 ]
approved_py="$(python3 -c 'import json,sys;print(json.load(open(sys.argv[1]))["approvedHostPython"])' "$admission")"
test -f "$input/control/acquisition-receipt.json"
python3 -c 'import json,sys;x=json.load(open(sys.argv[1]));assert x["executionScope"]=="fixedlib-newwrapper-clean2" and x["downloadedExecutablesApproved"] is True' "$admission"
[ "$GITHUB_RUN_ATTEMPT" = 1 ] && [ "$RUNNER_OS" = Linux ]
sudo -n unshare --net -- /bin/bash "$d/namespace-entry.sh" "$(id -u)" "$(id -g)" "$approved_py" "$d" "$input" "$work" "$admission" "$GITHUB_RUN_ID" "$GITHUB_RUN_ATTEMPT" "$R70S_EVENT_HEAD" "$arm"
