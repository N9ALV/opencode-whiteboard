// IQ Wealth Whiteboard tab. Shows the community OpenCode Whiteboard board
// (Excalidraw, served on this PC at 127.0.0.1:4317) as a Viewer tab beside the chat.
// The board itself and its agent tools come from the opencode-whiteboard service plug-in.
const plugin = require("@opencode/plugin");
const ui = require("@opencode/ui");

module.exports = plugin.defineWindow(ctx => {
    const {Sessions, Servers, Layout, Embeds, Toast} = ctx.services;
    const title = "Whiteboard";
    const wrong = "Open a local chat, then open the Whiteboard there.";
    const boardUrl = "http://127.0.0.1:4317";
    let disposed = false;
    // Any local chat in any project. One board is shared by every project on this PC.
    function route() {
        const s = Sessions.Routed();
        if (disposed || !s?.id || s.parentID || s.parentId || s.serverId !== "local" || Servers.Current() !== "local") return null;
        return {id:s.id};
    }
    // The board fills the tab: the page's header bar and Excalidraw's hint line are hidden.
    // A clear, open board: the toolbar, the Library button and the settings panel show
    // only while the ☰ menu (or they themselves) are hovered, and fade out a moment after.
    const barsCss=".excalidraw .App-menu_top :is(.App-toolbar,.layer-ui__wrapper__top-right,.selected-shape-actions)"
        +"{opacity:0!important;visibility:hidden!important;transition:opacity .2s ease .8s,visibility 0s linear 1s!important}"
        +".excalidraw .App-menu_top:has(.App-menu_top__left:hover,.App-toolbar:hover,.layer-ui__wrapper__top-right:hover)"
        +" :is(.App-toolbar,.layer-ui__wrapper__top-right,.selected-shape-actions)"
        +"{opacity:1!important;visibility:visible!important;transition:opacity .15s ease 0s,visibility 0s linear 0s!important}";
    // Dark mode in IQ Wealth's navy colours; light mode is unchanged.
    const boardCss=".app>.header{display:none!important}.excalidraw .HintViewer{display:none!important}"+barsCss
        +".app[data-theme=dark],.excalidraw.theme--dark{background:#000717!important}"
        +".excalidraw.theme--dark canvas{filter:invert(100%) hue-rotate(180deg) saturate(1.35);mix-blend-mode:lighten}"
        +".excalidraw.theme--dark{--island-bg-color:#0a1122;--default-bg-color:#000717;--input-bg-color:#000510;"
        +"--input-border-color:#314080;--input-hover-bg-color:#101a33;--popup-bg-color:#0a1122;--popup-secondary-bg-color:#101a33;"
        +"--button-gray-1:#1b2647;--button-gray-2:#141d38;--button-gray-3:#101a33;--color-surface-lowest:#000717;"
        +"--color-surface-mid:#080b13;--color-surface-low:#0f1730;--color-surface-high:#1b2647;--color-primary:#b4befe;"
        +"--color-primary-darker:#c4ccff;--color-primary-darkest:#d2d8ff;--color-primary-hover:#c4ccff;"
        +"--color-primary-light:#314080;--color-primary-light-darker:#2a3870;--color-selection:#708bdb;--default-border-color:#314080}";
    // Light by default. After the first opening the board keeps the person's own choice.
    const lightFirst="localStorage.getItem('iqw-light-default')||(localStorage.setItem('excalidraw-canvas-theme','light'),localStorage.setItem('iqw-light-default','1'))";
    async function loaded(id,url) {
        for (let i=0;i<80;i++) {
            const st=Embeds.State(id);
            if (st.status!=="loading" && st.status!=="ready") return false;
            if (st.status==="ready" && st.url.split(/[?#]/)[0]===url) return true;
            await task.wait(0.1);
        }
        return false;
    }
    const changed=ctx.CreateSignal();
    let page=null,busy=false,note="";
    async function open() {
        if (page || busy || disposed) return;
        busy=true;note="";
        try {
            if (!Embeds.Available()) throw new Error("unavailable");
            // Set light on the board's own address before the board itself loads.
            const id=await Embeds.CreateAsync({url:boardUrl+"/health",title:title,css:boardCss});
            if (disposed) { Embeds.Close(id); return; }
            if (await loaded(id,boardUrl+"/health")) {
                try { await Embeds.EvalAsync(id,lightFirst); } catch (_) {}
                Embeds.Navigate(id,boardUrl+"/");
            }
            if (disposed) { Embeds.Close(id); return; }
            page=id;
            if (await loaded(id,boardUrl+"/") && !disposed) Embeds.InsertCss(id,boardCss);
        } catch (_) { note="The Whiteboard could not open. Close this tab and try again."; }
        finally { busy=false; if (!disposed) changed.Fire(); }
    }
    ctx.AddPanel({id:"whiteboard",title:title,description:"Diagrams IQ Wealth draws and changes with you, on a board on this PC.",
        render(view,props) {
            changed.Version();
            if (page) {
                const status=Embeds.State(page).status;
                if (status==="closed") page=null;
                else if (status==="error") return ui.col({pad:16},[ui.text("The Whiteboard isn't running yet. Ask IQ Wealth to draw on it, then reopen this tab.")]);
                else return ui.col({w:"full",h:"full"},[ui.embed({key:"wb-"+page,embed:page,label:title,w:"full",grow:1,minH:0})]);
            }
            if (!note) task.delay(0,open);
            return ui.col({pad:16},[ui.text(note||"Opening the Whiteboard…")]);
        },
        onClose() { if (page) { Embeds.Close(page);page=null; } note=""; }});
    ctx.AddCommand({id:"open",title:"Open Whiteboard",group:title,keywords:"whiteboard excalidraw diagram draw board",
        slash:{name:"whiteboard"},run() {
            const s=route();
            if (!s) { Toast.Info(title,wrong); return; }
            Layout.OpenPanel("whiteboard",{sessionId:s.id,pane:"side"});
        }});
    ctx.Disposing.Connect(()=>{ disposed=true; if (page) { Embeds.Close(page);page=null; } });
});
