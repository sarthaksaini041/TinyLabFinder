"use client";
import { useState } from "react";

/** Plain share links (no third-party scripts or trackers) plus copy-to-clipboard. */
export function ShareLinks({ url, title }: { url: string; title: string }) {
  const [copied, setCopied] = useState(false);
  const [manual, setManual] = useState(false);
  const u = encodeURIComponent(url);
  const t = encodeURIComponent(title);
  const links: [string, string][] = [
    ["Reddit", `https://www.reddit.com/submit?url=${u}&title=${t}`],
    ["X", `https://twitter.com/intent/tweet?url=${u}&text=${t}`],
    ["Facebook", `https://www.facebook.com/sharer/sharer.php?u=${u}`],
  ];
  return (
    <div className="btn-row share" aria-label="Share this comparison">
      <button type="button" className="btn" onClick={async () => {
        setManual(false);
        try {
          if (navigator.share) await navigator.share({ url, title });
          else { await navigator.clipboard.writeText(url); setCopied(true); setTimeout(() => setCopied(false), 2000); }
        } catch (error) {
          if (!(error instanceof DOMException && error.name === "AbortError")) setManual(true);
        }
      }}>{copied ? "Link copied" : "Share / copy link"}</button>
      {manual && <label>Copy this comparison link manually <input autoFocus type="url" readOnly value={url} onFocus={event => event.currentTarget.select()} /></label>}
      {links.map(([n, href]) => <a key={n} className="btn" href={href} target="_blank" rel="noopener nofollow">{n}</a>)}
    </div>
  );
}
