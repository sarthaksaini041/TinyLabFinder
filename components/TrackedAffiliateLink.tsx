"use client";

import { track } from "./analytics/track";

export function TrackedAffiliateLink({ href, model, label, children }: {
  href: string; model: string; label: string; children: React.ReactNode;
}) {
  return (
    <a className="btn" href={href} aria-label={label} target="_blank" rel="sponsored nofollow noopener"
      onClick={() => track("listing_click", { model, page: window.location.pathname, placement: "build-list", market: "amazon", sponsored: true })}>
      {children}
    </a>
  );
}
