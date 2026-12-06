"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useId, useState, type FormEvent } from "react";
import { MARKETPLACES, type MarketplaceId } from "../lib/listings";
import { errorsFrom, postJson } from "./auth/api";
import { track } from "./analytics/track";

type ModelOption = { slug: string; name: string };
type AlertProps = { modelSlug: string; modelName: string; marketplace?: MarketplaceId; account?: boolean };
type SubscriptionFormProps = { type: "alert" | "digest"; models?: ModelOption[]; modelSlug?: string; marketplace?: MarketplaceId; account?: boolean };

export function EmailSubscriptionForm({ type, models, modelSlug, marketplace, account = false }: SubscriptionFormProps) {
  const id = useId();
  const router = useRouter();
  const [market, setMarket] = useState<MarketplaceId>(marketplace ?? "EBAY_US");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const values = new FormData(event.currentTarget);
    setBusy(true);
    setErrors({});
    const body = { type, email: values.get("email"), modelSlug: modelSlug || values.get("modelSlug"), marketplace: market, maxPrice: values.get("maxPrice") };
    const response = await postJson(account ? "/api/alerts" : "/api/email-subscriptions", body);
    setBusy(false);
    if (response.data.ok) {
      setDone(true);
      if (account) router.refresh();
      if (type === "alert") track("alert_created", { model: String(body.modelSlug), market });
    } else {
      setErrors(errorsFrom(response));
    }
  }

  if (done) return <p className="notice notice--ok" role="status">{account
    ? "Your price alert is active."
    : `Check your email for a confirmation link. If you already confirmed this ${type === "alert" ? "alert" : "subscription"}, it is active.`}
  </p>;
  const fieldError = (name: string) => errors[name] && <p id={`${id}-${name}-error`} className="field-error" role="alert">{errors[name]}</p>;
  const invalid = (name: string) => ({ "aria-invalid": Boolean(errors[name]), "aria-describedby": errors[name] ? `${id}-${name}-error` : undefined });

  return (
    <form aria-label={type === "alert" ? "Email price alert" : "Weekly price digest"} className="subscription-form" onSubmit={submit}>
      {type === "alert" && !modelSlug && models && (
        <div className="field">
          <label htmlFor={`${id}-model`}>Model</label>
          <select id={`${id}-model`} name="modelSlug" required defaultValue="" {...invalid("modelSlug")}>
            <option value="" disabled>Choose a model</option>
            {models.map(({ slug, name }) => <option key={slug} value={slug}>{name}</option>)}
          </select>
          {fieldError("modelSlug")}
        </div>
      )}
      <div className="field">
        <label htmlFor={`${id}-market`}>Marketplace</label>
        <select id={`${id}-market`} name="marketplace" value={market} onChange={(e) => setMarket(e.target.value as MarketplaceId)} {...invalid("marketplace")}>
          {(Object.entries(MARKETPLACES) as [MarketplaceId, (typeof MARKETPLACES)[MarketplaceId]][]).map(([key, entry]) =>
            <option key={key} value={key}>{entry.label}</option>)}
        </select>
        {fieldError("marketplace")}
      </div>
      {type === "alert" && (
        <div className="field">
          <label htmlFor={`${id}-max`}>Price at or below ({MARKETPLACES[market].currency})</label>
          <input id={`${id}-max`} name="maxPrice" type="number" min="20" max="5000" inputMode="numeric" required {...invalid("maxPrice")} />
          {fieldError("maxPrice")}
        </div>
      )}
      {!account && <div className="field">
        <label htmlFor={`${id}-email`}>Email address</label>
        <input id={`${id}-email`} name="email" type="email" autoComplete="email" maxLength={254} required {...invalid("email")} />
        {fieldError("email")}
      </div>}
      {errors.form && <p className="notice notice--err" role="alert">{errors.form}</p>}
      <button type="submit" className="btn btn--primary" disabled={busy}>{busy ? "Saving…" : account ? "Activate alert" : "Send confirmation email"}</button>
      <p className="small muted">{account ? "Alerts go to your account email." : "Confirm by email. Unsubscribe any time."} <Link href="/privacy">Privacy policy</Link></p>
    </form>
  );
}

export function InlinePriceAlert({ modelSlug, modelName, marketplace, account }: AlertProps) {
  const [opened, setOpened] = useState(false);
  return (
    <details className="inline-alert" onToggle={(event) => { if (event.currentTarget.open) setOpened(true); }}>
      <summary className="btn" aria-label={`Set price alert for ${modelName}`}>Set price alert</summary>
      {opened && <EmailSubscriptionForm type="alert" modelSlug={modelSlug} marketplace={marketplace} account={account} />}
    </details>
  );
}
