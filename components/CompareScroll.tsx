"use client";

import { useEffect, useId, useRef, useState, type ReactNode } from "react";

export function CompareScroll({ children }: { children: ReactNode }) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const hintId = useId();
  const [overflow, setOverflow] = useState<boolean | null>(null);

  useEffect(() => {
    const region = scrollRef.current;
    if (!region) return;
    const measure = () => setOverflow(region.scrollWidth > region.clientWidth + 1);
    measure();
    if (typeof ResizeObserver === "undefined") {
      window.addEventListener("resize", measure);
      return () => window.removeEventListener("resize", measure);
    }
    const observer = new ResizeObserver(measure);
    observer.observe(region);
    const table = region.querySelector("table");
    if (table) observer.observe(table);
    return () => observer.disconnect();
  }, [children]);

  return (
    <div className="compare-scroll">
      <p className="compare-scroll__hint small muted" data-overflow={Boolean(overflow)} id={hintId} aria-hidden={!overflow}>
        Scroll sideways to see more columns.
      </p>
      <div ref={scrollRef} className="table-scroll panel" role="region" aria-label="Model specifications comparison"
        aria-describedby={overflow ? hintId : undefined} tabIndex={overflow === false ? undefined : 0} style={{ padding: 0 }}>
        {children}
      </div>
    </div>
  );
}
