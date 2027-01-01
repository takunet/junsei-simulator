#!/bin/bash
set -euo pipefail
[ "$(id -u)" != 0 ] && [ "$R70S_REMOTE_GO" = root-approved-r70s-layout-isolated ]
py="$1";scripts="$2";input="$3";work="$4";admission="$5"
"$py" - "$input/control/isolation-process-proof.json" <<'INNERPY'
import json,sys,os
x=dict(line.split(':',1) for line in open('/proc/self/status') if ':' in line)
assert os.getuid()!=0 and x['NoNewPrivs'].strip()=='1'
assert all(int(x[k].strip(),16)==0 for k in ('CapEff','CapPrm','CapInh','CapBnd','CapAmb'))
json.dump({'ordinaryUID':os.getuid(),'noNewPrivileges':True,'allCapabilitiesZero':True},open(sys.argv[1],'w'))
INNERPY
"$py" "$scripts/prepare_offline.py" --input-root "$input" --work "$work" --admission "$admission"
test ! -e "$work/prepared-offline.json"
"$py" - "$input/control/realized-layout-receipt.json" <<'INNERPY'
import json,sys,hashlib
x=json.load(open(sys.argv[1]))
assert x['scope']=='layout-only' and x['actualInput135'] and x['strictSelectedInputObjects']==135 and x['canonicalNpmInstallPaths']==134 and x['allRealizedArchiveFilesVerified']
assert x['downloadedExecutableInvoked'] is False and x['downloadedExecutablesApproved'] is False and x['buildPrepared'] is False and x['configurationApproved'] is False
for k in ('normalizedCandidateLiteralText','resolvedCandidateLiteralText'):
 assert hashlib.sha256(x[k].encode()).hexdigest()==x[k+'SHA256']
INNERPY
exit 0
