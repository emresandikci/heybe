#!/bin/sh
# Installs the Heybe binary for macOS or Linux from GitHub Releases.
#   curl -fsSL https://raw.githubusercontent.com/emresandikci/heybe/main/scripts/install.sh | sh
# HEYBE_VERSION picks a version (default: latest), HEYBE_INSTALL_DIR the target (default: ~/.heybe/bin).
#
# With --server it sets up a production Linux server (root and systemd required): binary in /opt/heybe,
# a `heybe` system user, the first superuser and a systemd service. Rerun it to update.
#   curl -fsSL https://raw.githubusercontent.com/emresandikci/heybe/main/scripts/install.sh | sudo sh -s -- --server
# Prompts can be skipped with HEYBE_DOMAIN, HEYBE_SUPERUSER_EMAIL and HEYBE_SUPERUSER_PASSWORD.
set -eu

repo="emresandikci/heybe"
server=0
case "${1:-}" in
  "") ;;
  --server) server=1 ;;
  *)
    echo "error: unknown option $1 (only --server is supported)" >&2
    exit 1
    ;;
esac

if [ "$server" = 1 ]; then
  install_dir=/opt/heybe
else
  install_dir="${HEYBE_INSTALL_DIR:-$HOME/.heybe/bin}"
fi

fail() {
  echo "error: $1" >&2
  exit 1
}

if [ "$server" = 1 ]; then
  [ "$(uname -s)" = Linux ] || fail "--server only works on Linux with systemd"
  [ "$(id -u)" = 0 ] || fail "--server must run as root (use sudo)"
  [ -d /run/systemd/system ] || fail "--server needs systemd, which is not running here"
  command -v runuser >/dev/null 2>&1 || fail "runuser is required"
fi

case "$(uname -s)" in
  Darwin) os=darwin ;;
  Linux) os=linux ;;
  *) fail "unsupported system $(uname -s). Download an archive from https://github.com/$repo/releases" ;;
esac

case "$(uname -m)" in
  x86_64 | amd64) arch=amd64 ;;
  arm64 | aarch64) arch=arm64 ;;
  *) fail "unsupported architecture $(uname -m)" ;;
esac

for cmd in curl unzip; do
  command -v "$cmd" >/dev/null 2>&1 || fail "$cmd is required"
done

version="${HEYBE_VERSION:-}"
if [ -z "$version" ]; then
  # Other packages of the monorepo may publish releases too, so pick the newest core one.
  version="$(curl -fsSL "https://api.github.com/repos/$repo/releases?per_page=30" |
    grep -o '"tag_name": *"@heybejs/core@[^"]*"' | head -n 1 | sed 's/.*@//; s/"$//')"
  [ -n "$version" ] || fail "could not find the latest release"
fi

archive="heybe_${version}_${os}_${arch}.zip"
base="https://github.com/$repo/releases/download/%40heybejs%2Fcore%40$version"
tmp="$(mktemp -d)"
trap 'rm -rf "$tmp"' EXIT

echo "Downloading Heybe $version for $os/$arch"
curl -fsSL -o "$tmp/$archive" "$base/$archive" || fail "download failed: $base/$archive"
curl -fsSL -o "$tmp/checksums.txt" "$base/checksums.txt" || fail "could not download checksums.txt"

expected="$(grep " $archive\$" "$tmp/checksums.txt" | cut -d ' ' -f 1)"
if command -v sha256sum >/dev/null 2>&1; then
  actual="$(sha256sum "$tmp/$archive" | cut -d ' ' -f 1)"
else
  actual="$(shasum -a 256 "$tmp/$archive" | cut -d ' ' -f 1)"
fi
[ -n "$expected" ] && [ "$expected" = "$actual" ] || fail "checksum mismatch for $archive"

unit=/etc/systemd/system/heybe.service
data_dir="$install_dir/hb_data"
updating=0
if [ "$server" = 1 ] && [ -f "$unit" ]; then updating=1; fi
backup_dir=""

unzip -q "$tmp/$archive" -d "$tmp/out"
mkdir -p "$install_dir"

if [ "$updating" = 1 ]; then
  # Stop first so the database files are copied in a consistent state.
  systemctl stop heybe || true
  backup_dir="$install_dir/backups-pre-update/$(date +%Y%m%d-%H%M%S)"
  mkdir -p "$backup_dir"
  chmod 700 "$install_dir/backups-pre-update" "$backup_dir"
  for f in "$data_dir"/*.db*; do
    if [ -e "$f" ]; then cp -p "$f" "$backup_dir/"; fi
  done
  echo "Backed up the databases to $backup_dir"
  if [ -f "$install_dir/heybe" ]; then cp -p "$install_dir/heybe" "$install_dir/heybe.prev"; fi
fi

mv "$tmp/out/heybe" "$install_dir/heybe.new"
chmod 755 "$install_dir/heybe.new"
# The service user must not be able to overwrite its own binary.
if [ "$server" = 1 ]; then chown root:root "$install_dir/heybe.new"; fi
mv -f "$install_dir/heybe.new" "$install_dir/heybe"

echo "Installed $install_dir/heybe"

if [ "$server" = 0 ]; then
  case ":$PATH:" in
    *":$install_dir:"*) ;;
    *) echo "Add it to your PATH, for example: export PATH=\"$install_dir:\$PATH\"" ;;
  esac
  exit 0
fi

# Prompts read from the terminal, because stdin is the script itself under `curl | sh`.
prompt_input() {
  if [ -t 0 ]; then
    echo /dev/stdin
  elif [ -r /dev/tty ]; then
    echo /dev/tty
  fi
}

ask() {
  answer=""
  input="$(prompt_input)"
  [ -z "$input" ] || read -r answer <"$input" || answer=""
}

ask_secret() {
  answer=""
  input="$(prompt_input)"
  [ -n "$input" ] || return 0
  stty -echo <"$input"
  read -r answer <"$input" || answer=""
  stty echo <"$input"
  echo
}

# Lines for the [Service] section. The install dir stays writable because Heybe writes hb_data,
# hb_migrations (automigrate) and hb_hooks there, but the binary in it is owned by root.
hardening() {
  cat <<EOF
NoNewPrivileges=true
ProtectSystem=strict
ReadWritePaths=$install_dir
ProtectHome=true
PrivateTmp=true
LimitNOFILE=65536
EOF
}

write_unit() {
  if [ -n "$domain" ]; then
    exec_start="$install_dir/heybe serve $domain --dir $data_dir --origins https://$domain"
    capability="AmbientCapabilities=CAP_NET_BIND_SERVICE"
  else
    exec_start="$install_dir/heybe serve --dir $data_dir --http 127.0.0.1:8090"
    capability=""
  fi
  cat >"$unit" <<EOF
[Unit]
Description=Heybe
After=network.target

[Service]
User=heybe
WorkingDirectory=$install_dir
ExecStart=$exec_start
Restart=always
$(hardening)
$capability

[Install]
WantedBy=multi-user.target
EOF
}

id heybe >/dev/null 2>&1 ||
  useradd --system --home-dir "$install_dir" --shell "$(command -v nologin || echo /usr/sbin/nologin)" heybe
mkdir -p "$data_dir" "$install_dir/hb_hooks" "$install_dir/hb_migrations"
chown root: "$install_dir"
chmod 755 "$install_dir"
chown -R heybe: "$data_dir" "$install_dir/hb_hooks" "$install_dir/hb_migrations"

# Polls /api/health on the address the unit listens on, for up to 30 seconds.
wait_healthy() {
  exec_line="$(grep '^ExecStart=' "$unit")"
  case "$exec_line" in
    *" --http "*)
      addr="$(echo "$exec_line" | sed 's/.* --http \([^ ]*\).*/\1/; s/^0\.0\.0\.0:/127.0.0.1:/')"
      health_cmd="curl -fsS -m 3 http://$addr/api/health"
      ;;
    *)
      host="$(echo "$exec_line" | sed 's/.* serve \([^ ]*\).*/\1/')"
      # Any answer on port 80 (the HTTPS redirect) counts: the certificate may not be issued yet.
      health_cmd="curl -s -m 3 -o /dev/null -H Host:$host http://127.0.0.1/api/health"
      ;;
  esac
  n=0
  while [ "$n" -lt 15 ]; do
    $health_cmd >/dev/null 2>&1 && return 0
    n=$((n + 1))
    sleep 2
  done
  return 1
}

if [ "$updating" = 1 ]; then
  # Keep the unit unless the domain was changed on purpose.
  if [ -n "${HEYBE_DOMAIN+x}" ]; then
    domain="$HEYBE_DOMAIN"
    write_unit
  elif ! grep -q '^NoNewPrivileges=' "$unit"; then
    # Units written by older versions of this script get the hardening added.
    hardening >"$tmp/hardening"
    awk -v f="$tmp/hardening" '{ print } /^Restart=/ { while ((getline l < f) > 0) print l; close(f) }' "$unit" >"$tmp/unit"
    cat "$tmp/unit" >"$unit"
  fi
  systemctl daemon-reload
  systemctl start heybe
  if wait_healthy; then
    echo "Updated Heybe to $version and restarted the service."
    echo "Previous binary: $install_dir/heybe.prev, database backup: $backup_dir"
    exit 0
  fi
  echo "error: Heybe $version did not become healthy within 30 seconds (check: journalctl -u heybe -n 50)." >&2
  echo "To roll back:" >&2
  echo "  systemctl stop heybe" >&2
  echo "  mv -f $install_dir/heybe.prev $install_dir/heybe" >&2
  echo "  rm -f $data_dir/*.db*" >&2
  echo "  cp -p $backup_dir/* $data_dir/ && chown heybe: $data_dir/*" >&2
  echo "  systemctl start heybe" >&2
  exit 1
fi

domain="${HEYBE_DOMAIN:-}"
if [ -z "${HEYBE_DOMAIN+x}" ]; then
  printf "Domain for HTTPS (empty = 127.0.0.1:8090 only): "
  ask
  domain="$answer"
fi

# An existing database may already hold a superuser and settings, and upsert would overwrite its password.
if [ -e "$data_dir/data.db" ]; then
  echo "Found existing data in $data_dir, keeping its superuser and settings."
else
  # Without a domain Heybe sits behind a reverse proxy on 127.0.0.1, so it reads the client IP
  # from X-Forwarded-For. Applied once, on the first start.
  if [ -z "$domain" ]; then
    defaults="$install_dir/hb_migrations/$(date +%s)_hb_server_defaults.js"
    cat >"$defaults" <<'EOF'
// Written by install.sh --server. Change this setting in the dashboard, not here.
export default {
  up: (app) => app.settings.update({ trustedProxy: { headers: ["X-Forwarded-For"] } }),
};
EOF
    chown heybe: "$defaults"
  fi
  email="${HEYBE_SUPERUSER_EMAIL:-}"
  password="${HEYBE_SUPERUSER_PASSWORD:-}"
  if [ -z "$email" ]; then
    printf "Superuser email: "
    ask
    email="$answer"
  fi
  if [ -z "$password" ]; then
    printf "Superuser password (min 8 characters): "
    ask_secret
    password="$answer"
  fi
  { [ -n "$email" ] && [ -n "$password" ]; } ||
    fail "a superuser email and password are required (set HEYBE_SUPERUSER_EMAIL and HEYBE_SUPERUSER_PASSWORD when there is no terminal)"
  runuser -u heybe -- "$install_dir/heybe" superuser upsert "$email" "$password" --dir "$data_dir"
fi

write_unit
systemctl daemon-reload
systemctl enable --now heybe

if [ -n "$domain" ]; then
  base="https://$domain"
else
  base="http://127.0.0.1:8090"
fi
echo
echo "Heybe $version is running."
echo "Dashboard: $base/_/"
echo "API:       $base/api/"
echo "Logs:      journalctl -u heybe -f"
echo "Update:    curl -fsSL https://raw.githubusercontent.com/$repo/main/scripts/install.sh | sudo sh -s -- --server"
