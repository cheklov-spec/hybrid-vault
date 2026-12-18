#!/bin/sh
# Explicit local build only. Never invoked by the plugin or an npm lifecycle.
set -eu
cd "$(dirname "$0")"
umask 077
work=$(mktemp -d "$PWD/.touch-build.XXXXXXXX")
cleanup() {
  case "$work" in "$PWD"/.touch-build.????????) rm -f "$work/HybridVaultTouch" "$work/touch-pin.json"; rmdir "$work";; esac
}
trap cleanup EXIT
xcrun swiftc -O -target "$(uname -m)-apple-macosx13.0" touch.swift -o "$work/HybridVaultTouch"
/usr/bin/codesign --force --sign - --options runtime --identifier ai.hplatform.hybrid-vault.touch "$work/HybridVaultTouch"
/usr/bin/codesign --verify --strict "$work/HybridVaultTouch"
chmod 500 "$work/HybridVaultTouch"
digest=$(/usr/bin/shasum -a 256 "$work/HybridVaultTouch")
printf '{"sha256":"%s"}\n' "${digest%% *}" > "$work/touch-pin.json"
# macOS uses the executable name in the biometric consent dialog.
mv -f "$work/HybridVaultTouch" "$PWD/Hybrid Vault"
mv -f "$work/touch-pin.json" "$PWD/touch-pin.json"
