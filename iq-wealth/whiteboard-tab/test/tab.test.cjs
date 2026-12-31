// Checks for the IQ Wealth Whiteboard tab. Run: node --test iq-wealth/whiteboard-tab/test
const {test} = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const root = path.resolve(__dirname, "../iqwx-whiteboard");
const code = name => fs.readFileSync(path.join(root, name), "utf8");

test("two files, declared grants, loopback board only and no interpreter-unsafe syntax", () => {
    assert.deepEqual(fs.readdirSync(root).sort(), ["init.js", "plugin.toml"]);
    const toml = code("plugin.toml"), js = code("init.js");
    assert.match(toml, /^id = "iqwx-whiteboard"$/m);
    assert.match(toml, /^name = "Whiteboard"$/m);
    assert.match(toml, /^capabilities = \["embeds"\]$/m);
    assert.match(toml, /^services = \["Embeds","Layout","Servers","Sessions"\]$/m);
    assert.doesNotMatch(toml, /^tools = /m);
    // Psychoscript: no Symbol(), no #private fields, no `new` on plain functions.
    assert.doesNotMatch(js, /Symbol\(|\.#\w|\bclass\s|\bnew\s+(?!Error\()/);
    assert.doesNotMatch(js, /AddMcpTool|SendAsync|SendMessage|Composer|fetch\(|WebSocket|XMLHttpRequest/);
    assert.deepEqual(js.match(/https?:\/\/[^"'\s)]+/g), ["http://127.0.0.1:4317"]);
    assert.deepEqual(js.match(/EvalAsync\([^)]*\)/g), ["EvalAsync(id,lightFirst)"]);
    assert.match(js, /const lightFirst="localStorage\.getItem\('iqw-light-default'\)\|\|\(localStorage\.setItem\('excalidraw-canvas-theme','light'\),localStorage\.setItem\('iqw-light-default','1'\)\)";/);
    assert.match(js, /\.app>\.header\{display:none!important\}\.excalidraw \.HintViewer\{display:none!important\}/);
    assert.match(js, /\.App-menu_top:has\(\.App-menu_top__left:hover,\.App-toolbar:hover,\.layer-ui__wrapper__top-right:hover\)/);
    assert.match(js, /\.App-menu_top :is\(\.App-toolbar,\.layer-ui__wrapper__top-right,\.selected-shape-actions\)/);
    assert.match(js, /\.excalidraw\.theme--dark\{background:#000717!important\}/);
    new vm.Script(js);
});

function host() {
    const h = {session: {id: "A", directory: "C:/one", serverId: "local"}, server: "local", panels: [], cmds: [],
        opened: [], toasts: [], created: [], navigated: [], css: [], evals: [], closed: [], state: {}, fires: 0};
    const ui = {col: (p, kids) => ({col: p, kids}), text: t => ({text: t}), embed: p => ({embed: p})};
    const ctx = {
        CreateSignal: () => ({Version() {}, Fire() { h.fires++; }}),
        Disposing: {Connect(fn) { h.dispose = fn; }},
        AddPanel(p) { h.panels.push(p); },
        AddCommand(c) { h.cmds.push(c); },
        services: {
            Sessions: {Routed: () => h.session},
            Servers: {Current: () => h.server},
            Layout: {OpenPanel(id, opts) { h.opened.push([id, opts]); }},
            Toast: {Info(t, m) { h.toasts.push(m); }},
            Embeds: {
                Available: () => true,
                CreateAsync: async spec => { h.created.push(spec); h.state.e1 = {status: "ready", url: spec.url}; return "e1"; },
                State: id => h.state[id] || {status: "closed", url: ""},
                EvalAsync: async (id, js) => { h.evals.push(js); },
                Navigate(id, url) { h.navigated.push(url); h.state[id] = {status: "ready", url}; },
                InsertCss(id, css) { h.css.push(css); },
                Close(id) { h.closed.push(id); h.state[id] = {status: "closed", url: ""}; }
            }
        }
    };
    const task = {delay: (_, f) => queueMicrotask(f), wait: () => new Promise(r => setImmediate(r))};
    const loader = id => id === "@opencode/plugin" ? {defineWindow: fn => fn(ctx)} : id === "@opencode/ui" ? ui : null;
    vm.runInNewContext(code("init.js"), {module: {}, require: loader, task});
    return h;
}
const settle = async () => { for (let i = 0; i < 20; i++) await new Promise(r => setImmediate(r)); };

test("/whiteboard opens the tab in any local project, not for sub-agents or remote servers", () => {
    const h = host();
    assert.equal(h.panels.length, 1);
    assert.equal(h.panels[0].id, "whiteboard");
    assert.ok(!h.panels[0].transient);
    assert.deepEqual(h.cmds.map(c => [c.id, c.slash.name]), [["open", "whiteboard"]]);
    const run = () => h.cmds[0].run();
    run();
    h.session = {id: "B", directory: "D:/another project", serverId: "local"};
    run();
    assert.equal(JSON.stringify(h.opened), JSON.stringify([["whiteboard", {sessionId: "A", pane: "side"}], ["whiteboard", {sessionId: "B", pane: "side"}]]));
    h.session = {id: "C", directory: "D:/x", serverId: "local", parentID: "B"};
    run();
    h.session = {id: "D", directory: "D:/x", serverId: "remote"};
    run();
    h.session = {id: "E", directory: "D:/x", serverId: "local"}; h.server = "remote";
    run();
    assert.equal(h.opened.length, 2);
    assert.equal(h.toasts.length, 3);
});

test("the tab sets light first on the board's own address, then shows the styled board; closing releases it", async () => {
    const h = host(), panel = h.panels[0];
    assert.match(JSON.stringify(panel.render()), /Opening the Whiteboard/);
    await settle();
    assert.deepEqual(h.created.map(c => [c.url, c.title]), [["http://127.0.0.1:4317/health", "Whiteboard"]]);
    assert.match(h.created[0].css, /HintViewer/);
    assert.equal(h.evals.length, 1);
    assert.deepEqual(h.navigated, ["http://127.0.0.1:4317/"]);
    assert.equal(h.css.length, 1);
    const shown = panel.render();
    assert.equal(shown.kids[0].embed.embed, "e1");
    panel.render(); await settle();
    assert.equal(h.created.length, 1, "one board page per tab");
    panel.onClose();
    assert.deepEqual(h.closed, ["e1"]);
    panel.render(); await settle();
    assert.equal(h.created.length, 2);
    h.dispose();
    assert.deepEqual(h.closed, ["e1", "e1"]);
});

test("if the board page cannot load, the tab says so instead of opening a blank page", async () => {
    const h = host(), panel = h.panels[0];
    h.state.e1 = {status: "error", url: ""};
    const orig = h.panels[0];
    panel.render(); await settle();
    h.state.e1 = {status: "error", url: ""};
    assert.match(JSON.stringify(orig.render()), /isn't running yet/);
});
