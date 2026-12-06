"use client";

import { lazy, Suspense, useState } from "react";
import type { MarketplaceId } from "../lib/listings";

const EmailSubscriptionForm = lazy(() => import("./EmailSubscriptionForm").then((module) => ({ default: module.EmailSubscriptionForm })));
type AlertProps = { modelSlug: string; modelName: string; marketplace?: MarketplaceId; account?: boolean };

export function InlinePriceAlert({ modelSlug, modelName, marketplace, account }: AlertProps) {
  const [opened, setOpened] = useState(false);
  return (
    <details className="inline-alert" onToggle={(event) => { if (event.currentTarget.open) setOpened(true); }}>
      <summary className="btn" aria-label={`Set price alert for ${modelName}`}>Set price alert</summary>
      {opened && (
        <Suspense fallback={<p className="small muted" role="status">Loading price alert…</p>}>
          <EmailSubscriptionForm type="alert" modelSlug={modelSlug} marketplace={marketplace} account={account} />
        </Suspense>
      )}
    </details>
  );
}
