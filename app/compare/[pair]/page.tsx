import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Breadcrumbs } from "../../../components/Breadcrumbs";
import { CompareTable, differences } from "../../../components/CompareTable";
import { COMPARISONS, COMPARISONS_UPDATED, comparisonsFor } from "../../../data/comparisons";
import { useCasesFor } from "../../../data/usecases";
import { ShareLinks } from "../../../components/ShareLinks";
import { ComparisonListingLinks, ComparisonMarketplace } from "../../../components/ComparisonMarketplace";
import { EditorialCredit } from "../../../components/EditorialCredit";
import { comparisonIndexable, comparisonPriceDelta, workloadWinners } from "../../../lib/comparison-evidence";
import { isFreshUsPrice, marketDate, usMoney } from "../../../lib/prices/evidence";
import { getAllMarket } from "../../../lib/prices/server";
import styles from "./comparison.module.css";
import { absoluteUrl } from "../../../lib/site";
import { getView, nvmeStorageLabel } from "../../../lib/catalog";

const DELL_MICRO_PAIR = "3080-micro-vs-7080-micro";

type Props = { params: Promise<{ pair: string }> };
export const dynamicParams = false;
// Index eligibility follows current price evidence, including expiry between syncs.
export const dynamic = "force-dynamic";
export function generateStaticParams() {
  return COMPARISONS.map((c) => ({ pair: c.slug }));
}
function load(slug: string) {
  const c = COMPARISONS.find((x) => x.slug === slug);
  if (!c) return null;
  const a = getView(c.a);
  const b = getView(c.b);
  return a && b ? { c, a, b } : null;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const d = load((await params).pair);
  if (!d) return {};
  const title = `${d.c.title} for a home server`;
  const description = d.c.slug === DELL_MICRO_PAIR
    ? "Compare the Dell OptiPlex 3080 and 7080 Micro: one vs two NVMe storage slots, and optional Ethernet or graphics configurations on select 7080 Micro units."
    : `${d.c.question} ${differences(d.a, d.b)[0]}`;
  const { prices } = await getAllMarket("EBAY_US");
  return {
    title,
    ...(comparisonIndexable(d.c.verdict, d.a, d.b, prices) ? {} : { robots: { index: false, follow: true } }),
    description,
    alternates: { canonical: `/compare/${d.c.slug}` },
    openGraph: { type: "article", title, description, url: `/compare/${d.c.slug}` },
    twitter: { card: "summary_large_image", title, description },
  };
}

export default async function PairPage({ params }: Props) {
  const d = load((await params).pair);
  if (!d) notFound();
  const { c, a, b } = d;
  const dellPair = c.slug === DELL_MICRO_PAIR;
  const modelWithGraphicsOption = dellPair ? [a, b].find((m) => m.slug === "dell-optiplex-7080-micro") : undefined;
  const specModels = [a, b];
  const { prices } = await getAllMarket("EBAY_US");
  const delta = comparisonPriceDelta(prices[a.slug], prices[b.slug]);
  const usMedians = Object.fromEntries(specModels.flatMap(({ slug }) => {
    const sample = prices[slug];
    return isFreshUsPrice(sample) ? [[slug, { median: sample.median, at: sample.at }]] : [];
  }));
  const winners = workloadWinners(a, b);
  const winner = winners[0].winner;
  const verdict = c.verdict ?? (winner
    ? `For a Proxmox node, start with the ${winner.shortName}. Compare the fitted CPU and memory against your guests’ needs, then verify storage and included parts before buying.`
    : "The two machines score equally on our Proxmox checks. Choose by the exact CPU, storage and adapter included in the listing, or use the workload checks below if your job needs different hardware.");
  const others = [...comparisonsFor(a.slug), ...comparisonsFor(b.slug)].filter((o, i, arr) => o.slug !== c.slug && arr.findIndex((x) => x.slug === o.slug) === i).slice(0, 6);
  return (
    <>
      <Breadcrumbs items={[{ name: "Compare", href: "/compare" }, { name: c.title, href: `/compare/${c.slug}` }]} />
      <h1>{c.title}</h1>
      <p className="lede">{c.question}</p>
      <EditorialCredit updated={COMPARISONS_UPDATED} />
      <section className="panel" aria-labelledby="verdict">
        <h2 id="verdict" style={{ marginTop: 0 }}>Verdict</h2>
        <p>{verdict}</p>
        <dl className="faq">
          {winners.map(({ label, rationale, winner: pick }) => <div key={label}><dt>{label}</dt><dd>
            {pick ? <Link href={`/models/${pick.slug}`}>{pick.shortName}</Link> : "No edge from the recorded specs"}. {rationale}
          </dd></div>)}
        </dl>
      </section>
      <h2 id="price-difference">eBay US asking prices</h2>
      {delta !== null ? <>
        <p>{delta === 0 ? "The median asking prices are equal." : `${delta > 0 ? b.shortName : a.shortName} has a median asking price ${usMoney(Math.abs(delta))} higher.`}</p>
        <ul>
          {specModels.map((m) => {
            const price = prices[m.slug];
            return isFreshUsPrice(price) && <li key={m.slug}>{m.shortName} · {usMoney(price.median)} across {price.n} listings · <time dateTime={price.at}>{marketDate(price.at)}</time></li>;
          })}
        </ul>
        <p className="small muted">Active fixed-price listings. Compare the fitted CPU, RAM, storage and included parts before using the difference to decide.</p>
      </> : <p className="small muted">A recent eBay US price sample for both models is needed to show the difference.</p>}
      <h2 id="key-differences">Key differences</h2>
      {modelWithGraphicsOption?.pcieNote && modelWithGraphicsOption.internalNicNote ? (
        <ul className="prose">
          <li><strong>Storage:</strong> The 3080 Micro has one M.2 NVMe storage slot. The 7080 Micro has two. Both also have a 2.5-inch SATA bay.</li>
          <li><strong>Expansion:</strong> The 3080 Micro does not have a PCIe card slot. The <a href={modelWithGraphicsOption.pcieNote.sourceUrl}>Dell 7080 Micro service manual</a> documents an optional graphics-card setup. This is not a guarantee that arbitrary network or storage cards will fit.</li>
          <li><strong>Networking:</strong> The 3080 Micro has no documented internal second Ethernet option. On select 7080 Micro configurations, <a href={modelWithGraphicsOption.internalNicNote.specUrl}>Dell lists second GbE and 5/2.5GbE add-in cards</a>. {modelWithGraphicsOption.internalNicNote.checks} See the <a href={modelWithGraphicsOption.internalNicNote.serviceUrl}>Dell riser and bracket procedure</a>.</li>
        </ul>
      ) : <ul className="prose">{differences(a, b).map((t) => <li key={t}>{t}</li>)}</ul>}
      <h2>Full spec comparison</h2>
      <p className="small muted">Row leaders mark a lower median asking price or a documented advantage in capacity or codec support.</p>
      <div className={styles.stickyTable}><CompareTable models={specModels} usMedians={usMedians} /></div>
      {(a.confidence === "check" || b.confidence === "check") && (
        <p className="notice small">At least one of these models has specs we have not fully verified against the official manual. Confirm slot counts for the exact machine type before buying.</p>
      )}
      <h2>Which one for which job</h2>
      <ComparisonMarketplace>
        <div className="grid-2">
          {[a, b].map((m) => {
            const uses = useCasesFor(m);
            return (
              <div key={m.slug} className="panel">
                <h3 style={{ marginTop: 0 }}><Link href={`/models/${m.slug}`}>{m.shortName}</Link></h3>
                {uses.length ? <ul className="chips">{uses.map((u) => <li key={u.slug}><Link href={`/best/${u.slug}`}>{u.label}</Link></li>)}</ul> : <p className="small muted">Meets none of our use-case criteria on its own; best as a light single-purpose server.</p>}
                <p className="small">Upgrades: {m.ram.slots}× {m.ram.speedByCpu ? `${m.ram.type} SODIMM, CPU-dependent speed (see table)` : `${m.ram.type}-${m.ram.speedMTs} SODIMM`} ({m.ram.capacityDisagreement ? "HP sources disagree on maximum RAM; see table" : `max ${m.ram.maxOfficialGB} GB official`}), {nvmeStorageLabel(m.storage)}{m.storage.sata25 ? ` + ${m.storage.sata25}× 2.5" SATA` : ""}{m.extraNicOption ? `, ${m.extraNicOption}` : ""}.</p>
                <ComparisonListingLinks model={m} />
                <p className="small" style={{ marginBottom: 0 }}><Link href={`/models/${m.slug}#buying-checks`}>Buying checks</Link></p>
              </div>
            );
          })}
        </div>
      </ComparisonMarketplace>
      <h2>Share this comparison</h2>
      <ShareLinks url={absoluteUrl(`/compare/${c.slug}`)} title={`${c.title}: ${c.question}`} />
      {others.length > 0 && (
        <>
          <h2>Other comparisons</h2>
          <ul>{others.map((o) => <li key={o.slug}><Link href={`/compare/${o.slug}`}>{o.title}</Link>: {o.question}</li>)}</ul>
        </>
      )}
    </>
  );
}
