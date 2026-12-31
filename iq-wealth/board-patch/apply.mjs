// IU patch for mcp-excalidraw-server 2.2.0, the board inside opencode-whiteboard v0.2.3.
// 1. IQ Wealth can place web embeds (videos, live pages) with its own tools.
// 2. The agent's create and update tools keep a web address (link).
// 3. The board shows IU's own sites in embeds, as well as Excalidraw's usual list.
//
//   node iq-wealth/board-patch/apply.mjs [path to node_modules/mcp-excalidraw-server]
//
// Every change must find its anchor exactly once, or nothing is written. A newer
// upstream version therefore stops here instead of being patched in the wrong place.
import { readFileSync, writeFileSync } from "node:fs"
import { join, resolve } from "node:path"
import { fileURLToPath } from "node:url"
import { embedAllowSource } from "./embed-allow.mjs"

export const MARK = "IU patch"
export const VERSION = "2.2.0"
export const BUNDLE = "dist/frontend/assets/index-CrapLH9P.js"

const LINK_HELP =
  "Web address. On a shape or text, clicking it opens the page. On type 'embeddable', the video or page shows live inside the box. " +
  "Embeds work for YouTube, Vimeo, Figma, GitHub gists, X, Reddit, Giphy, StackBlitz, val.town, iu.com.au and IU videos on Cloudflare Stream; " +
  "other sites show only their address. A site can still refuse to be shown inside another page."

const TOOLS_APPENDIX = `
// ${MARK}: let IQ Wealth set a web address (box links and web embeds).
{
    const link = { type: ['string', 'null'], description: ${JSON.stringify(LINK_HELP)} };
    for (const tool of tools) {
        const props = tool.name === 'batch_create_elements'
            ? tool.inputSchema.properties.elements.items.properties
            : (tool.name === 'create_element' || tool.name === 'update_element') ? tool.inputSchema.properties : null;
        if (props) props.link = link;
        if (tool.name === 'create_element' || tool.name === 'batch_create_elements') {
            tool.description += " For a video or live web page, use type 'embeddable' with link (about 560x315 for a video).";
        }
    }
}
`

export function edits() {
  return [
    {
      file: "dist/types.js",
      anchor: "    FRAME: 'frame'\n};",
      replace: `    FRAME: 'frame',\n    // ${MARK}: web embeds (videos, live pages) that IQ Wealth can place\n    EMBEDDABLE: 'embeddable'\n};`,
    },
    {
      file: "dist/core/mcp-dispatch.js",
      anchor: "    startArrowhead: z.string().optional(),\n});\nconst ElementIdSchema",
      replace: `    startArrowhead: z.string().optional(),\n    // ${MARK}: keep the web address for links and embeds\n    link: z.string().nullable().optional(),\n});\nconst ElementIdSchema`,
    },
    { file: "dist/core/mcp-tools.js", append: TOOLS_APPENDIX },
    {
      file: BUNDLE,
      anchor: "m.jsx(mN,{theme:o,UIOptions:gxe,",
      replace: `m.jsx(mN,{theme:o,UIOptions:gxe,validateEmbeddable:/* ${MARK}: IU sites */${embedAllowSource},`,
    },
  ]
}

export function applyPatch(packageDir) {
  const pkg = JSON.parse(readFileSync(join(packageDir, "package.json"), "utf8"))
  if (pkg.name !== "mcp-excalidraw-server" || pkg.version !== VERSION) {
    throw new Error(`Expected mcp-excalidraw-server ${VERSION}, found ${pkg.name} ${pkg.version}`)
  }
  const planned = []
  for (const edit of edits()) {
    const path = join(packageDir, edit.file)
    const text = readFileSync(path, "utf8")
    if (text.includes(MARK)) throw new Error(`${edit.file} is already patched`)
    let next
    if (edit.append) {
      const map = text.lastIndexOf("\n//# sourceMappingURL=")
      next = map >= 0 ? text.slice(0, map) + "\n" + edit.append + text.slice(map) : text + "\n" + edit.append
    } else {
      const at = text.indexOf(edit.anchor)
      if (at < 0 || text.indexOf(edit.anchor, at + 1) >= 0) throw new Error(`${edit.file}: anchor not found exactly once`)
      next = text.slice(0, at) + edit.replace + text.slice(at + edit.anchor.length)
    }
    planned.push([path, next])
  }
  for (const [path, next] of planned) writeFileSync(path, next)
  return planned.map(([path]) => path)
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const dir = resolve(process.argv[2] ?? "node_modules/mcp-excalidraw-server")
  for (const path of applyPatch(dir)) console.log(`patched ${path}`)
}
