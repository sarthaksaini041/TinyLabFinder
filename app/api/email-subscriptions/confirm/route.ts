import { json, readJson, rejectCrossSite, serverError } from "../../../../lib/auth/http";
import { clientIp } from "../../../../lib/auth/rate";
import { confirmSubscription, subscriptionTokenValid } from "../../../../lib/email-subscriptions";
import { memLimited } from "../../../../lib/memlimit";

export async function POST(req: Request) {
  const bad = rejectCrossSite(req);
  if (bad) return bad;
  if (memLimited(`confirm-subscription:${clientIp(req)}`, 60, 60_000)) return json({ error: "Try again in a minute." }, 429);
  const body = await readJson(req);
  if (!body || (body.type !== "alert" && body.type !== "digest") || typeof body.token !== "string" || !subscriptionTokenValid(body.token)) {
    return json({ error: "This confirmation link is invalid." }, 400);
  }
  try {
    const confirmed = await confirmSubscription(body.type, body.token);
    return confirmed ? json({ ok: true }) : json({ error: "This link has expired or has already been used." }, 400);
  } catch (e) {
    return serverError("confirm email subscription", e);
  }
}
