import type { Metadata } from "next";
import { EmailSubscriptionAction } from "../../../components/EmailSubscriptionAction";

export const metadata: Metadata = { title: "Confirm your weekly price digest", robots: { index: false, follow: false } };

export default function EmailSubscriptionPage() {
  return (
    <div className="prose">
      <h1>Confirm your weekly price digest</h1>
      <EmailSubscriptionAction action="confirm" type="digest" />
    </div>
  );
}
