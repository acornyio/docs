---
title: 在 Claude 和 ChatGPT 中使用 Acorny
description: 把 Acorny 作为自定义 connector 接入 Claude 或 ChatGPT，让 AI 搜索你的高亮、帮你建复习卡片。
---

把 Acorny 接入 Claude 或 ChatGPT 后，可以直接在对话里问你的阅读内容：「这个月我划了哪些关于习惯的句子？」「列出我今年读过的书」「把这三条高亮做成复习卡片」。AI 通过 Acorny 读取你的资料库，经你同意后把卡片加入复习队列。

Acorny 以**远程 MCP 服务器**的方式接入（MCP 是这些应用接入外部工具的通用标准）。你只需要一个地址：

```text
https://api.acorny.io/mcp
```

也可以在 Acorny 里复制：**设置** → **已连接的应用**。

## AI 能做什么

| 工具 | 作用 |
|---|---|
| `search_highlights` | 按关键词搜索高亮，可限定起始日期或某个来源。 |
| `list_highlights` | 按时间倒序列出高亮，可限定起始日期或某个来源。 |
| `get_highlight` | 查看一条高亮全文，以及它已有的复习卡片。 |
| `list_sources` | 列出高亮来自哪些书、文章和其他来源。 |
| `get_review_status` | 现在有多少张卡到期、复习过多少张、当前连续天数。 |
| `create_recall_cards` | 创建问答卡片。可以先试运行（dry run），只做检查、不保存。 |
| `delete_recall_cards` | 按卡片 id 删除，或删除某一批创建的全部卡片。 |

AI 不能修改你的高亮，不能删除你自己保存的高亮，不能改你的设置，也看不到你的密码。它只能删除通过 AI、CLI 或 API 建的卡片，删不了你在 Acorny 里自己建的卡。如果它删除的卡片是当初和一条新高亮一起建的，那条高亮也会一起删除（你之后改过的除外）。复习仍在 Acorny 里进行。

## 接入 Claude

需要一个 Claude 账号。Claude 的 Free、Pro、Max、Ultra、Team、Enterprise 方案都能添加自定义 connector；Free 只能添加 1 个。

下面的菜单名以 Claude 英文界面为准。

### Pro 和 Max

1. 在 Claude 里打开 **Customize** → **Connectors**。
2. 点 **+ Add**，再点 **Add custom connector**。
3. 服务器地址粘贴 `https://api.acorny.io/mcp`，点 **Continue**。
4. 检查 Claude 自动填的名称，可以改成 `Acorny`。
5. **Sign-in method** 保持 **OAuth**（Claude 会从 Acorny 自动识别）。**Claude's OAuth client (CIMD)** 和 **Automatic registration (DCR)** 都可以；不要选 **Your own OAuth client**，Acorny 不发放 client ID。
6. 点 **Add**。
7. 浏览器会打开一个 Acorny 页面。没登录 Acorny 的话先登录，登录后会回到同一个页面。如果 Claude 没有直接打开页面、而是显示 **Connect** 按钮，点它。
8. 在 Acorny 页面上核对应用名称、授权后返回的网站（`claude.ai`）和它能做的事，点 **允许**。

回到 Claude 后，这个 connector 显示为已连接。

### Team 和 Enterprise

只有所有者（Enterprise 还包括有「管理库访问」权限的自定义角色）能为组织添加自定义 connector：**Organization settings** → **Connectors** → **Add** → 鼠标移到 **Custom** → **Web**，然后按上面第 3–6 步。

之后每个成员用自己的 Acorny 账号连接：**Customize** → **Connectors**，找到 Acorny（一般带 **Custom** 标签），点 **Connect**，在 Acorny 页面点 **允许**。

### 在对话里使用

点输入框左下角的 **+**，选 **Connectors**，为当前对话打开 Acorny。然后直接用自然语言提问，比如「在 Acorny 里搜一下关于记忆的高亮」。

Claude 请求运行工具时，只对你愿意让它不经询问就运行的工具（比如搜索类）选 **Allow always**。

### 改用个人访问令牌（可选）

Claude 也可以用固定密钥登录。只在 OAuth 用不了时才这样做：在 Team 或 Enterprise 组织里，所有使用这个 connector 的人都会用同一个密钥访问你的 Acorny 账号。

1. 在 Acorny 打开 **设置** → **个人访问令牌**，创建一个令牌。它以 `acorny_pat_` 开头，只显示一次。
2. 按上面的 Claude 步骤操作，到第 5 步时选 **API key** 而不是 OAuth，粘贴令牌，**Send as** 选 **Authorization: Bearer**。

以后要停用，在 Acorny 的 **设置** → **个人访问令牌** 里撤销这个令牌。

## 接入 ChatGPT

ChatGPT 在网页版的 **Plugins** 页面添加自定义 MCP 服务器。OpenAI 的文档没有写哪些 ChatGPT 方案能用（2026-12-11 查阅）；如果你看不到这个选项，可能是方案或工作区设置不允许。

下面的菜单名以 ChatGPT 英文界面为准。

1. 打开 [chatgpt.com/plugins](https://chatgpt.com/plugins)。
2. 点加号按钮，再点 **Add custom MCP server**。
3. 名称填 `Acorny`，描述可填可不填。
4. 在 **Connection** 下，**Server URL** 填 `https://api.acorny.io/mcp`。
5. 认证方式选 **OAuth**。不需要 client ID 或 secret：Acorny 支持 ChatGPT 自动注册客户端。
6. 阅读风险提示，点 **I understand and want to continue**。
7. 点 **Create as a plugin**。
8. 安装这个 plugin。ChatGPT 会打开 Acorny 页面：需要的话先登录，核对应用名称、确认授权后返回的是 `chatgpt.com`，点 **允许**。

### 在对话里使用

新开一个对话，在输入框里输入 `@`，选择 Acorny。ChatGPT 在运行会写入数据的工具（比如创建或删除卡片）前会请你确认。Acorny 把搜索、列表、状态类工具标记为只读，ChatGPT 不会把它们当作写操作。

## 断开连接

在 Acorny 打开 **设置** → **已连接的应用**，点该应用旁边的 **断开**，再点 **确认断开**。该应用立即失去访问权限，下一次请求会失败，直到你重新连接。

也可以在应用一侧移除：

- **Claude：** **Customize** → **Connectors**，选中 Acorny，打开右侧三点菜单选 **Remove**。Claude 移除时不一定会通知 Acorny，所以它可能还留在 **已连接的应用** 里；想确保访问权限已收回，在 Acorny 里也断开一次。
- **ChatGPT：** OpenAI 的文档没有写如何移除自定义 MCP 服务器（2026-12-11 查阅）。无论如何，在 Acorny 里断开都会切断它的访问。

## 常见问题

- **页面提示「授权请求已失效」**：Acorny 页面打开太久，或这个链接已经用过。回到 Claude 或 ChatGPT 重新连接。
- **应用提示未授权，或要求重新登录**：这个连接在 Acorny 里被断开了，或很久没用。重新连接即可。
- **Claude 连不上服务器**：检查地址是否完整粘贴，包括结尾的 `/mcp`。
- **连错了 Acorny 账号**：在 Acorny 页面点 **允许** 之前，点 **不是你？切换账号**。如果已经允许，先在 Acorny 里断开，再重新连接。

## 来源

Claude 和 ChatGPT 的操作步骤于 2026-12-11 对照官方页面核对。它们的菜单会不时调整；如果这里的名称对不上，以官方页面为准：

- Claude：[Getting started with custom connectors using remote MCP](https://support.claude.com/en/articles/11175166-getting-started-with-custom-connectors-using-remote-mcp)
- ChatGPT：[Add custom MCP server](https://developers.openai.com/api/docs/guides/developer-mode)、[Connect and test your plugin](https://developers.openai.com/apps-sdk/deploy/connect-chatgpt)
