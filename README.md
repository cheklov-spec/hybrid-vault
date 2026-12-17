# Hybrid Vault for DeepSeek Harness

![Hybrid Vault for DeepSeek Harness](https://raw.githubusercontent.com/cheklov-spec/hybrid-vault/main/assets/hybrid-vault.png)

**Change how chat handles secrets, not how people work.**

[Русский](https://github.com/cheklov-spec/hybrid-vault/blob/main/README.ru.md) · [npm](https://www.npmjs.com/package/hybrid-vault) · [Releases](https://github.com/cheklov-spec/hybrid-vault/releases)

You copy the entire MCP configuration for your company’s help desk, paste it into chat and type *“Connect this.”* Six lines down, there’s a live API key. It’s easy to miss, especially when you’re trying to get back to work.

**Vault Shield checks the paste before you send.** When it recognizes a key, it saves it in your encrypted vault and replaces it in the draft. Here’s the difference, using a fake key:

| What you copied | What goes into the conversation |
| --- | --- |
| `Authorization: Bearer demo_example_token_123456` | `Authorization: Bearer [vault:sec_…]` |

That way, the model and chat history get a reference. If the agent passes it to a tool, the reference alone can’t unlock the key.

**Review your draft before sending.** Shield can miss secrets and doesn’t check typing or files. For sensitive keys, use the Vault card directly. Paste checks and automatic saving are on by default in **Vault settings → Vault Shield**.

## Designed for enterprise-level workflows

You decide which server can use each key. The key stays encrypted on your DeepSeek Harness host until it’s needed.

- **Connect once.** Choose **Connect MCP**, check the server address and select **Connect and allow**. The approved server receives the key. Access covers all its current and future tools across chats, including actions that change data.
- **Pick up in a new chat.** Ask *“What’s the status of my support ticket?”* No need to paste the configuration again.
- **Stay in control.** Update a key in Vault or choose **Disconnect** to revoke access. Disconnecting doesn’t delete the key or revoke it at the provider.

Hybrid Vault is a beta plugin, not a certified enterprise security product. It doesn’t isolate secrets from every process on the host. [Review the security model before deploying it to your team.](https://github.com/cheklov-spec/hybrid-vault/blob/main/SECURITY.md)

## Get started

1. In **Plugins → Add plugin**, enter `hybrid-vault@beta`. Shield and MCP connections require **0.9 or later**. If npm offers an older version, download the `.tgz` from [GitHub Releases](https://github.com/cheklov-spec/hybrid-vault/releases/tag/v0.9.0-beta.1) and enter its full path instead.
2. Select **Set up Hybrid Vault** in chat. Create a master password in the Vault dialog, never in a message. Keep it somewhere safe: Vault can’t recover it.
3. When the agent asks for a key, choose a saved entry or add one in the Vault card. The agent gets a reference instead of the key.

**Updating?** First choose **Vault → Vault settings → Download backup**. Keep the password you used when you made the backup.

Touch ID is optional and experimental on Apple Silicon Macs with macOS 13+ and native DSH Desktop. When available, it lets you unlock without leaving chat.

**Your secrets belong to you, not your AI.**

[Security & privacy](https://github.com/cheklov-spec/hybrid-vault/blob/main/SECURITY.md) · [Report a bug](https://github.com/cheklov-spec/hybrid-vault/issues) · [Apache 2.0](https://github.com/cheklov-spec/hybrid-vault/blob/main/LICENSE)
