#!/usr/bin/env bash
# Executed inside an already-created, ephemeral network namespace. No host/global settings.
set -euo pipefail
test "$#" -ge 6
uid="$1";gid="$2";home="$3";parent_ns="$4";label="$5";shift 5
test "$uid" -gt 0 && test "$gid" -gt 0 && test "$(id -u)" = 0
test "$(readlink /proc/self/ns/net)" != "$parent_ns"
test "$(ip -o link show | wc -l)" = 1
ip link set lo up
test "$(ip -o link show | wc -l)" = 1
test -z "$(ip route show default)" && test -z "$(ip -6 route show default)"
printf '{"scope":"ephemeral loopback-only namespace then dropped UID","label":"%s","uid":%s,"gid":%s,"netNamespace":"%s","hostNamespace":"%s","interfaceCount":1,"ipv4DefaultRoutes":0,"ipv6DefaultRoutes":0,"globalNetworkModified":false}\n' "$label" "$uid" "$gid" "$(readlink /proc/self/ns/net)" "$parent_ns"
# All browser/native execution as the normal runner. No credentials or host external network.
exec setpriv --reuid "$uid" --regid "$gid" --init-groups --no-new-privs -- env HOME="$home" PATH="/usr/bin:/bin:/usr/local/bin" "$@"
