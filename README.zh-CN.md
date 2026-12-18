# Hybrid Vault：适用于 DeepSeek Harness 的凭据库

[English](https://github.com/cheklov-spec/hybrid-vault#readme) · [Русский](https://github.com/cheklov-spec/hybrid-vault/blob/main/README.ru.md) · **简体中文**

![适用于 DeepSeek Harness 的 Hybrid Vault](https://raw.githubusercontent.com/cheklov-spec/hybrid-vault/main/assets/hybrid-vault.png)

**让聊天工具改变处理密钥的方式，而不必让用户改变工作习惯。**

[![npm](https://img.shields.io/npm/v/hybrid-vault)](https://www.npmjs.com/package/hybrid-vault) [![许可证](https://img.shields.io/badge/license-Apache--2.0-blue)](https://github.com/cheklov-spec/hybrid-vault/blob/main/LICENSE) · [版本发布](https://github.com/cheklov-spec/hybrid-vault/releases)

你把公司 CRM 的整段配置粘贴到聊天框里，输入一句：“帮我连上这个系统。” 很容易忽略的是，MCP 配置中还有一把正在使用的 API 密钥。拿到这把密钥的人可能有权查看客户资料、销售商机和合同条款。

**Vault Shield 在粘贴时检查文本。** 识别到密钥后，它会将密钥保存到加密凭据库，并在消息发出前把草稿中的密钥替换为引用。下面使用的是虚构密钥：

| 复制的内容 | 发送到对话中的内容 |
| --- | --- |
| `Authorization: Bearer demo_crm_screenshot_token_4827` | `Authorization: Bearer [vault:sec_…]` |

![Vault Shield 卡片中的 CRM 密钥已隐藏，草稿中只保留引用](https://raw.githubusercontent.com/cheklov-spec/hybrid-vault/main/assets/screenshots/shield.png)

*演示：在模拟聊天输入框中使用虚构的 CRM 配置。*

这样，模型和聊天记录收到的就是引用。即使智能体把引用传给其他工具，工具也不能仅凭引用读取密钥。

**发送前请检查草稿。** Shield 可能漏检，也不会检查手动输入的内容或文件。对于特别敏感的凭据，请直接在 Vault 卡片中填写。粘贴检查和自动保存默认开启，可在 **凭据库设置 → Vault Shield** 中调整。

## 适用于企业系统和个人项目

**一次设置，后续复用。** Vault 负责保护凭据。你决定把密钥交给哪个服务，DeepSeek Harness 负责与该服务交互。

- **首次连接。** 点击 **连接 MCP**，核对服务器地址，再选择 **连接并授权**。获准的服务器会收到密钥。该授权在所有对话中生效，涵盖服务器现有和今后新增的所有工具，包括可以修改数据的操作。
- **在新对话中继续工作。** 直接问：“本周预计有哪些商机会签约？” 无需再次粘贴配置。
- **管理授权。** 你可以在 Vault 中更新密钥，或点击 **断开连接** 撤销连接授权。断开连接不会删除已保存的密钥，也不会让密钥在服务商处失效。

**CRM 业务数据需要单独保护。** Vault 隐藏的是凭据，不是客户资料。CRM 返回的姓名、交易金额和合同条款仍可能进入模型上下文和聊天记录。尽量使用只读密钥，并且只查询公司允许发送给模型的字段。

## Vault 如何保护凭据

**需要自己查看密钥？** 请智能体打开私密查看卡片（**私密查看**）。卡片默认隐藏密钥，智能体不会收到密钥原文。解锁后，你可以选择显示 15 秒或手动复制。请注意，其他应用可能看到屏幕内容或读取剪贴板。

- **本地存储。** 凭据库存放在运行 DeepSeek Harness 的计算机上，无需另行注册云服务账户。
- **每条记录独立加密。** Vault 使用不同的密钥，通过 AES-256-GCM 加密每条记录，并在读取时检查数据是否被篡改。
- **发送前替换。** Shield 将粘贴文本中识别出的密钥替换为引用，避免原文随这条消息发送并写入聊天记录。
- **硬件支持的解锁方式。** 在搭载 Apple 芯片、运行 macOS 13 或更高版本且使用原生 DSH Desktop 的 Mac 上，可试用基于 Apple 安全隔区（Secure Enclave）的 Touch ID 解锁。你仍然可以使用主密码。
- **开放源代码。** [查看 Vault 如何处理凭据](https://github.com/cheklov-spec/hybrid-vault/tree/main/lib)。

Hybrid Vault 尚未接受独立安全审计，无法将凭据与主机上的所有进程隔离。[在团队中部署前，请先了解安全模型。](https://github.com/cheklov-spec/hybrid-vault/blob/main/SECURITY.md)

## 快速开始

1. 安装 **hybrid-vault**（发布者：`dcheklov`）。本指南适用于 **0.11.0** 版本。使用 Web 配置时，请运行：

   ```sh
   dsh plugin --profile web add hybrid-vault
   ```

   也可以在应用中打开 **Plugins → Add plugin**，输入 `hybrid-vault`。
2. 在聊天界面点击 **设置 Hybrid Vault**。请在 Vault 对话框中设置主密码，不要将其作为聊天消息发送。妥善保管主密码，忘记后无法找回。
3. 当智能体需要密钥时，在 Vault 卡片中选择已有记录或添加新记录。智能体收到的是引用，而不是密钥本身。

**准备升级？** 请先选择 **凭据库 → 凭据库设置 → 下载备份** 下载备份。恢复时需要输入创建备份时使用的主密码。

**你的密钥属于你，而不是 AI。**

[安全与隐私](https://github.com/cheklov-spec/hybrid-vault/blob/main/SECURITY.md) · [报告问题](https://github.com/cheklov-spec/hybrid-vault/issues) · [Apache 2.0](https://github.com/cheklov-spec/hybrid-vault/blob/main/LICENSE)
