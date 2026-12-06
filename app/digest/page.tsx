import type { Metadata } from "next";
import { Breadcrumbs } from "../../components/Breadcrumbs";
import { EmailSubscriptionForm } from "../../components/EmailSubscriptionForm";

export const metadata: Metadata = {
  title: "Weekly used mini PC price drops",
  description: "Get a weekly email with the largest observed drops in used mini PC asking prices on eBay.",
  alternates: { canonical: "/digest" },
};

export default function DigestPage() {
  return (
    <div className="prose">
      <Breadcrumbs items={[{ name: "Weekly price digest", href: "/digest" }]} />
      <h1>Weekly price digest</h1>
      <p className="lede">Get the biggest drops in used mini PC asking prices for your eBay marketplace. Each email links to the model specs and buying advice.</p>
      <p>We compare the latest available asking prices with observations from the prior week. We send the digest when we have drops to share.</p>
      <div className="panel"><EmailSubscriptionForm type="digest" /></div>
    </div>
  );
}
