// node --test iq-wealth/board-patch/test/patch.test.mjs
// With a board package to check against (an installed copy of mcp-excalidraw-server 2.2.0):
//   $env:MCP_EXCALIDRAW_SERVER_DIR = "...\node_modules\mcp-excalidraw-server"
import { test } from "node:test"
import assert from "node:assert/strict"
import { cpSync, existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { pathToFileURL } from "node:url"
import { iuEmbedAllowed, embedAllowSource } from "../embed-allow.mjs"
import { applyPatch, edits, MARK } from "../apply.mjs"

test("IU sites and IU videos are allowed; everything else is left to Excalidraw's own list", () => {
  const yes = [
    "https://iu.com.au/",
    "https://iu.com.au/iq/app/smartboard/?layout=2x2",
    "https://iu.com.au/iq/app/datapro/weight-and-rate/?example=funds&layout=expanded",
    "https://www.iu.com.au/iq/app/iqdata/calculators",
    "https://customer-abc123.cloudflarestream.com/0123456789abcdef/iframe",
    "https://iframe.videodelivery.net/0123456789abcdef",
  ]
  const leaveToDefault = [
    "http://iu.com.au/",
    "https://iu.com.au.example.com/",
    "https://notiu.com.au/",
    "https://cloudflarestream.com.example.net/x",
    "https://fakecloudflarestream.com/x",
    "https://www.youtube.com/watch?v=jNQXAC9IVRw",
    "javascript:alert(1)",
    "not a url",
    "",
  ]
  for (const url of yes) assert.equal(iuEmbedAllowed(url), true, url)
  for (const url of leaveToDefault) assert.equal(iuEmbedAllowed(url), undefined, url)
})

test("the copied function stands alone and behaves the same", () => {
  const copy = new Function(`return (${embedAllowSource})`)()
  assert.equal(copy("https://iu.com.au/iq/app/datapro/"), true)
  assert.equal(copy("https://example.com/"), undefined)
})

const pkgDir = process.env.MCP_EXCALIDRAW_SERVER_DIR
test("patches mcp-excalidraw-server 2.2.0 once, and refuses a second time", { skip: !pkgDir && "set MCP_EXCALIDRAW_SERVER_DIR" }, async () => {
  const work = mkdtempSync(join(tmpdir(), "wb-patch-"))
  try {
    cpSync(join(pkgDir, "package.json"), join(work, "package.json"))
    for (const { file } of edits()) cpSync(join(pkgDir, file), join(work, file))
    const changed = applyPatch(work)
    assert.equal(changed.length, 4)

    // The agent's tools now offer web embeds and keep a link.
    const { tools } = await import(pathToFileURL(join(work, "dist/core/mcp-tools.js")).href)
    const byName = Object.fromEntries(tools.map((t) => [t.name, t]))
    assert.ok(byName.create_element.inputSchema.properties.type.enum.includes("embeddable"))
    assert.ok(byName.create_element.inputSchema.properties.link)
    assert.ok(byName.update_element.inputSchema.properties.link)
    assert.ok(byName.batch_create_elements.inputSchema.properties.elements.items.properties.link)
    assert.match(byName.create_element.description, /embeddable/)

    const dispatch = readFileSync(join(work, "dist/core/mcp-dispatch.js"), "utf8")
    assert.match(dispatch, /link: z\.string\(\)\.nullable\(\)\.optional\(\),\n\}\);\nconst ElementIdSchema/)
    const bundle = readFileSync(join(work, "dist/frontend/assets/index-CrapLH9P.js"), "utf8")
    assert.ok(bundle.includes("validateEmbeddable:/* IU patch: IU sites */function iuEmbedAllowed("))

    assert.throws(() => applyPatch(work), /already patched/)
  } finally {
    rmSync(work, { recursive: true, force: true })
  }
})

test("refuses any other version, writing nothing", { skip: !pkgDir && "set MCP_EXCALIDRAW_SERVER_DIR" }, () => {
  const work = mkdtempSync(join(tmpdir(), "wb-patch-"))
  try {
    const pkg = JSON.parse(readFileSync(join(pkgDir, "package.json"), "utf8"))
    writeFileSync(join(work, "package.json"), JSON.stringify({ ...pkg, version: "2.3.0" }))
    for (const { file } of edits()) cpSync(join(pkgDir, file), join(work, file))
    assert.throws(() => applyPatch(work), /Expected mcp-excalidraw-server 2\.2\.0/)
    for (const { file } of edits()) assert.ok(!readFileSync(join(work, file), "utf8").includes(MARK), file)
  } finally {
    rmSync(work, { recursive: true, force: true })
  }
})

test("a missing anchor stops the whole patch", { skip: !pkgDir && "set MCP_EXCALIDRAW_SERVER_DIR" }, () => {
  const work = mkdtempSync(join(tmpdir(), "wb-patch-"))
  try {
    cpSync(join(pkgDir, "package.json"), join(work, "package.json"))
    for (const { file } of edits()) cpSync(join(pkgDir, file), join(work, file))
    const bundle = join(work, "dist/frontend/assets/index-CrapLH9P.js")
    writeFileSync(bundle, readFileSync(bundle, "utf8").replace("m.jsx(mN,{theme:o,UIOptions:gxe,", "m.jsx(mN,{theme:o,"))
    assert.throws(() => applyPatch(work), /anchor not found exactly once/)
    assert.ok(!existsSync(join(work, "x")))
    for (const { file } of edits()) assert.ok(!readFileSync(join(work, file), "utf8").includes(MARK), file)
  } finally {
    rmSync(work, { recursive: true, force: true })
  }
})
