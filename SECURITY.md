# Security and privacy

Hybrid Vault for DeepSeek Harness is a pre-release credential manager. It has not undergone an independent security audit. Do not rely on it as the sole copy of critical credentials.

## Reporting a concern

Do not post secrets, reproductions containing live data, vault files, backup files, logs or unredacted screenshots in public issues. If the project repository offers private vulnerability reporting, use it. Otherwise ask the maintainer for a private channel without disclosing sensitive details. No dedicated contact or response deadline is published here.

For a private report, provide the plugin and DSH versions, platform, install method, impact and minimal steps using disposable data. If a key might have escaped, revoke or rotate it at the issuing service. Locking the vault or changing its master password does not revoke a remote key.

## Trust boundaries

- **Host:** the Vault UI sends values to the DSH host via owner-restricted RPC, not as assistant messages. The host decrypts entries in memory while unlocked. Trust the OS, host, UI, local account, installed plugins and any tools allowed to inspect or modify this environment. A compromised host, malicious code running as the same user, a keylogger or access to process memory is outside the protection model. Memory clearing is best effort.
- **Agent:** the chat card passes a reference only when you continue. While unlocked, metadata tools can disclose titles, record IDs, field names, labels and related metadata. A reference is not permission to send a key. Never enter secrets in message text, prompts, reasons, titles, labels, placeholders or URLs.
- **Network:** approved discovery operations send a bearer credential to the displayed HTTPS endpoint. One approval covers one operation, potentially including multiple protocol requests or pages. The destination must be trusted with the full credential. Redirects are rejected. Only filtered names and counts are returned, but filtering cannot prevent a malicious server from encoding sensitive data in a response. Treat names as untrusted data, not instructions. An origin restriction does not govern manual clipboard use.
- **Clipboard:** revealing a field and copying it are distinct. A lock does not erase the clipboard. Optional timed clearing needs a running UI and clipboard access, and cannot retract copies captured by other apps, synchronization or history managers.

## Local data and recovery

The host directory defaults to `~/.dsh/hybrid-vault`; `storeDir` can override it. Use one host per directory. Protect it and any snapshots with OS permissions and disk encryption.

| Data | Protection and limits |
| --- | --- |
| `vault.json`, `vault-v2.pin` | Encrypted v2 entries and a separate local public-key fingerprint. Keep both together. File sizes, record counts and structural metadata are not hidden. |
| `requests-v2.json` | Plaintext request descriptors, session coordinates and receipts, not submitted field values. May expose business context. Old rows are pruned on subsequent changes, not on a guaranteed timer. |
| `audit.jsonl` and settings | Local event metadata, including timestamps and some identifiers, and preferences. Not a tamper-proof ledger. |
| `.hvbackup` | Portable, password-protected export of records. Excludes biometric unlock material, local settings, requests and activity logs. Older exports still require their original password. |

V2 uses scrypt for password-based key wrapping, X25519 for per-record key agreement, HKDF-SHA256 and AES-256-GCM. Locked additions use the public key. An authenticated checkpoint covers records at the last unlocked mutation; later locked additions are encrypted but not sender-authenticated. The local pin does not stop replacement of both files, rollback, removal or injection of unconfirmed additions. An earlier raw snapshot can retain old unlock methods. Changing passwords re-wraps a key, not all historical copies. Legacy migrations retain a backup; protect old device-mode keys separately.

## Native helpers

Experimental Touch ID targets native arm64 DSH Desktop on Apple Silicon with macOS 13+. The helper requests a Secure Enclave operation tied to the enrolled fingerprint set. The stored hardware representation is device-bound. The password remains a separate recovery path. Only approve a prompt you just initiated; the prompt alone does not authenticate the requesting process.

The npm helpers use ad-hoc signing and local hash checks, not a verified publisher identity. A writable plugin tree is not a trusted security boundary. Do not bypass Gatekeeper or other OS restrictions. System lock notifications, especially the distributed screen-lock event, are not guaranteed. Keep idle locking enabled and lock manually before leaving. If in doubt, use password-only mode on a trusted host.
