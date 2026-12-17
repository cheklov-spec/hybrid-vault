# Hybrid Vault for DeepSeek Harness

**Experimental Touch ID:** Apple Silicon only, macOS 13+ and native arm64 DSH Desktop. Requires enrolled fingerprints, Secure Enclave and a working helper. The local helpers are ad-hoc signed, not notarized. Do not bypass macOS security controls. Password access is independent of biometrics.

**First time?** Select **Set up Hybrid Vault** above the chat input. Use the private setup dialog, never a message, for your master password. You can skip Touch ID. **Later** dismisses the invitation; setup remains available from Vault and the first request card.

**Vault** is a separate conversation tab. Add a secret, choose a template, or define one or two custom fields. Search and expand an entry to show or copy a single value. Values hide after 15 seconds. The clipboard is separate from the vault.

**Chat** shows one card under the answer that requested credentials. Fill in the card, not the message box, or select a compatible existing entry after unlocking v2. Names, field labels and the request reason are not secrets. Saving or selecting leaves a receipt without starting a new reply. Choose **Continue** on the latest receipt to resume with a reference, never the entered value. Dismiss does not save anything. A pending form is valid for 30 minutes.

**Settings** lets you change your master password and choose an idle-lock interval. Existing backups require the password used when they were created. Changing a password does not invalidate previously copied backups.

**Vault settings** includes Touch ID on compatible Macs, encrypted backup and import, clipboard expiry and recent activity. Import adds copies without replacing entries. Keep the master password for recovery. Use favorites, tags, categories, expiry filters and a local password generator in the record editor. Hapy and OpenAI model discovery and approved MCP tool/resource lists require unlocking and separate confirmation per use. Expired records cannot be used for these operations.
