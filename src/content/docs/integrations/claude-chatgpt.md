---
title: Use Acorny in Claude and ChatGPT
description: Connect Acorny to Claude or ChatGPT as a custom connector so the AI can search your highlights and add recall cards.
---

Connect Acorny to Claude or ChatGPT and you can ask about your reading in a chat: "what did I highlight about habits this month?", "list the books I read this year", "turn these three highlights into recall cards". The AI reads your library through Acorny and, when you approve it, adds cards to your review queue.

Acorny connects as a **remote MCP server** (MCP is the standard these apps use to plug in outside tools). You need one address:

```text
https://api.acorny.io/mcp
```

You can also copy it from Acorny: **Settings** → **Connected apps**.

## What the AI can do

| Tool | What it does |
|---|---|
| `search_highlights` | Search your highlights by keyword, optionally since a date or within one source. |
| `list_highlights` | List your highlights newest first, optionally since a date or within one source. |
| `get_highlight` | Show one highlight in full with the recall cards it already has. |
| `list_sources` | List the books, articles and other sources your highlights come from. |
| `get_review_status` | How many cards are due now, how many you have reviewed, and your current streak. |
| `create_recall_cards` | Create question-and-answer cards. It can do a dry run first that checks the cards without saving them. |
| `delete_recall_cards` | Delete cards by id, or all cards from one batch. |

The AI cannot edit your highlights, delete highlights you saved yourself, change your settings, or see your password. It can delete only cards created through the AI, the CLI or the API, not cards you made in Acorny. When it deletes cards it created together with a new highlight, that highlight is deleted too, unless you have changed it since. Reviews still happen in Acorny.

## Connect Claude

You need a Claude account. Claude lists custom connectors on the Free, Pro, Max, Ultra, Team and Enterprise plans; on Free you can add only one custom connector.

### Pro and Max

1. In Claude, go to **Customize** → **Connectors**.
2. Click **+ Add**, then **Add custom connector**.
3. Paste `https://api.acorny.io/mcp` as the server URL and click **Continue**.
4. Check the name Claude filled in. Change it to `Acorny` if you like.
5. Under **Sign-in method**, keep **OAuth**, which Claude detects from Acorny. Either **Claude's OAuth client (CIMD)** or **Automatic registration (DCR)** works; do not choose **Your own OAuth client**, because Acorny does not hand out client IDs.
6. Click **Add**.
7. An Acorny page opens in your browser. If you are not signed in to Acorny, sign in first; you come back to the same page. If Claude shows a **Connect** button instead of opening the page, click it.
8. On the Acorny page, check the app name, the site you will be sent back to (`claude.ai`), and the list of what it may do. Click **Allow**.

You return to Claude and the connector shows as connected.

### Team and Enterprise

Only an owner (or, on Enterprise, a role with access to manage libraries) can add a custom connector for the organization: **Organization settings** → **Connectors** → **Add** → hover over **Custom** → **Web**, then steps 3–6 above.

Each member then connects with their own Acorny account: **Customize** → **Connectors**, find Acorny (it usually has a **Custom** label), click **Connect**, and click **Allow** on the Acorny page.

### Use it in a chat

Click the **+** button at the lower left of the chat box, choose **Connectors**, and turn on Acorny for this conversation. Then ask in plain words, for example "Search my Acorny highlights about memory".

When Claude asks to run a tool, only choose **Allow always** for tools you are comfortable letting it run without asking, such as the search tools.

### Use a personal access token instead (optional)

Claude can also sign in with a fixed key. Use this only if OAuth does not work for you: anyone in a Team or Enterprise organization who uses the connector reaches your Acorny account with that same key.

1. In Acorny, go to **Settings** → **Personal access tokens** and create a token. It starts with `acorny_pat_` and is shown once.
2. In the Claude steps above, at step 5 choose **API key** instead of OAuth, paste the token, and under **Send as** choose **Authorization: Bearer**.

To stop it later, revoke the token in Acorny under **Settings** → **Personal access tokens**.

## Connect ChatGPT

ChatGPT adds custom MCP servers on the web, from the **Plugins** page. OpenAI's pages do not say which ChatGPT plans include this (checked 2026-12-11), so if you don't see the option, your plan or your workspace settings may not allow it.

1. Go to [chatgpt.com/plugins](https://chatgpt.com/plugins).
2. Select the plus button, then **Add custom MCP server**.
3. Enter the name `Acorny` and, if you like, a description.
4. Under **Connection**, enter `https://api.acorny.io/mcp` as the **Server URL**.
5. For authentication, choose **OAuth**. You do not need a client ID or secret: Acorny accepts ChatGPT's automatic client registration.
6. Read the risk warning and select **I understand and want to continue**.
7. Select **Create as a plugin**.
8. Install the plugin. ChatGPT opens an Acorny page: sign in if asked, check the app name and that you will be sent back to `chatgpt.com`, then click **Allow**.

### Use it in a chat

Start a new conversation, type `@` in the prompt box and select Acorny. ChatGPT asks you to confirm before it runs a tool that writes, such as creating or deleting cards. Acorny marks its search, list and status tools as read-only, so ChatGPT does not treat them as writes.

## Disconnect

In Acorny, go to **Settings** → **Connected apps**, click **Disconnect** next to the app, then **Confirm disconnect**. The app loses access right away; its next request fails until you connect again.

You can also remove the connector on the app's side:

- **Claude:** **Customize** → **Connectors**, select Acorny, open its three-dot menu and choose **Remove**. Acorny is not always told when you remove it in Claude, so it may stay under **Connected apps**; disconnect it there as well to be sure its access is gone.
- **ChatGPT:** OpenAI's pages do not describe removing a custom MCP server (checked 2026-12-11). Disconnecting in Acorny cuts off its access either way.

## Troubleshooting

- **"This connection request has expired"**: the Acorny page was open too long, or the link was used already. Go back to Claude or ChatGPT and connect again.
- **The app says it is not authorized, or asks you to sign in again**: the connection was disconnected in Acorny, or it was unused for a long time. Connect again.
- **Claude cannot reach the server**: check that you pasted the address exactly, including `/mcp`.
- **I connected the wrong Acorny account**: on the Acorny page, click **Not you? Switch account** before you click **Allow**. If you already allowed it, disconnect in Acorny and connect again.

## Sources

Claude and ChatGPT steps were checked against the official pages on 2026-12-11. Their menus change from time to time; if a label here no longer matches, follow the current page:

- Claude: [Getting started with custom connectors using remote MCP](https://support.claude.com/en/articles/11175166-getting-started-with-custom-connectors-using-remote-mcp)
- ChatGPT: [Add custom MCP server](https://developers.openai.com/api/docs/guides/developer-mode) and [Connect and test your plugin](https://developers.openai.com/apps-sdk/deploy/connect-chatgpt)
