"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";

type Entry = { href: string; title: string; kind: string; keywords: string };

export function SiteSearch() {
  const dialog = useRef<HTMLDialogElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const [open, setOpen] = useState(false);
  const [term, setTerm] = useState("");
  const [entries, setEntries] = useState<Entry[] | null>(null);
  const [failed, setFailed] = useState(false);

  function show() {
    if (!dialog.current?.open) dialog.current?.showModal();
    input.current?.focus();
    setOpen(true);
  }

  useEffect(() => {
    const shortcut = (event: KeyboardEvent) => {
      if (event.key !== "/" || event.defaultPrevented || event.isComposing || event.altKey || event.metaKey || event.ctrlKey || document.querySelector("dialog[open]")) return;
      const target = event.target;
      if (target instanceof HTMLElement && (target.isContentEditable || target.closest("input,select,textarea,[role='textbox']"))) return;
      event.preventDefault();
      show();
    };
    document.addEventListener("keydown", shortcut);
    return () => document.removeEventListener("keydown", shortcut);
  }, []);

  useEffect(() => {
    if (!open || entries) return;
    const abort = new AbortController();
    setFailed(false);
    fetch("/api/search-index", { signal: abort.signal })
      .then((res) => {
        if (!res.ok) throw new Error("Search unavailable");
        return res.json();
      })
      .then(setEntries)
      .catch(() => { if (!abort.signal.aborted) setFailed(true); });
    return () => abort.abort();
  }, [open, entries]);

  const results = useMemo(() => {
    const words = term.trim().toLowerCase().split(/\s+/).filter(Boolean);
    if (!words.length) return [];
    return (entries ?? []).filter(({ title, keywords }) => words.every((word) => `${title} ${keywords}`.toLowerCase().includes(word)));
  }, [entries, term]);

  return (
    <>
      <button type="button" className="btn search-trigger" onClick={show} aria-haspopup="dialog" aria-keyshortcuts="/">
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.5" /><path d="m15.5 15.5 5 5" /></svg>
        <span>Search</span><kbd aria-hidden="true">/</kbd>
      </button>
      <dialog ref={dialog} className="site-search" aria-labelledby="site-search-heading" onClose={() => setOpen(false)} onKeyDown={(event) => {
        if (event.key !== "Escape") return;
        event.preventDefault();
        dialog.current?.close();
      }}>
        <div className="dialog-heading">
          <h2 id="site-search-heading">Search TinyLab Finder</h2>
          <button type="button" className="btn" onClick={() => dialog.current?.close()} aria-label="Close search">×</button>
        </div>
        <label htmlFor="global-search">Model, guide or workload</label>
        <input ref={input} id="global-search" type="search" maxLength={80} placeholder="Try M920q, Plex or Proxmox" value={term} onChange={(e) => setTerm(e.target.value)} />
        <p role="status" className="small muted">
          {failed ? "Search is unavailable. Close and reopen to try again." : !entries ? "Loading search…" : term.trim() ? `${results.length} results` : "Search models, guides and best-for lists."}
        </p>
        {["Models", "Guides", "Best for"].map((kind) => {
          const matches = results.filter((entry) => entry.kind === kind).slice(0, 8);
          if (!matches.length) return null;
          return (
            <section key={kind}>
              <h3>{kind}</h3>
              <ul className="site-search__results">
                {matches.map(({ href, title }) => <li key={href}><Link href={href} onClick={() => { dialog.current?.close(); setTerm(""); }}>{title}</Link></li>)}
              </ul>
            </section>
          );
        })}
      </dialog>
    </>
  );
}
