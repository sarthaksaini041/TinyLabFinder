import { getModel } from "../../../data/models";
import { json, readJson, rejectCrossSite, serverError, tooMany } from "../../../lib/auth/http";
import { clientIp, hit } from "../../../lib/auth/rate";
import { checkEmail, normEmail, type Errors } from "../../../lib/auth/validate";
import { dbConfigured } from "../../../lib/db";
import { emailConfigured, sendEmail } from "../../../lib/email";
import { prepareSubscription, releaseConfirmation, subscriptionHash, type SubscriptionInput } from "../../../lib/email-subscriptions";
import { button, esc, layout } from "../../../lib/emailTemplates";
import { MARKETPLACES, type MarketplaceId } from "../../../lib/listings";
import { absoluteUrl } from "../../../lib/site";
import { validateAlert } from "../../../lib/validate";

export async function POST(req: Request) {
  const bad = rejectCrossSite(req);
  if (bad) return bad;
  const body = await readJson(req);
  if (!body || (body.type !== "alert" && body.type !== "digest")) return json({ error: "Invalid request." }, 400);

  const errors: Errors = {};
  const email = normEmail(body.email);
  checkEmail(email, errors);
  const alert = body.type === "alert" ? validateAlert(body) : null;
  if (alert && !alert.ok) Object.assign(errors, alert.errors);
  const marketplace = String(body.marketplace ?? "") as MarketplaceId;
  if (!Object.hasOwn(MARKETPLACES, marketplace)) errors.marketplace = "Choose a marketplace.";
  if (Object.keys(errors).length) return json({ errors }, 422);
  if (!dbConfigured() || (process.env.NODE_ENV === "production" && !emailConfigured())) {
    return json({ error: "Email subscriptions are temporarily unavailable." }, 503);
  }

  const input: SubscriptionInput = alert?.ok ? { type: "alert", alert: alert.value, email } : { type: "digest", marketplace, email };
  try {
    if (await hit(`email-subscription:ip:${clientIp(req)}`, 20, 3600)) return tooMany();
    if (await hit(`email-subscription:email:${subscriptionHash(email)}`, 6, 3600)) return tooMany();
    const token = await prepareSubscription(input);
    if (!token) return json({ ok: true }, 202);

    const link = absoluteUrl(`/${input.type === "alert" ? "alerts" : "digest"}/confirm#token=${token}`);
    const subject = input.type === "alert" ? "Confirm your mini PC price alert" : "Confirm your weekly price digest";
    const description = input.type === "alert"
      ? `Get an email when ${getModel(input.alert.modelSlug)!.name} is listed for ${new Intl.NumberFormat("en", { style: "currency", currency: MARKETPLACES[marketplace].currency }).format(input.alert.maxPrice)} or less on ${MARKETPLACES[marketplace].label}.`
      : `Get a weekly email when we have price drops to share from ${MARKETPLACES[marketplace].label}.`;
    const configured = emailConfigured();
    try {
      const sent = await sendEmail({
        to: email, subject,
        text: `${description}\n\nConfirm here: ${link}\n\nThis link expires in 24 hours. If you did not request this, ignore this email.`,
        html: layout({
          preheader: subject,
          body: `<p>${esc(description)}</p>${button(link, "Review and confirm")}<p>This link expires in 24 hours. If you did not request this, ignore this email.</p>`,
        }),
      });
      if (configured && !sent) throw new Error("Confirmation email rejected");
    } catch (e) {
      await releaseConfirmation(input.type, token);
      throw e;
    }
    return json({ ok: true }, 202);
  } catch (e) {
    return serverError("email subscription", e);
  }
}
