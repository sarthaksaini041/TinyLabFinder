import { dbConfigured } from "../../../../lib/db";
import { emailConfigured, sendEmail } from "../../../../lib/email";
import { listDueDigests, markDigestSent, pruneUnconfirmedSubscriptions, subscriptionHash } from "../../../../lib/email-subscriptions";
import { esc, layout } from "../../../../lib/emailTemplates";
import { MARKETPLACES } from "../../../../lib/listings";
import { reportError } from "../../../../lib/monitoring";
import { priceMarkets, priceStatus } from "../../../../lib/prices/config";
import { biggestWeeklyDrops, digestWeekStart } from "../../../../lib/prices/digest";
import { absoluteUrl } from "../../../../lib/site";

export const maxDuration = 60;

export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || req.headers.get("authorization") !== `Bearer ${secret}`) return Response.json({ error: "Unauthorized" }, { status: 401 });
  if (!dbConfigured()) return Response.json({ error: "Database unavailable" }, { status: 503 });
  const status = priceStatus();
  let sent = 0;
  let failed = 0;
  try {
    await pruneUnconfirmedSubscriptions();
    if (status !== "ACTIVE" || !emailConfigured()) return Response.json({ status, sent });
    const weekStart = digestWeekStart(new Date());
    for (const market of priceMarkets()) {
      const drops = await biggestWeeklyDrops(market);
      if (!drops.length) continue;
      const subject = `Weekly mini PC price drops on ${MARKETPLACES[market].label}`;
      const intro = "The biggest decreases in the lowest asking price we observed since last week.";
      const subscribers = await listDueDigests(market, weekStart);
      for (const subscriber of subscribers) {
        try {
          const unsubscribeUrl = absoluteUrl(`/digest/unsubscribe#token=${subscriber.unsubscribe_token}`);
          const accepted = await sendEmail({
            to: subscriber.email, subject,
            text: [intro, "", ...drops.map((d) => `${d.name}: ${d.previous} → ${d.current}\n${d.url}`), "", `Unsubscribe: ${unsubscribeUrl}`].join("\n"),
            html: layout({
              preheader: subject,
              body: `<p>${esc(intro)}</p><ul>${drops.map((d) => `<li><a href="${esc(d.url)}">${esc(d.name)}</a> · ${esc(d.previous)} → ${esc(d.current)}</li>`).join("")}</ul>`,
              footer: `<a href="${esc(unsubscribeUrl)}">Unsubscribe from the weekly digest</a>`,
            }),
            headers: { "List-Unsubscribe": `<${unsubscribeUrl}>` },
            idempotencyKey: `weekly-digest/${weekStart}/${subscriptionHash(subscriber.unsubscribe_token)}`,
          });
          if (!accepted) { failed++; continue; }
          await markDigestSent(subscriber.unsubscribe_token);
          sent++;
        } catch (e) {
          failed++;
          reportError(e, { where: "cron/send-digest:subscriber" });
        }
      }
    }
    return Response.json({ status, sent, failed }, { status: failed ? 502 : 200 });
  } catch (e) {
    reportError(e, { where: "cron/send-digest" });
    return Response.json({ status, sent, error: "Digest send failed" }, { status: 500 });
  }
}
