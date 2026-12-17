#!/bin/sh
# Manual local build, never run during installation or plugin initialization.
set -eu
cd "$(dirname "$0")"
umask 077
work=$(mktemp -d "$PWD/.watch-build.XXXXXXXX")
cleanup() {
  case "$work" in "$PWD"/.watch-build.????????) rm -f "$work/HybridVaultWatch" "$work/watch-pin.json"; rmdir "$work";; esac
}
trap cleanup EXIT
xcrun swiftc -O -target "$(uname -m)-apple-macosx13.0" watch.swift -o "$work/HybridVaultWatch"
/usr/bin/codesign --force --sign - --options runtime --identifier ai.hplatform.hybrid-vault.watch "$work/HybridVaultWatch"
/usr/bin/codesign --verify --strict "$work/HybridVaultWatch"
chmod 500 "$work/HybridVaultWatch"
digest=$(/usr/bin/shasum -a 256 "$work/HybridVaultWatch")
printf '{"sha256":"%s"}\n' "${digest%% *}" > "$work/watch-pin.json"
mv -f "$work/HybridVaultWatch" "$PWD/HybridVaultWatch"
mv -f "$work/watch-pin.json" "$PWD/watch-pin.json"
