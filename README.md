# Hybrid Vault for DeepSeek Harness

![Hybrid Vault for DeepSeek Harness](https://raw.githubusercontent.com/cheklov-spec/hybrid-vault/main/assets/hybrid-vault.png)

**Paste credentials. Connect MCP servers. Keep secrets out of AI conversations.**

[Русский](https://github.com/cheklov-spec/hybrid-vault/blob/main/README.ru.md) · [npm](https://www.npmjs.com/package/hybrid-vault) · [Releases](https://github.com/cheklov-spec/hybrid-vault/releases)

Connect a service once. In your next chat, just ask: *“What’s the status of my support ticket?”* Hybrid Vault keeps your API key encrypted on your DeepSeek Harness host. You don’t have to paste it again or explain how to connect.

## Get started

1. In **Plugins → Add plugin**, enter `hybrid-vault@beta`. Check that the publisher is `dcheklov` and you’re installing **0.9 or later** for Shield and MCP connections.
2. Select **Set up Hybrid Vault** in chat. Create a master password in the Vault dialog, never in a message. Keep it somewhere safe: Vault can’t recover it.
3. When the agent asks for a key, choose a saved entry or add one in the Vault card. The agent gets a reference instead of the key.

**Updating?** First choose **Vault → Vault settings → Download backup**. Keep the password you used when you made the backup.

## Vault Shield catches secrets as you paste

Paste a service configuration into chat. When Shield recognizes a key, it saves it to Vault and replaces it in your draft **before you send**. You can rename or delete the entry right there. Closing the card keeps the entry.

Try this with a fake key:

```text
API_KEY=demo_example_token_123456
```

You should see `API_KEY=[vault:sec_…]` in the draft. **Check before sending.** Shield can miss secrets and doesn’t check typing or files. Paste checks and automatic saving are on by default. Change either in **Vault settings → Vault Shield**.

## Use the same connection in every chat

Choose **Connect MCP** on the card or in the entry’s details. Check the server address, then select **Connect and allow**. Use **Test** to check the connection without making changes.

Only connect servers you trust. The server receives your key. Approval covers all its current and future tools across chats, including actions that change data. **Disconnect** revokes access without deleting your key.

Touch ID is optional and experimental on Apple Silicon Macs with macOS 13+ and native DSH Desktop. When available, it lets you unlock without leaving chat.

**Your secrets belong to you, not your AI.**

[Security & privacy](https://github.com/cheklov-spec/hybrid-vault/blob/main/SECURITY.md) · [Report a bug](https://github.com/cheklov-spec/hybrid-vault/issues) · [Apache 2.0](https://github.com/cheklov-spec/hybrid-vault/blob/main/LICENSE)
