# Security and privacy

Hybrid Vault for DeepSeek Harness is a credential manager. It has not undergone an independent security audit yet; an external audit is planned before 1.0. Do not rely on it as the sole copy of critical credentials.

## Reporting a concern

Use [GitHub private vulnerability reporting](https://github.com/cheklov-spec/hybrid-vault/security/advisories/new). Do not post secrets, reproductions containing live data, vault files, backup files, logs or unredacted screenshots in public issues.

For a private report, provide the plugin and DSH versions, platform, install method, impact and minimal steps using disposable data. If a key might have escaped, revoke or rotate it at the issuing service. Locking the vault or changing its master password does not revoke a remote key.

## Trust boundaries

### Private view and agent requests (0.10 preview)

`vault_private_view` returns a card descriptor, never a secret. The owner chooses a field in a local dialog after unlocking. Showing and copying require separate user gestures. The Host checks the owner, field and revision before returning a value to the UI. No agent-facing Vault method returns a plaintext value, writes it to a user-selected file, or copies it. Names, field labels and other metadata are not private storage.

The plugin also denies explicit agent tool calls that target the Vault directory, export a Vault reference through selected file or shell tools, or use recognized clipboard commands. This can block unrelated clipboard automation. These checks are defense in depth, **not an OS sandbox**: obfuscated commands, other tools, screen capture, simulated input, a compromised client and processes with the same OS identity remain outside this guarantee. A trusted browser event does not prove a human initiated it. Use a separate OS account and restrict agent tools for stronger isolation. Never paste a copied value into chat. Server response filtering covers known direct and common encoded echoes, not arbitrary transformations.

Duplicate matching uses unlocked records in memory. Locked saves never query existing secrets; there is no persistent plaintext fingerprint index. The Duplicates filter only reports matching active records. Review bindings before removing an entry.

### Data flows

- **Host:** the Vault UI sends values to the DSH host via owner-restricted RPC, not as assistant messages. The host decrypts entries in memory while unlocked. Trust the OS, host, UI, local account, installed plugins and any tools allowed to inspect or modify this environment. A compromised host, malicious code running as the same user, a keylogger or access to process memory is outside the protection model. Memory clearing is best effort.
- **Agent:** the chat card passes a reference only when you continue. While unlocked, metadata tools can disclose titles, record IDs, field names, labels and related metadata. A reference is not permission to send a key. Never enter secrets in message text, prompts, reasons, titles, labels, placeholders or URLs.
- **Shield:** plain text pasted into a supported chat editor is scanned locally. Recognition and saving are on by default for initialized v2 vaults, including during idle lock. A detected key is sent to the DSH host, not inserted as plaintext into the draft. Detection is not guaranteed. Typing, files, drag-and-drop, other editors and unsupported formats are not protected. Turning off warnings lets ambiguous input through. Use the private card for sensitive values. Clearing a draft does not delete saved entries. Treat names and addresses as public metadata.
- **Network:** a grant covers all current and future tools at the approved endpoint across chats, including changes, until revoked. The server receives the actual key. DSH controls HTTP, redirects, retries, discovery and attachments. A trusted process may retain values in memory. Treat server output as untrusted: filtering cannot stop a malicious recipient from encoding or redistributing secrets. Disconnecting does not revoke the upstream key or undo completed requests.
- **Idle lock:** with a working system observer, approved connections may retain per-entry decryption keys in memory for up to eight hours after sign-in even when the Vault UI locks. Manual lock, received sleep/lock notifications, monitor loss and restarting end that session. Unlocking restores eligible connections. Key rotation preserves the grant. Use manual lock before leaving the device.
- **Clipboard:** revealing a field and copying it are distinct. A lock does not erase the clipboard. Optional timed clearing needs a running UI and clipboard access, and cannot retract copies captured by other apps, synchronization or history managers.

## Local data and recovery

The host directory defaults to `~/.dsh/hybrid-vault`; `storeDir` can override it. Use one host per directory. Protect it and any snapshots with OS permissions and disk encryption.

| Data | Protection and limits |
| --- | --- |
| `vault.json`, `vault-v2.pin` | Encrypted v2 entries and a separate local public-key fingerprint. Keep both together. File sizes, record counts and structural metadata are not hidden. |
| `requests-v2.json` | Plaintext request descriptors, session coordinates and receipts, not submitted field values. May expose business context. Old rows are pruned on subsequent changes, not on a guaranteed timer. |
| `audit.jsonl` and settings | Local event metadata, including timestamps and some identifiers, and preferences. Not a tamper-proof ledger. |
| `mcp-names.json` and DSH credentials | Server names and vault ID are indexed locally. DSH stores opaque service references, not API keys. Neither alone grants access. |
| `.hvbackup` | Portable, password-protected export of records. Excludes biometric unlock material, local settings, requests and activity logs. Older exports still require their original password. |

V2 uses scrypt for password-based key wrapping, X25519 for per-record key agreement, HKDF-SHA256 and AES-256-GCM. Locked additions use the public key. An authenticated checkpoint covers records at the last unlocked mutation; later locked additions are encrypted but not sender-authenticated. The local pin does not stop replacement of both files, rollback, removal or injection of unconfirmed additions. An earlier raw snapshot can retain old unlock methods. Changing passwords re-wraps a key, not all historical copies. Legacy migrations retain a backup; protect old device-mode keys separately.

## Connection limits

In 0.10, Vault contributes HTTPS Streamable HTTP grants (Bearer or X-API-Key) to an isolated instance of the installed DSH manager. DSH loads tools on demand. This is separate from the global Settings list: no existing profile entries or global providers are replaced. An unlock restores compatible saved grants. A name already configured by the host cannot be reused. Native support was tested on DSH Desktop 0.3.0-rc.3. Without the native package, Vault remains usable for storage but cannot mount grants.

For these grants, known credential reflections in tool results are withheld before the tool result is committed. An additional request check can stop a model call when a currently resolved key of eight or more characters is found in text or tool schemas. This is not retrospective cleanup or general data loss prevention: manually entered text and tool arguments may be recorded before the check, and attachments, historical keys and arbitrary transformations are not covered. Check status before retrying an uncertain operation. Portable backups do not transfer grants. Back up before updating; do not downgrade a live vault.

## Native helpers

Experimental Touch ID targets native arm64 DSH Desktop on Apple Silicon with macOS 13+. The helper requests a Secure Enclave operation tied to the enrolled fingerprint set. The stored hardware representation is device-bound. The password remains a separate recovery path. Only approve a prompt you just initiated; the prompt alone does not authenticate the requesting process.

The npm helpers use ad-hoc signing and local hash checks, not a verified publisher identity. A writable plugin tree is not a trusted security boundary. Do not bypass Gatekeeper or other OS restrictions. System lock notifications, especially the distributed screen-lock event, are not guaranteed. Keep idle locking enabled and lock manually before leaving. If in doubt, use password-only mode on a trusted host.
