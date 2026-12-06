import type { Metadata } from "next";
import { EmailSubscriptionAction } from "../../../components/EmailSubscriptionAction";

export const metadata: Metadata = { title: "Unsubscribe from the weekly price digest", robots: { index: false, follow: false } };

export default function EmailSubscriptionPage() {
  return (
    <div className="prose">
      <h1>Unsubscribe from the weekly price digest</h1>
      <EmailSubscriptionAction action="unsubscribe" type="digest" />
    </div>
  );
}
