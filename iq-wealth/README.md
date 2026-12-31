# IQ Wealth copy of OpenCode Whiteboard

This fork is a pinned copy of [kotarCreative/opencode-whiteboard](https://github.com/kotarCreative/opencode-whiteboard) v0.2.3, kept by Investor Unity (IU) for IQ Wealth. Members download from here, so an upstream change can't alter what they install. The community code is unchanged; IU's only addition is this `iq-wealth` folder.

## Release v0.2.3-iq.1

| File | What it is |
|---|---|
| `opencode-whiteboard-0.2.3-iq.1-with-dependencies.zip` | Upstream v0.2.3 (commit `1361331`) with its production dependencies installed by `npm ci --omit=dev --ignore-scripts` from the upstream lockfile. Node.js 20 or later is still needed on the PC. |
| `iq-wealth-whiteboard-tab-0.4.0.zip` | The IQ Wealth **Whiteboard** tab: a two-file desktop plug-in (`whiteboard-tab/iqwx-whiteboard`) that shows the board beside the chat, in light mode by default, with IQ Wealth's navy dark mode and the drawing tools hidden until ☰ is hovered. |
| `SHA256SUMS.txt` | Checksums for both files. |

IQ Wealth's agent sets these up from the IU Vault guide **Whiteboard for IQ Wealth**. Both parts install once for the whole app, not per project. One board is shared by every project on the PC.

## Test release v0.2.3-iq.2: web embeds

A pre-release for testing. The Vault guide still installs v0.2.3-iq.1.

The board ZIP is v0.2.3-iq.1 with one small IU patch (`board-patch/apply.mjs`) to the board package `mcp-excalidraw-server` 2.2.0:

- IQ Wealth can place a web embed, a video or live page shown inside a box, with its own tools (`type: "embeddable"` and `link`).
- The agent's create and update tools keep a web address, so a box can link to a website without a workaround.
- Besides Excalidraw's usual list (YouTube, Vimeo, Figma, GitHub gists, X, Reddit, Giphy and a few others), embeds may show `https://iu.com.au` (including Data Pro, Smartboard and the calculators) and IU's videos on Cloudflare Stream (`*.cloudflarestream.com`, `iframe.videodelivery.net`). Other sites still show only their address.

A site decides for itself whether it can be shown inside another page. At the time of writing, iu.com.au doesn't allow this, and its member pages need the member's sign-in inside the embed, so Data Pro and Smartboard show "Authentication required" until the site allows it.

The tab is unchanged (0.4.0).

## Rebuild the board ZIP

```powershell
git clone --depth 1 --branch v0.2.3 https://github.com/kotarCreative/opencode-whiteboard.git opencode-whiteboard
cd opencode-whiteboard
npm ci --omit=dev --ignore-scripts
cd ..
# v0.2.3-iq.2 and later: apply IU's patch (it stops, changing nothing, if a file isn't as expected)
node <this fork>/iq-wealth/board-patch/apply.mjs opencode-whiteboard/node_modules/mcp-excalidraw-server
tar -a -c -f opencode-whiteboard-0.2.3-iq.2-with-dependencies.zip --exclude "opencode-whiteboard/.git" opencode-whiteboard
```

## Check the tab and the patch

```powershell
node --test iq-wealth/whiteboard-tab/test/tab.test.cjs
$env:MCP_EXCALIDRAW_SERVER_DIR = "<a clean copy of node_modules\mcp-excalidraw-server 2.2.0>"
node --test iq-wealth/board-patch/test/patch.test.mjs
```

## Licence

Upstream code is MIT (see `LICENSE` and `THIRD_PARTY_NOTICES.md`), as are Excalidraw and `mcp-excalidraw-server`. The board ZIP keeps every package's own licence file. From v0.2.3-iq.2 the board ZIP contains IU's small patch to `mcp-excalidraw-server`; each changed line is marked `IU patch`.
