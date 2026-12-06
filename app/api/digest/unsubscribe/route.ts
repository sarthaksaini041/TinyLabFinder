import { json, readJson, rejectCrossSite, serverError } from "../../../../lib/auth/http";
import { removeDigest, subscriptionTokenValid } from "../../../../lib/email-subscriptions";

export async function POST(req: Request) {
  const bad = rejectCrossSite(req);
  if (bad) return bad;
  const body = await readJson(req);
  const token = body?.token;
  if (typeof token !== "string" || !subscriptionTokenValid(token)) return json({ error: "This unsubscribe link is invalid." }, 400);
  try {
    await removeDigest(token);
    return json({ ok: true });
  } catch (e) {
    return serverError("unsubscribe digest", e);
  }
}
