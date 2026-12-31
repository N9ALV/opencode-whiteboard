# IQ Wealth copy of OpenCode Whiteboard

This fork is a pinned copy of [kotarCreative/opencode-whiteboard](https://github.com/kotarCreative/opencode-whiteboard) v0.2.3, kept by Investor Unity (IU) for IQ Wealth. Members download from here, so an upstream change can't alter what they install. The community code is unchanged; IU's only addition is this `iq-wealth` folder.

## Release v0.2.3-iq.1

| File | What it is |
|---|---|
| `opencode-whiteboard-0.2.3-iq.1-with-dependencies.zip` | Upstream v0.2.3 (commit `1361331`) with its production dependencies installed by `npm ci --omit=dev --ignore-scripts` from the upstream lockfile. Node.js 20 or later is still needed on the PC. |
| `iq-wealth-whiteboard-tab-0.4.0.zip` | The IQ Wealth **Whiteboard** tab: a two-file desktop plug-in (`whiteboard-tab/iqwx-whiteboard`) that shows the board beside the chat, in light mode by default, with IQ Wealth's navy dark mode and the drawing tools hidden until ☰ is hovered. |
| `SHA256SUMS.txt` | Checksums for both files. |

IQ Wealth's agent sets these up from the IU Vault guide **Whiteboard for IQ Wealth**. Both parts install once for the whole app, not per project. One board is shared by every project on the PC.

## Rebuild the board ZIP

```powershell
git clone --depth 1 --branch v0.2.3 https://github.com/kotarCreative/opencode-whiteboard.git opencode-whiteboard
cd opencode-whiteboard
npm ci --omit=dev --ignore-scripts
cd ..
tar -a -c -f opencode-whiteboard-0.2.3-iq.1-with-dependencies.zip --exclude "opencode-whiteboard/.git" opencode-whiteboard
```

## Check the tab

```powershell
node --test iq-wealth/whiteboard-tab/test/tab.test.cjs
```

## Licence

Upstream code is MIT (see `LICENSE` and `THIRD_PARTY_NOTICES.md`), as are Excalidraw and `mcp-excalidraw-server`. The board ZIP keeps every package's own licence file.
