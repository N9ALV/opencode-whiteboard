// Which web embeds the board shows besides Excalidraw's own list
// (YouTube, Vimeo, Figma, GitHub gists, X, Reddit, Giphy and a few others).
// true: show the page. undefined: leave it to Excalidraw's own list.
// The source of this function is copied into the board page by apply.mjs,
// so it must stand alone: no imports, no outside names.
export function iuEmbedAllowed(url) {
  try {
    const u = new URL(url);
    if (u.protocol !== "https:") return undefined;
    const host = u.hostname.toLowerCase();
    // IU's site, including Data Pro, Smartboard and the calculators.
    if (host === "iu.com.au" || host.endsWith(".iu.com.au")) return true;
    // IU's recordings and live sessions on Cloudflare Stream.
    if (host.endsWith(".cloudflarestream.com") || host === "iframe.videodelivery.net") return true;
    return undefined;
  } catch {
    return undefined;
  }
}

export const embedAllowSource = iuEmbedAllowed.toString();
