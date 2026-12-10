#!/usr/bin/env bash
# Run mbc-app's rules tests against a rules file (default: the repo's firestore.rules).
# Uses its own Firestore emulator on 8356-8359; never touches 8348-8355.
set -u
here="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
root="$(cd "$here/../.." && pwd)"
rules="${1:-$root/firestore.rules}"
[ -f "$rules" ] || { echo "rules file not found: $rules" >&2; exit 2; }
rules="$(cd "$(dirname "$rules")" && pwd)/$(basename "$rules")"

log="$(mktemp)"
pgid=""
cleanup() {
  [ -n "$pgid" ] && kill -- "-$pgid" 2>/dev/null
  sleep 2
  for p in 8356 8357 8358 8359; do
    pid="$(ss -ltnp "sport = :$p" 2>/dev/null | grep -o 'pid=[0-9]*' | head -1 | cut -d= -f2)"
    [ -n "$pid" ] && kill "$pid" 2>/dev/null
  done
  sleep 1
  rm -f "$log"
}
trap cleanup EXIT

for p in 8356 8357 8358 8359; do
  if ss -ltn "sport = :$p" | grep -q LISTEN; then echo "port $p already in use" >&2; exit 2; fi
done

cd "$here"
setsid env -u HTTPS_PROXY -u https_proxy -u HTTP_PROXY -u http_proxy \
  firebase emulators:start --only firestore --project demo-mbc --config "$here/firebase.json" \
  >"$log" 2>&1 </dev/null &
pgid=$!

for _ in $(seq 1 60); do
  grep -q 'All emulators ready' "$log" && break
  sleep 1
done
grep -q 'All emulators ready' "$log" || { echo "emulator did not start:" >&2; tail -20 "$log" >&2; exit 2; }

RULES_FILE="$rules" RULES_PORT=8356 \
  env -u HTTPS_PROXY -u https_proxy -u HTTP_PROXY -u http_proxy -u NO_PROXY -u no_proxy \
  node --test "$here/rules.test.mjs"
exit $?
