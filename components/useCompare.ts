"use client";
import { useCallback, useEffect, useRef, useState } from "react";

const KEY = "tlf-compare";
const MAX = 3;

function read(): string[] {
  const raw = localStorage.getItem(KEY);
  try {
    const v = JSON.parse(raw || "[]");
    return Array.isArray(v) ? v.filter((x) => typeof x === "string").slice(0, MAX) : [];
  } catch {
    return [];
  }
}

/** Compare selection, remembered per browser (a convenience only; the URL is the source of truth). */
export function useCompare() {
  const [list, setList] = useState<string[]>([]);
  const current = useRef<string[]>([]);
  const memoryOnly = useRef(false);
  const show = useCallback((next: string[]) => {
    current.current = next;
    setList(next);
  }, []);
  useEffect(() => {
    try { show(read()); } catch { memoryOnly.current = true; }
    const sync = (event: StorageEvent) => {
      if (memoryOnly.current || (event.key !== KEY && event.key !== null)) return;
      try {
        if (event.storageArea === window.localStorage) show(read());
      } catch { memoryOnly.current = true; }
    };
    window.addEventListener("storage", sync);
    return () => window.removeEventListener("storage", sync);
  }, [show]);
  const change = useCallback((update: (previous: string[]) => string[]) => {
    let previous = current.current;
    if (!memoryOnly.current) {
      try { previous = read(); } catch { memoryOnly.current = true; }
    }
    const next = update(previous);
    show(next);
    if (!memoryOnly.current) {
      try { localStorage.setItem(KEY, JSON.stringify(next)); } catch { memoryOnly.current = true; }
    }
  }, [show]);
  return {
    list,
    max: MAX,
    full: list.length >= MAX,
    toggle: (slug: string) => {
      const remove = list.includes(slug);
      change(previous => remove ? previous.filter(s => s !== slug)
        : previous.includes(slug) ? previous : [...previous, slug].slice(0, MAX));
    },
    clear: () => change(() => []),
  };
}
