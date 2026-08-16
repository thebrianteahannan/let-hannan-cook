#!/usr/bin/env bash
# Start Let Hannan Cook with the house Wi-Fi IP and Tailscale MagicDNS (same idea as fantasy football).
set -euo pipefail
cd "$(dirname "$0")/.."

_tailscale_bin() {
  if command -v tailscale >/dev/null 2>&1; then
    command -v tailscale
    return 0
  fi
  for p in /usr/local/bin/tailscale \
    /Applications/Tailscale.app/Contents/MacOS/tailscale; do
    if [[ -x "$p" ]]; then
      echo "$p"
      return 0
    fi
  done
  return 1
}

_tailscale_magic_dns() {
  local bin
  bin="$(_tailscale_bin)" || return 1
  "$bin" status --json 2>/dev/null | python3 -c '
import json, sys
try:
    d = json.load(sys.stdin)
except Exception:
    raise SystemExit(1)
name = ((d.get("Self") or {}).get("DNSName") or "").strip().rstrip(".")
if not name:
    raise SystemExit(1)
print(name)
'
}

mkdir -p data
LAN_IP="$(ipconfig getifaddr en0 2>/dev/null || true)"
if [[ -z "$LAN_IP" ]]; then
  LAN_IP="$(ipconfig getifaddr en1 2>/dev/null || true)"
fi
if [[ -z "$LAN_IP" && -f data/lan-ip ]]; then
  LAN_IP="$(tr -d '[:space:]' < data/lan-ip)"
fi
if [[ -n "$LAN_IP" ]]; then
  printf '%s\n' "$LAN_IP" > data/lan-ip
fi

export SHARE_HOST="${SHARE_HOST:-$LAN_IP}"
export TAILSCALE_HOST="${TAILSCALE_HOST:-}"
export TAILSCALE_URL="${TAILSCALE_URL:-}"

if TS_BIN="$(_tailscale_bin)"; then
  if TS_DNS="$(_tailscale_magic_dns)"; then
    printf '%s\n' "$TS_DNS" > data/tailscale-host
    export TAILSCALE_HOST="$TS_DNS"
    if "$TS_BIN" serve --bg http://127.0.0.1:8080 >/dev/null 2>&1; then
      printf 'https://%s\n' "$TS_DNS" > data/tailscale-url
      export TAILSCALE_URL="https://$TS_DNS"
      echo "[tailscale] serve https://$TS_DNS  (away, on the tailnet)"
    else
      rm -f data/tailscale-url
      echo "[tailscale] http://$TS_DNS:8080  (away, on the tailnet)"
    fi
  else
    echo "[tailscale] logged out — LAN still works. Log in, then run this script again:"
    "$TS_BIN" status 2>&1 | head -5 || true
  fi
else
  echo "[tailscale] Tailscale app not found; house Wi-Fi only"
fi

echo "[lan] ${SHARE_HOST:-localhost}:8080"
SHARE_HOST="$SHARE_HOST" TAILSCALE_HOST="$TAILSCALE_HOST" TAILSCALE_URL="$TAILSCALE_URL" docker compose up -d "$@"
echo "[up] Admin → People has the Wi-Fi QR and, when Tailscale is up, the away QR."
