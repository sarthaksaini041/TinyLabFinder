// Visitor's cookie/analytics choice, kept in their own browser only.
export const CONSENT_KEY = "tlf-consent";
export const CONSENT_EVENT = "tlf-consent-change";
export const OPEN_SETTINGS_EVENT = "tlf-open-cookie-settings";
const VERSION = 1;
let currentConsent: Consent | undefined;

export interface Consent { v: number; analytics: boolean; at: string }

export function readConsent(): Consent | null {
  if (currentConsent) return currentConsent;
  try {
    const c = JSON.parse(localStorage.getItem(CONSENT_KEY) || "null") as Consent | null;
    return c && c.v === VERSION && typeof c.analytics === "boolean" ? c : null;
  } catch {
    return null;
  }
}

export function saveConsent(analytics: boolean): Consent {
  const c: Consent = { v: VERSION, analytics, at: new Date().toISOString() };
  try {
    localStorage.setItem(CONSENT_KEY, JSON.stringify(c));
  } catch {
    // storage blocked: the choice still applies for this page view
  }
  currentConsent = c;
  window.dispatchEvent(new CustomEvent(CONSENT_EVENT, { detail: c }));
  return c;
}

export const openCookieSettings = () => window.dispatchEvent(new Event(OPEN_SETTINGS_EVENT));

type Region = "regulated" | "other" | "unknown";
let regionRequest: Promise<Region> | undefined;

export function getConsentRegion(): Promise<Region> {
  return regionRequest ??= fetch("/api/consent-region", { cache: "no-store" })
    .then(async (res) => res.ok ? (await res.json()).region as Region : "unknown")
    .catch(() => "unknown");
}
