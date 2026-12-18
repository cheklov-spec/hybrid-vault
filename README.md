# Hybrid Vault for DeepSeek Harness

![Hybrid Vault for DeepSeek Harness](https://raw.githubusercontent.com/cheklov-spec/hybrid-vault/main/assets/hybrid-vault.png)

**Change how chat handles secrets, not how people work.**

[Русский](https://github.com/cheklov-spec/hybrid-vault/blob/main/README.ru.md) · [npm](https://www.npmjs.com/package/hybrid-vault) · [Releases](https://github.com/cheklov-spec/hybrid-vault/releases)

[![npm](https://img.shields.io/npm/v/hybrid-vault)](https://www.npmjs.com/package/hybrid-vault) [![license](https://img.shields.io/badge/license-Apache--2.0-blue)](https://github.com/cheklov-spec/hybrid-vault/blob/main/LICENSE)

You copy the MCP configuration for your company’s CRM — customers, deals, contract terms — paste it into chat and type *“Connect this.”* Six lines down, there’s a live API key to the entire customer base. It’s easy to miss, especially when you’re trying to get back to work.

**Vault Shield checks the paste before you send.** When it recognizes a key, it saves it in your encrypted vault and replaces it in the draft. Here’s the difference, using a fake key:

| What you copied | What goes into the conversation |
| --- | --- |
| `Authorization: Bearer demo_example_token_123456` | `Authorization: Bearer [vault:sec_…]` |

That way, the model and chat history get a reference. If the agent passes it to a tool, the reference alone can’t unlock the key.

**Review your draft before sending.** Shield can miss secrets and doesn’t check typing or files. For sensitive keys, use the Vault card directly. Paste checks and automatic saving are on by default in **Vault settings → Vault Shield**.

## Designed for enterprise-level workflows

**Set it up once.** Vault protects your secrets. You choose which service gets each key, and DeepSeek Harness handles the rest.

- **Connect once.** Choose **Connect MCP**, check the server address and select **Connect and allow**. The approved server receives the key. Access covers all its current and future tools across chats, including actions that change data.
- **Pick up in a new chat.** Ask *“Which deals are closing this week?”* No need to paste the configuration again.
- **Stay in control.** Update a key in Vault or choose **Disconnect** to revoke access. Disconnecting doesn’t delete the key or revoke it at the provider.

## Security by design

**Need the key yourself?** Ask for a private view. In 0.10, the agent can offer a masked card without receiving the value. Unlock Vault and choose whether to show the field for 15 seconds or copy it yourself. Screen and clipboard access remain your responsibility.

- **Local storage.** Your vault stays on the computer running DeepSeek Harness. No separate cloud account is required.
- **A separate key for each record.** AES-256-GCM encrypts each entry and detects tampering when Vault reads it.
- **Masking before you send.** Shield replaces recognized secrets in pasted text with references, so the original values stay out of that message and its history.
- **Hardware-backed unlock.** Experimental Touch ID uses Apple Secure Enclave on Apple Silicon Macs with macOS 13+ and native DSH Desktop. Your master password still works.
- **Open source.** [Inspect the code](https://github.com/cheklov-spec/hybrid-vault/tree/main/lib) to see how Vault handles your credentials.

Hybrid Vault hasn’t been independently audited yet; an external security audit is planned before 1.0. It doesn’t isolate secrets from every process on the host. [Review the security model before deploying it to your team.](https://github.com/cheklov-spec/hybrid-vault/blob/main/SECURITY.md)

## Get started

1. Install **hybrid-vault** (0.10 or later, publisher `dcheklov`):

   ```sh
   dsh plugin --profile web add hybrid-vault
   ```

   Or in the app: **Plugins → Add plugin**, enter `hybrid-vault`.
2. Select **Set up Hybrid Vault** in chat. Create a master password in the Vault dialog, never in a message. Keep it somewhere safe: Vault can’t recover it.
3. When the agent asks for a key, choose a saved entry or add one in the Vault card. The agent gets a reference instead of the key.

**Updating?** First choose **Vault → Vault settings → Download backup**. Keep the password you used when you made the backup.

**Your secrets belong to you, not your AI.**

[Security & privacy](https://github.com/cheklov-spec/hybrid-vault/blob/main/SECURITY.md) · [Report a bug](https://github.com/cheklov-spec/hybrid-vault/issues) · [Apache 2.0](https://github.com/cheklov-spec/hybrid-vault/blob/main/LICENSE)
