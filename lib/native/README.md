# Hybrid Vault macOS Keychain bridge

Run `sh build.sh` from this directory on a Mac with Swift and the macOS SDK.
It targets macOS 13+ on the build host architecture and creates an **unsigned
or ad-hoc** app. It does not install it or interact with Keychain. Rebuild
separately for Intel and Apple Silicon (or produce a universal binary before
signing). Never use a package lifecycle script to build or sign this helper.

The source checkout intentionally returns `keychain.available === false`.
Keep password access independent of Keychain; never delete the password wrapper
on enrollment. Never silently substitute disk key files or a login keychain
item with no user-presence ACL. The system password is entered in macOS alone.

## Release prerequisites

1. Register `ai.hplatform.hybrid-vault.keychain` under the publishing team. Set
   `teamId` in `trust.js` at release time, not from an environment variable or
   the untrusted helper itself. The application identifier prefix must match it.
2. Package an appropriate Developer ID provisioning profile in
   `Contents/embedded.provisionprofile`. Sign the app with Developer ID
   Application, hardened runtime and secure timestamp, using entitlements
   `com.apple.application-identifier` = `TEAMID.ai.hplatform.hybrid-vault.keychain`,
   `com.apple.developer.team-identifier` = `TEAMID` and `keychain-access-groups`
   containing only `TEAMID.ai.hplatform.hybrid-vault.keychain`. Keep this
   identifier, prefix and signing team stable across releases.
3. Notarize and staple the ticket. Preserve signatures, executable permissions
   and the bundle layout on a **real filesystem**, outside ASAR. Distribute the
   bridge and adapter together in a protected, immutable installation: signature
   checks before spawn cannot prevent a same-user file replacement race in a
   writable checkout. The adapter verifies the signed bundle before launch.
4. On a dedicated test Mac, check `available`, provisioned entitlement access,
   Touch ID / system password, denial, duplicate add, removal and offline use.
   `available` is a packaging check, not assurance that a running session has
   unlocked Keychain or that authentication will succeed. Errors must leave the
   password fallback intact. Do not retry a cancelled user prompt automatically.

`put` is create-only (`KEYCHAIN_DUPLICATE` on conflict); `get` returns a fresh
32-byte Buffer for the caller to clear; `remove` is idempotent on a missing
item. Every read uses a fresh LAContext, including the read before deletion.
Secrets traverse anonymous binary pipes only. Status errors do not include
input or system diagnostics. Buffer clearing is best effort, not a guarantee
against process inspection or copies managed by Swift, Node or the OS.
The signed helper is launchable by local processes: user presence gates access,
but it does not authenticate the requesting parent process. Enable operations
only for explicit user actions; never authorize an unexpected system prompt.
