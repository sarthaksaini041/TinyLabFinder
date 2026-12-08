"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { SiteSearch } from "./SiteSearch";
import { useCompare } from "./useCompare";

const MAIN: [string, string][] = [
  ["/", "Finder"],
  ["/compare", "Compare"],
  ["/best", "Best for"],
  ["/guides", "Guides"],
];
const MORE: [string, string][] = [
  ["/alerts", "Price alerts"],
  ["/digest", "Weekly digest"],
  ["/account", "Account"],
];
const isActive = (path: string, href: string) => href === "/" ? path === "/" || path.startsWith("/models/") : path === href || path.startsWith(`${href}/`);

export function NavMenu() {
  const path = usePathname() || "/";
  const [open, setOpen] = useState(false);
  const more = useRef<HTMLDivElement>(null);
  const toggle = useRef<HTMLButtonElement>(null);
  const { list } = useCompare();
  const compareHref = list.length ? `/compare?m=${list.join(",")}` : "/compare";

  useEffect(() => setOpen(false), [path]);
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape" || document.querySelector("dialog[open]")) return;
      setOpen(false);
      toggle.current?.focus();
    };
    const onDown = (e: PointerEvent) => {
      if (!more.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("keydown", onKey);
    document.addEventListener("pointerdown", onDown);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("pointerdown", onDown);
    };
  }, [open]);

  return (
    <div className="header-navigation">
      <nav className="nav header-primary" aria-label="Main">
        {MAIN.map(([href, label]) => (
          <Link key={href} href={href === "/compare" ? compareHref : href} prefetch={path === "/" || path.startsWith("/models/") ? false : undefined}
            aria-current={isActive(path, href) ? "page" : undefined}>
            {label}{href === "/compare" && list.length > 0 && <span className="nav-count" aria-label={`${list.length} selected`}>{list.length}</span>}
          </Link>
        ))}
      </nav>
      <div className="header-tools">
        <SiteSearch />
        <div ref={more} className="header-more">
          <button ref={toggle} type="button" className="btn header-more__toggle" aria-expanded={open} aria-controls="extra-nav" onClick={() => setOpen(!open)}>More</button>
          <nav id="extra-nav" className="nav header-more__links" aria-label="More" hidden={!open}>
            {MORE.map(([href, label]) => <Link key={href} href={href} onClick={() => setOpen(false)} aria-current={isActive(path, href) ? "page" : undefined}>{label}</Link>)}
          </nav>
        </div>
      </div>
    </div>
  );
}
