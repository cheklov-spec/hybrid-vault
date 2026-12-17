#!/bin/sh
set -eu
cd "$(dirname "$0")"
app="${1:-.}/HybridVaultKeychain.app/Contents"
mkdir -p "$app/MacOS"
xcrun swiftc -O -target "$(uname -m)-apple-macosx13.0" -framework Security -framework LocalAuthentication main.swift -o "$app/MacOS/HybridVaultKeychain"
cp Info.plist "$app/Info.plist"
