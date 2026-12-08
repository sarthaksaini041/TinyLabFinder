import type { Metadata } from "next";
import Link from "next/link";
import { Finder } from "../components/Finder";
import { BRAND_COLLECTIONS } from "../data/brands";
import { BUDGET_USE_CASES, budgetIndexable, PUBLISHED_USE_CASES } from "../data/usecases";
import { CATALOG } from "../lib/catalog";
import { finderModel } from "../lib/finder-model";
import { getAllMarket } from "../lib/prices/server";
import { SITE, absoluteUrl } from "../lib/site";

export const revalidate = 21600;

const title = "Compare used mini PCs for home servers";
const description = "Compare used Lenovo ThinkCentre Tiny, Dell OptiPlex Micro and HP Mini PCs by RAM, NVMe, PCIe and video codecs. Find a model for Proxmox, Plex or Home Assistant.";

export const metadata: Metadata = {
  title: { absolute: `${title} | ${SITE.name}` },
  description,
  alternates: { canonical: "/" },
  openGraph: { title, description, url: "/", type: "website", siteName: SITE.name },
  twitter: { title, description, card: "summary_large_image" },
};

const workloads = [
  { href: "/best/best-mini-pc-for-proxmox", title: "Proxmox", description: "Compare RAM limits, drive bays and CPU threads." },
  { href: "/best/best-mini-pc-for-plex-4k", title: "Plex & Jellyfin", description: "Find models that hardware-decode 4K HEVC." },
  { href: "/guides/home-assistant-mini-pc", title: "Home Assistant", description: "Choose hardware for automations and USB radios." },
];

export default async function Home() {
  const marketplace = "EBAY_US";
  const market = await getAllMarket(marketplace);
  const workloadModels = (slug: string) => {
    const list = PUBLISHED_USE_CASES.find((entry) => entry.slug === slug);
    return list ? CATALOG.filter(list.match).map((model) => model.slug) : [];
  };
  const ld = {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: SITE.name,
    url: absoluteUrl("/"),
    description,
  };

  return (
    <>
      <header className="finder-hero">
        <div className="finder-hero__intro">
          <h1>Find a used mini PC for your home server</h1>
          <p className="lede">Compare {CATALOG.length} Lenovo, Dell and HP mini PCs by memory, storage and the jobs they can handle.</p>
          <div className="btn-row">
            <a className="btn btn--primary" href="#finder">Find a mini PC <span aria-hidden="true">↓</span></a>
            <Link className="btn" href="/which-mini-pc" prefetch={false}>Help me choose</Link>
          </div>
        </div>
        <nav className="finder-hero__workloads" aria-labelledby="workload-heading">
          <h2 id="workload-heading">What are you building?</h2>
          <ul>
            {workloads.map((workload) => (
              <li key={workload.href}>
                <Link href={workload.href} prefetch={false}>
                  <span><strong>{workload.title}</strong><small>{workload.description}</small></span>
                  <span aria-hidden="true">→</span>
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      </header>

      <section id="finder" className="collection-section" aria-labelledby="finder-heading">
        <div className="finder-heading">
          <h2 id="finder-heading">Mini PC finder</h2>
          <nav aria-label="Mini PC brands">
            <ul className="chips">
              {BRAND_COLLECTIONS.map((collection) => (
                <li key={collection.slug}><Link href={`/brands/${collection.slug}`} prefetch={false}>{collection.brand} {collection.family}</Link></li>
              ))}
            </ul>
          </nav>
        </div>
        <Finder items={CATALOG.map(finderModel)} initialPrices={market.prices} initialImages={market.images} initialMarket={marketplace}
          workloads={{
            proxmox: workloadModels("best-mini-pc-for-proxmox"),
            plex: workloadModels("best-mini-pc-for-plex-4k"),
            "home-assistant": ["lenovo-thinkcentre-m720q", "dell-optiplex-3080-micro", "hp-elitedesk-800-g4-mini"],
            router: workloadModels("mini-pcs-for-opnsense-router"),
            nas: workloadModels("mini-pcs-with-two-nvme-slots"),
          }} />
      </section>

      <section className="collection-section" aria-labelledby="shortlist-heading">
        {marketplace === "EBAY_US" && <ul className="chips" aria-label="US buying guides by budget">
          {BUDGET_USE_CASES.filter((b) => budgetIndexable(b, market.prices)).map((b) =>
            <li key={b.slug}><Link href={`/best/${b.slug}`}>Used mini PCs under ${b.cap}</Link></li>)}
        </ul>}
        <h2 id="shortlist-heading">Browse by feature or workload</h2>
        <ul className="chips">{PUBLISHED_USE_CASES.map((u) => <li key={u.slug}><Link href={`/best/${u.slug}`}>{u.label}</Link></li>)}</ul>
      </section>
      <section className="collection-section prose" aria-labelledby="data-heading">
        <h2 id="data-heading">How to read the specs</h2>
        <p>
          RAM limits are the manufacturer’s official maximum. A <strong>Verify specs</strong> flag means some fields
          still need confirmation against the official documentation. Transcoding verdicts use the best integrated
          graphics option for a chassis, so check the exact CPU in the listing.
        </p>
        <p>
          Read the <Link href="/glossary">mini PC glossary</Link> and <Link href="/about">our methodology</Link>, use the <Link href="/guides/check-a-used-mini-pc-listing">buying checklist</Link>,
          or <Link href="/contact">send a correction</Link>.
        </p>
      </section>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ld) }} />
    </>
  );
}
