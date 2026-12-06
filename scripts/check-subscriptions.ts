/**
 * Integration test with an isolated PostgreSQL schema and mocked Resend and eBay.
 * Run with AUDIT_DATABASE_URL pointed at a local test database:
 * node --import tsx scripts/check-subscriptions.ts
 */
import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";
import { Pool } from "pg";
import { POST as subscribe } from "../app/api/email-subscriptions/route";
import { POST as confirm } from "../app/api/email-subscriptions/confirm/route";
import { POST as unsubscribeDigest } from "../app/api/digest/unsubscribe/route";
import { POST as unsubscribeAlert } from "../app/api/alerts/unsubscribe/route";
import { GET as sendDigest } from "../app/api/cron/send-digest/route";
import { GET as checkPrices } from "../app/api/cron/check-prices/route";
import { biggestWeeklyDrops, digestWeekStart } from "../lib/prices/digest";
import { query } from "../lib/db";
import { listDueDigests } from "../lib/email-subscriptions";
import { listForUser, createAlert, listActive } from "../lib/store";
import { listSaved, saveModel } from "../lib/saved";

interface MockEmail {
  to: string;
  subject: string;
  text: string;
  html?: string;
  headers?: Record<string, string>;
}

async function run() {
  const database = process.env.AUDIT_DATABASE_URL;
  assert.ok(database, "Set AUDIT_DATABASE_URL to a local test database.");
  const url = new URL(database);
  assert.ok(["localhost", "127.0.0.1", "[::1]"].includes(url.hostname), "Requires an isolated local database.");
  const schema = `experience_${randomBytes(6).toString("hex")}`;
  const admin = new Pool({ connectionString: database });
  const nativeFetch = globalThis.fetch;
  const emails: MockEmail[] = [];
  const seen = new Set<string>();
  let rejectNextEmail = false;
  const model = "lenovo-thinkcentre-m920q";
  const market = "EBAY_US";
  const headers = { origin: "http://localhost", "content-type": "application/json" };
  const post = (body: unknown) => new Request("http://localhost/api/check", { method: "POST", headers, body: JSON.stringify(body) });
  const cron = () => new Request("http://localhost/api/cron/check", { headers: { authorization: "Bearer local-audit" } });
  const tokenFrom = (mail: MockEmail) => {
    const token = mail.text.match(/[#?]token=([A-Za-z0-9_-]{32})/)?.[1];
    assert.ok(token, mail.subject);
    return token;
  };

  try {
    await admin.query(`create schema ${schema}`);
    url.searchParams.set("options", `-c search_path=${schema}`);
    Object.assign(process.env, {
      DATABASE_URL: url.href,
      RESEND_API_KEY: "mock-only",
      EMAIL_FROM: "test@example.com",
      EBAY_CLIENT_ID: "mock-only",
      EBAY_CLIENT_SECRET: "mock-only",
      CRON_SECRET: "local-audit",
      PRICE_SYNC_ENABLED: "true",
      PRICE_MARKETS: market,
    });

    globalThis.fetch = async (input, init) => {
      const path = String(input);
      if (path === "https://api.resend.com/emails") {
        if (rejectNextEmail) {
          rejectNextEmail = false;
          return Response.json({}, { status: 503 });
        }
        const id = new Headers(init?.headers).get("Idempotency-Key");
        if (!id || !seen.has(id)) emails.push(JSON.parse(String(init?.body)) as MockEmail);
        if (id) seen.add(id);
        return Response.json({ id: "mock-sent" });
      }
      if (path.startsWith("https://api.ebay.com/identity/")) return Response.json({ access_token: "mock-token", expires_in: 3600 });
      if (path.startsWith("https://api.ebay.com/buy/browse/")) return Response.json({ itemSummaries: [
        { title: "Mock complete PC", price: { value: "90", currency: "USD" }, itemWebUrl: "https://www.ebay.com/itm/1" },
        { title: "Mock over-budget PC", price: { value: "350", currency: "USD" }, itemWebUrl: "https://www.ebay.com/itm/2" },
        { title: "Mock power supply", price: { value: "25", currency: "USD" }, itemWebUrl: "https://www.ebay.com/itm/3" },
      ] });
      throw new Error("Unexpected external request during test");
    };

    const alert = { type: "alert", email: "Guest@Example.com", modelSlug: model, marketplace: market, maxPrice: 100 };
    assert.equal((await subscribe(post({ ...alert, maxPrice: 10 }))).status, 422);
    const requests = await Promise.all([subscribe(post(alert)), subscribe(post(alert))]);
    assert.deepEqual(requests.map((r) => r.status), [202, 202]);
    assert.equal(emails.length, 1, "Concurrent duplicates send one confirmation");
    assert.equal(emails[0].to, "guest@example.com");
    assert.equal((await listActive()).length, 0, "An unconfirmed alert is ineligible");
    const alertToken = tokenFrom(emails[0]);
    assert.equal((await confirm(post({ type: "digest", token: alertToken }))).status, 400);
    const decisions = await Promise.all(Array.from({ length: 2 }, () => confirm(post({ type: "alert", token: alertToken }))));
    assert.deepEqual(decisions.map((r) => r.status).sort(), [200, 400], "Confirmation is single-use");
    assert.equal((await listActive()).length, 1);

    const { rows: [account] } = await query<{ id: string }>(
      "insert into users (email, name, password_hash, email_verified_at) values ($1, $2, $3, now()) returning id", ["account@example.com", "Audit", "fixture"],
    );
    await saveModel(account.id, model);
    assert.deepEqual(await listSaved(account.id), [model]);
    await createAlert({ ...account, email: "account@example.com" }, { modelSlug: model, marketplace: market, maxPrice: 120 });
    assert.equal((await listForUser(account.id)).length, 1);
    assert.equal((await checkPrices(cron())).status, 200);
    assert.equal(emails.filter((mail) => mail.text.includes("Mock complete PC")).length, 2);
    assert.ok(emails.every((mail) => !/Mock over-budget PC|Mock power supply/.test(mail.text)));
    assert.equal((await checkPrices(cron())).status, 200);
    assert.equal(emails.length, 3, "Repeated cron doesn't resend threshold notifications");
    const guest = (await listActive()).find((item) => item.email === "guest@example.com");
    assert.ok(guest);
    assert.equal((await unsubscribeAlert(post({ token: guest.token }))).status, 200);
    assert.equal((await listActive()).length, 1);

    const digest = { type: "digest", email: "digest@example.com", marketplace: market };
    rejectNextEmail = true;
    assert.equal((await subscribe(post(digest))).status, 503);
    assert.equal((await subscribe(post(digest))).status, 202, "An email failure permits retry");
    const digestToken = tokenFrom(emails.at(-1)!);
    const week = digestWeekStart(new Date());
    assert.equal((await listDueDigests(market, week)).length, 0);
    assert.equal((await confirm(post({ type: "digest", token: digestToken }))).status, 200);
    for (const [days, price] of [[7, 150], [0, 100]]) {
      await query(`insert into price_snapshots (model_slug,marketplace,currency,min_price,median_price,sample_size,observed_at)
        values ($1,$2,'USD',$3,$3,3,now() - make_interval(days => $4))`, [model, market, price, days]);
    }
    const drops = await biggestWeeklyDrops(market);
    assert.equal(drops.length, 1);
    assert.equal(drops[0].previous, "$150.00");
    assert.equal(drops[0].current, "$100.00");
    assert.ok(drops[0].url.endsWith(`/models/${model}`));
    const runs = await Promise.all([sendDigest(cron()), sendDigest(cron())]);
    assert.ok(runs.every((res) => res.status === 200));
    const sent = emails.filter((mail) => mail.subject.startsWith("Weekly mini PC"));
    assert.equal(sent.length, 1, "Provider idempotency key deduplicates concurrent sends");
    assert.ok(sent[0].text.includes(drops[0].url));
    assert.ok(sent[0].text.includes("Unsubscribe:"));
    assert.equal((await listDueDigests(market, week)).length, 0);
    const nextMonday = new Date(Date.parse(week) + 7 * 86400_000).toISOString();
    assert.equal((await listDueDigests(market, nextMonday)).length, 1);
    assert.equal((await unsubscribeDigest(post({ token: tokenFrom(sent[0]) }))).status, 200);
    assert.equal((await listDueDigests(market, nextMonday)).length, 0);
    console.log("Passed concurrent opt-in, single-use confirmation, account alerts, threshold email, weekly eligibility, digest email, and unsubscribe.");
  } finally {
    globalThis.fetch = nativeFetch;
    await admin.query(`drop schema if exists ${schema} cascade`);
    await admin.end();
  }
}

run().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
