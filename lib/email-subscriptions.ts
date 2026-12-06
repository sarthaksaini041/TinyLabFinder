import { createHash, randomBytes } from "node:crypto";
import { query } from "./db";
import type { MarketplaceId } from "./listings";
import type { AlertInput } from "./validate";

const newToken = () => randomBytes(24).toString("base64url");
export const subscriptionTokenValid = (token: string) => /^[A-Za-z0-9_-]{32}$/.test(token);
export const subscriptionHash = (value: string) => createHash("sha256").update(value).digest("hex");
export type SubscriptionInput = { email: string } & (
  { type: "alert"; alert: AlertInput } | { type: "digest"; marketplace: MarketplaceId }
);

export async function prepareSubscription(input: SubscriptionInput): Promise<string | null> {
  const token = newToken();
  const confirmation = subscriptionHash(token);
  const unsubscribe = newToken();

  const result = input.type === "alert"
    ? await query(
      `insert into alerts (id, email, model_slug, marketplace, max_price, token, email_opt_in, confirmation_hash, confirmation_expires_at)
       values ($1,$2,$3,$4,$5,$6,true,$7,now() + interval '1 day')
       on conflict (email, model_slug, marketplace, max_price) where email_opt_in do update
       set confirmation_hash = excluded.confirmation_hash, confirmation_expires_at = excluded.confirmation_expires_at
       where not alerts.confirmed and alerts.confirmation_expires_at <= now() + interval '23 hours 55 minutes'`,
      [randomBytes(8).toString("hex"), input.email, input.alert.modelSlug, input.alert.marketplace, input.alert.maxPrice, unsubscribe, confirmation],
    )
    : await query(
      `insert into digest_subscriptions (email, marketplace, unsubscribe_token, confirmation_hash, confirmation_expires_at)
       values ($1,$2,$3,$4,now() + interval '1 day')
       on conflict (email, marketplace) do update
       set confirmation_hash = excluded.confirmation_hash, confirmation_expires_at = excluded.confirmation_expires_at
       where digest_subscriptions.confirmed_at is null and digest_subscriptions.confirmation_expires_at <= now() + interval '23 hours 55 minutes'`,
      [input.email, input.marketplace, unsubscribe, confirmation],
    );

  return result.rowCount ? token : null;
}

export async function releaseConfirmation(type: SubscriptionInput["type"], token: string): Promise<void> {
  const confirmation = subscriptionHash(token);
  if (type === "alert") {
    await query("delete from alerts where email_opt_in and not confirmed and confirmation_hash = $1", [confirmation]);
  } else {
    await query("delete from digest_subscriptions where confirmed_at is null and confirmation_hash = $1", [confirmation]);
  }
}

export async function confirmSubscription(type: SubscriptionInput["type"], token: string): Promise<boolean> {
  const hash = subscriptionHash(token);
  const result = type === "alert"
    ? await query(`update alerts set confirmed = true, confirmation_hash = null, confirmation_expires_at = null
         where email_opt_in and confirmation_hash = $1 and confirmation_expires_at > now()`, [hash])
    : await query(`update digest_subscriptions set confirmed_at = now(), confirmation_hash = null, confirmation_expires_at = null
         where confirmation_hash = $1 and confirmation_expires_at > now()`, [hash]);
  return Boolean(result.rowCount);
}

export async function removeDigest(token: string) {
  return Boolean((await query("delete from digest_subscriptions where unsubscribe_token = $1", [token])).rowCount);
}

export async function listDueDigests(marketplace: MarketplaceId, weekStart: string) {
  return (await query<{ email: string; unsubscribe_token: string }>(
    `select email, unsubscribe_token from digest_subscriptions
       where marketplace = $1 and confirmed_at is not null and (last_sent_at is null or last_sent_at < $2)`,
    [marketplace, weekStart],
  )).rows;
}

export async function markDigestSent(token: string) {
  await query("update digest_subscriptions set last_sent_at = now() where unsubscribe_token = $1", [token]);
}

export async function pruneUnconfirmedSubscriptions() {
  await query(`delete from alerts where email_opt_in and not confirmed and confirmation_expires_at < now() - interval '1 day'`);
  await query(`delete from digest_subscriptions where confirmed_at is null and confirmation_expires_at < now() - interval '1 day'`);
}
