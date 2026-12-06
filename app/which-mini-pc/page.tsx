import type { Metadata } from "next";
import { Breadcrumbs } from "../../components/Breadcrumbs";
import { Quiz } from "../../components/Quiz";
import { getAllMarket } from "../../lib/prices/server";

export const revalidate = 21600;

export const metadata: Metadata = {
  title: "Which used mini PC is right for me?",
  description: "Answer six quick questions about your home server (Proxmox, Plex, router, storage, RAM, networking) and see which used Lenovo Tiny, OptiPlex Micro and EliteDesk Mini models fit, and why.",
  alternates: { canonical: "/which-mini-pc" },
};

export default async function QuizPage() {
  const market = "EBAY_US";
  const { prices } = await getAllMarket(market);
  return (
    <>
      <Breadcrumbs items={[{ name: "Which mini PC?", href: "/which-mini-pc" }]} />
      <h1>Which used mini PC is right for me?</h1>
      <p className="lede">Answer six quick questions about your home server. See the best match, alternatives and recent asking prices where available.</p>
      <Quiz initialPrices={prices} initialMarket={market} />
    </>
  );
}
