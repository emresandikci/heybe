#!/bin/sh
# Installs the Heybe binary for macOS or Linux from GitHub Releases.
#   curl -fsSL https://raw.githubusercontent.com/emresandikci/heybe/main/scripts/install.sh | sh
# HEYBE_VERSION picks a version (default: latest), HEYBE_INSTALL_DIR the target (default: ~/.heybe/bin).
set -eu

repo="emresandikci/heybe"
install_dir="${HEYBE_INSTALL_DIR:-$HOME/.heybe/bin}"

fail() {
  echo "error: $1" >&2
  exit 1
}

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

unzip -q "$tmp/$archive" -d "$tmp/out"
mkdir -p "$install_dir"
mv "$tmp/out/heybe" "$install_dir/heybe"
chmod +x "$install_dir/heybe"

echo "Installed $install_dir/heybe"
case ":$PATH:" in
  *":$install_dir:"*) ;;
  *) echo "Add it to your PATH, for example: export PATH=\"$install_dir:\$PATH\"" ;;
esac
