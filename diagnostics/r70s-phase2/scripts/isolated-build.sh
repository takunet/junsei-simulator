#!/bin/bash
set -euo pipefail
[ "$GITHUB_ACTIONS" = true ] && [ "$R70S_REMOTE_GO" = root-approved-r70s-build-pair-isolated ]
d="$(cd "$(dirname "$0")" && pwd)"
input="$1";work="$2";admission="$3"
approved_py="$(python3 -c 'import json,sys;print(json.load(open(sys.argv[1]))["approvedHostPython"])' "$admission")"
test -f "$input/control/acquisition-receipt.json"
python3 -c 'import json,sys;x=json.load(open(sys.argv[1]));assert x["executionScope"]=="build-pair" and x["downloadedExecutablesApproved"] is True' "$admission"
[ "$GITHUB_RUN_ATTEMPT" = 1 ] && [ "$RUNNER_OS" = Linux ]
sudo -n unshare --net -- /bin/bash "$d/namespace-entry.sh" "$(id -u)" "$(id -g)" "$approved_py" "$d" "$input" "$work" "$admission" "$GITHUB_RUN_ID" "$GITHUB_RUN_ATTEMPT" "$R70S_EVENT_HEAD"
