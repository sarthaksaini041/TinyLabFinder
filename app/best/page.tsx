import type { Metadata } from "next";
import Link from "next/link";
import { Breadcrumbs } from "../../components/Breadcrumbs";
import { BUDGET_USE_CASES, PUBLISHED_USE_CASES, budgetIndexable, matches } from "../../data/usecases";

import { getAllMarket } from "../../lib/prices/server";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Best used mini PCs by use case",
  description: "Used Lenovo Tiny, Dell OptiPlex Micro and HP EliteDesk Mini PCs filtered by what you need: Proxmox, Plex 4K, 10GbE, two NVMe slots, 64 GB RAM, routers and more.",
  alternates: { canonical: "/best" },
};

export default async function BestIndex() {
  const { prices } = await getAllMarket("EBAY_US");
  const budgets = BUDGET_USE_CASES.filter((budget) => budgetIndexable(budget, prices));
  return (
    <>
      <Breadcrumbs items={[{ name: "Best for", href: "/best" }]} />
      <h1>Best used mini PCs by use case</h1>
      <p className="lede">Find ranked picks for your workload and check the features, evidence and parts costs that determine the order.</p>
      <ul className="cards">
        {PUBLISHED_USE_CASES.map((u) => (
          <li key={u.slug} className="card">
            <Link className="card__title" href={`/best/${u.slug}`}>{u.title}</Link>
            <span className="small muted">{matches(u).length} models · {u.criteria}</span>
          </li>
        ))}
      </ul>
      {budgets.length > 0 && <>
        <h2>Shop by US asking price</h2>
        <ul className="cards">{budgets.map((budget) => (
          <li className="card" key={budget.slug}><Link className="card__title" href={`/best/${budget.slug}`}>{budget.label}</Link></li>
        ))}</ul>
      </>}
      <p><Link href="/which-mini-pc">Not sure? Answer a few questions →</Link></p>
    </>
  );
}
