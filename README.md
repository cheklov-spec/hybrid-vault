# Hybrid Vault for DeepSeek Harness

![Hybrid Vault for DeepSeek Harness](https://raw.githubusercontent.com/cheklov-spec/hybrid-vault/main/assets/hybrid-vault.png)

**Your secrets belong to you, not your AI.**

Copyright 2026 cheklov-spec · [Apache License 2.0](LICENSE)

[Русский](README.ru.md) · [Security and privacy](SECURITY.md) · [Contributing](CONTRIBUTING.md)

Hybrid Vault adds a **Vault** tab and credential request cards to DeepSeek Harness (DSH). Enter a new key in a card or select a compatible record. The agent gets a reference, not the value entered in the form. Saving, continuing the conversation and authorizing a network operation are three separate actions.

**Public beta:** [Download 0.6.0-beta.1 from GitHub Releases](https://github.com/cheklov-spec/hybrid-vault/releases/tag/v0.6.0-beta.1). This is a third-party plugin, not an official DSH bundle. Start with disposable credentials. No independent security audit has been performed.

## Install and update

- **From source now:** follow [the development instructions](CONTRIBUTING.md), then enter the absolute package directory in **Plugins → Add plugin**. Keep the directory in place: DSH links it. Git sources do not include native binaries.
- **From GitHub Releases:** download `hybrid-vault-0.6.0-beta.1.tgz` and `SHA256SUMS.txt` into the same folder. Verify with `shasum -a 256 -c SHA256SUMS.txt` on macOS, then enter the absolute path to the `.tgz` in **Plugins → Add plugin**. Choose the `.tgz`, not the source ZIP.
- **npm:** check that `hybrid-vault@0.6.0-beta.1` is available from `dcheklov`, then enter `hybrid-vault@beta` in **Plugins → Add plugin**. If the package is unavailable, use the GitHub release above.
- **Update:** export a backup first. For registry installs use **Plugins → Refresh → Hybrid Vault → Versions** when a newer compatible release is available. For a linked checkout, review changes, update the source and reload the plugin. Never run two hosts against one storage directory. Do not downgrade against live data.

Use a trusted DSH host and check the package's `engines.dsh` requirement. The vault lives on the **host**, not necessarily on the device displaying the UI.

## First five minutes

1. In chat, select **Set up Hybrid Vault**. **Later** hides the invitation; you can start from **Vault** or the first request card instead.
2. Create and confirm a unique master password in the plugin dialog, **never in a chat message**. Keep it separately. The plugin cannot recover a forgotten password.
3. If offered, enable Touch ID or skip it. The master password remains available.
4. Add a test entry, lock Vault, then unlock and verify the entry. Under **Vault settings**, review idle locking (default: 15 minutes) and download an encrypted backup.
5. Ask the main agent to request a credential using `vault_request`. Check the purpose, then save a new value or select an existing one. **Continue** sends a reference to the current conversation. Request cards expire after 30 minutes.

You can add a new record while a v2 vault is locked. Reading, choosing, editing or deleting existing records requires unlocking. Use categories, tags, favorites and expiry filters to find records. Expiry dates include the entire UTC day. The password generator creates a 24-character password locally; it does not change any account password for you.

## What the agent and servers see

- `vault_list` and `vault_describe` can show metadata such as titles, references and field labels while unlocked. Do not put secrets in titles, reasons, labels, placeholders or URLs.
- `vault_use` requires one-time approval. **The displayed destination receives the API key.** Check it before approving. The supported operations list Hapy or OpenAI model IDs and MCP tool or resource names, not resource contents. OpenAI requires an explicit binding to `https://api.openai.com`. MCP requires exact HTTPS endpoints configured in `allowedMcpUrls` and is off by default.
- A record's optional HTTPS origin restriction further limits plugin requests; it does not limit manual copying. Treat server responses as untrusted. See [the security model](SECURITY.md).

## Backup and recovery

Use **Vault settings → Download encrypted backup**. Protect the `.hvbackup` file and keep the password used **at export time** separately. Test recovery in a separate vault. In an unlocked v2 destination, select **Import from backup**, supply that password, review the file and counts, then confirm within 60 seconds. Import creates new records and renames collisions; importing twice creates duplicates. The limit is 12 MiB. Touch ID, history, settings and activity logs are not transferred.

Storage defaults to `~/.dsh/hybrid-vault` on the host. For a filesystem backup, close DSH and preserve `vault.json` **together with** `vault-v2.pin`. Never replace the only copy when troubleshooting. If history is damaged, preserve it before recovery; the Vault tab can still work without chat cards.

## Experimental macOS integration

**Touch ID is experimental and Apple Silicon only.** It requires native arm64 DSH Desktop on macOS 13+ with enrolled fingerprints. Detection runs on the DSH host without a fingerprint prompt. When unavailable, biometric sign-in actions are hidden and the v2 settings switch is disabled. A previous enrollment can still be removed after password login. If fingerprints change or you move to another Mac, unlock with your password and set up Touch ID again.

The npm beta is packaged with ad-hoc-signed local helpers for Touch ID and lock notifications. They are not Developer ID releases. Gatekeeper, filesystem permissions or package layout may prevent execution. Do not bypass macOS protections. Use the password and manual locking if helpers are unavailable. Sleep and screen-lock notifications are best effort; always lock Vault before leaving your device. Source builds require [explicit manual compilation](CONTRIBUTING.md); installation does not run build scripts.
