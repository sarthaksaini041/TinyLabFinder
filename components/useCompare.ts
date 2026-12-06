"use client";

import { useMemo, useSyncExternalStore } from "react";

const KEY = "tlf-compare";
const EVENT = "tlf-compare-change";
const MAX = 3;
let fallback = "[]";

function snapshot() {
  try {
    return localStorage.getItem(KEY) || fallback;
  } catch {
    return fallback;
  }
}

function parse(raw: string): string[] {
  try {
    const values: unknown = JSON.parse(raw);
    return Array.isArray(values) ? [...new Set(values.filter((value): value is string => typeof value === "string" && /^[a-z0-9-]{1,80}$/.test(value)))].slice(0, MAX) : [];
  } catch {
    return [];
  }
}

export function saveCompare(next: string[]) {
  fallback = JSON.stringify(next);
  try {
    localStorage.setItem(KEY, fallback);
  } catch {
    // Selection still works when persistent storage is unavailable.
  }
  window.dispatchEvent(new Event(EVENT));
}

function subscribe(notify: () => void) {
  window.addEventListener(EVENT, notify);
  window.addEventListener("storage", notify);
  return () => {
    window.removeEventListener(EVENT, notify);
    window.removeEventListener("storage", notify);
  };
}

export function toggleCompare(slug: string) {
  const list = parse(snapshot());
  saveCompare(list.includes(slug) ? list.filter((s) => s !== slug) : [...list, slug].slice(0, MAX));
}

/** Compare selection shared by the header, finder and comparison picker. */
export function useCompare() {
  const raw = useSyncExternalStore(subscribe, snapshot, () => "[]");
  const list = useMemo(() => parse(raw), [raw]);
  return {
    list,
    max: MAX,
    full: list.length >= MAX,
    toggle: toggleCompare,
    clear: () => saveCompare([]),
  };
}
