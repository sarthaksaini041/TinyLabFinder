import type { Metadata } from "next";
import Link from "next/link";
import { measuredIdle, type ModelView } from "../../../lib/catalog";
import { notFound } from "next/navigation";
import { Breadcrumbs } from "../../../components/Breadcrumbs";
import { EditorialCredit } from "../../../components/EditorialCredit";
import { ListingLinks } from "../../../components/ListingLinks";
import { ModelPhoto } from "../../../components/ModelPhoto";
import { ModelTable, type Col } from "../../../components/ModelTable";
import { PcieShortlist } from "../../../components/PcieShortlist";
import { GUIDES } from "../../../data/guides";
import { BUDGET_USE_CASES, BUYING_GUIDES_UPDATED, MIN_MATCHES, PUBLISHED_USE_CASES, budgetIndexable, budgetMatches, getUseCase, matches, scoreModel } from "../../../data/usecases";
import { USE_CASE_EDITORIAL } from "../../../data/usecase-editorial";
import { isAffiliate } from "../../../lib/listings";
import { itemListLd, serializeJsonLd } from "../../../lib/editorial-seo";
import { isFreshUsPrice, marketDate, usMoney } from "../../../lib/prices/evidence";
import { getAllMarket } from "../../../lib/prices/server";
import styles from "./picks.module.css";

type Props = { params: Promise<{ slug: string }> };
const editionTitle = (title: string) => `${title} (${BUYING_GUIDES_UPDATED.slice(0, 4)})`;
const WORKLOAD_COLUMNS: Record<string, Col[]> = {
  "mini-pcs-with-two-nvme-slots": ["drives", "ram", "threads"],
  "mini-pcs-with-pcie-slot": ["pcie", "network", "drives", "threads"],
  "mini-pcs-that-support-10gbe": ["network", "pcie", "drives", "threads", "ram"],
  "mini-pcs-with-faster-than-gigabit-networking": ["network", "pcie", "drives"],
  "mini-pcs-that-support-64gb-ram": ["ram", "ramType", "drives", "threads", "vpro"],
  "mini-pcs-with-av1-decode": ["media", "drives", "threads"],
  "best-mini-pc-for-plex-4k": ["media", "drives", "threads"],
  "best-mini-pc-for-proxmox": ["threads", "ram", "drives", "pcie", "vpro"],
  "mini-pcs-for-opnsense-router": ["network", "pcie", "threads"],
  "best-budget-mini-pc-home-server": ["gen", "media", "drives", "threads"],
  "mini-pcs-with-intel-vpro-amt": ["vpro", "threads", "drives", "ram"],
  "low-power-mini-pc-home-server": ["idle", "drives"],
};
export const dynamicParams = false;
// Eligibility and visible prices expire at the observation boundary. The stored sample refreshes daily.
export const dynamic = "force-dynamic";

export function generateStaticParams() {
  return [...PUBLISHED_USE_CASES, ...BUDGET_USE_CASES].map((u) => ({ slug: u.slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const budget = BUDGET_USE_CASES.find((b) => b.slug === slug);
  const page = budget ?? getUseCase(slug);
  if (!page) notFound();
  const title = editionTitle(page.title);
  const { description } = page;
  const indexable = !budget || budgetIndexable(budget, (await getAllMarket("EBAY_US")).prices);
  return {
    title,
    description,
    alternates: { canonical: `/best/${slug}` },
    ...(indexable ? {} : { robots: { index: false, follow: true } }),
    openGraph: { title, description, url: `/best/${slug}`, images: ["/opengraph-image"] },
    twitter: { card: "summary_large_image", title, description },
  };
}

export default async function UseCasePage({ params }: Props) {
  const { slug } = await params;
  const useCase = getUseCase(slug);
  const budget = BUDGET_USE_CASES.find((b) => b.slug === slug);
  const page = useCase ?? budget;
  if (!page) notFound();
  const market = await getAllMarket("EBAY_US");
  const list = budget ? budgetMatches(budget.cap, market.prices) : useCase ? matches(useCase) : [];
  const tableColumns = WORKLOAD_COLUMNS[slug] ?? ["threads", "drives", "media"];
  const picks = list.slice(0, MIN_MATCHES);
  const editorial = budget?.editorial ?? USE_CASE_EDITORIAL[slug];
  const why = useCase?.why ?? ((m: ModelView) => `The current median asking price qualifies for this budget. ${m.hevc10 ? "A listed CPU option has 10-bit HEVC hardware decoding." : "Check the installed CPU against your workload."}`);
  const guides = GUIDES.filter((g) => (useCase?.guides ?? ["check-a-used-mini-pc-listing"]).includes(g.slug));
  const related = PUBLISHED_USE_CASES.filter((u) => (useCase?.related ?? ["best-budget-mini-pc-home-server"]).includes(u.slug));
  const indexable = !budget || budgetIndexable(budget, market.prices);
  const budgets = slug === "best-budget-mini-pc-home-server" ? BUDGET_USE_CASES.filter((item) => budgetIndexable(item, market.prices)) : [];
  const pickPrices = picks.map((m) => market.prices[m.slug]).filter((price) => isFreshUsPrice(price));
  const lowestPrice = pickPrices.length === picks.length && picks.length > 1
    ? Math.min(...pickPrices.map((price) => price.median)) : null;
  const title = editionTitle(page.title);
  const ld = itemListLd(`/best/${slug}`, title, page.description, picks);

  return (
    <>
      <Breadcrumbs items={[{ name: "Best for", href: "/best" }, { name: page.label, href: `/best/${slug}` }]} />
      <header className="collection-header">
        <h1>{title}</h1>
        <p className="lede">{picks[0] && <><strong>{picks[0].shortName} is our top pick.</strong> </>}{page.context}</p>
        <EditorialCredit updated={BUYING_GUIDES_UPDATED} />
      </header>
      <article>
        <h2 id="picks">Top picks</h2>
        <p className="small muted">{page.criteria} {list.length} {list.length === 1 ? "model qualifies" : "models qualify"}.</p>
        {budget && picks.length < MIN_MATCHES && <p className="notice">We need recent eBay US prices for at least three models under this cap to recommend a full shortlist. <Link href="/best/best-budget-mini-pc-home-server">See the first home server shortlist</Link>.</p>}
        {picks.length > 0 && isAffiliate() && <p className="small muted">TinyLab Finder may earn a commission if you buy through an eBay link. <Link href="/about#affiliate">How affiliate links work</Link>.</p>}
        {picks.length > 0 && <ol className={styles.picks}>
          {picks.map((m, index) => {
            const image = market.images[m.slug];
            const price = market.prices[m.slug];
            const leadingCriteria = editorial.criteria.filter((criterion) => criterion.fraction(m) > 0
              && picks.every((other) => other.slug === m.slug || criterion.fraction(other) < criterion.fraction(m)));
            const distinction = [...leadingCriteria].sort((a, b) => b.weight - a.weight)[0];
            const isPricePick = isFreshUsPrice(price) && price.median === lowestPrice
              && pickPrices.filter((sample) => sample.median === lowestPrice).length === 1;
            const role = index === 0 ? "Best overall"
              : isPricePick ? "Lowest observed median"
                : distinction ? `Leads on ${distinction.label.toLowerCase()}` : index === 1 ? "Runner-up" : "Third-ranked pick";
            const idle = slug === "low-power-mini-pc-home-server" ? measuredIdle(m, 15) : null;
            return (
              <li key={m.slug} className="panel">
                <ModelPhoto name={m.name} image={image?.imageUrl} listingUrl={image?.listingUrl} />
                {image?.imageUrl.startsWith("https://i.ebayimg.com/") && <p className="small muted">Photo from a representative eBay listing</p>}
                <p className={`small muted ${styles.role}`}>{role}</p>
                <h3>{index + 1}. <Link href={`/models/${m.slug}`}>{m.name}</Link></h3>
                <p className="small"><strong>Why it ranks here.</strong> {why(m)}{idle && <> · <a href={idle.source.url}>Original wall-meter test</a></>}</p>
                <p className="small"><strong>When to pass.</strong> {editorial.skip(m)}</p>
                <p className="small muted">{isFreshUsPrice(price) ? <>
                  {price.max !== undefined && <>{usMoney(price.min)}–{usMoney(price.max)} asking range · </>}
                  {usMoney(price.median)} median · {price.n} eBay US listings · <time dateTime={price.at}>{marketDate(price.at)}</time>
                </> : "Fresh eBay US price unavailable."}</p>
                <div className="btn-row">
                  <Link className="btn" href={`/models/${m.slug}#specs`}>See specs</Link>
                  <ListingLinks model={m} market="EBAY_US" placement="best" disclosure={false} />
                </div>
              </li>
            );
          })}
        </ol>}

        {list.length > 0 && <>
          <h2 id="matching-models">Ranked comparison</h2>
          <ModelTable models={list} cols={[...tableColumns, "price", "why"]} price={(m) => {
            const sample = market.prices[m.slug];
            return isFreshUsPrice(sample) ? <>About {usMoney(sample.median)} median<br /><time dateTime={sample.at}>{marketDate(sample.at)}</time></> : "Awaiting a fresh US sample";
          }} why={(m) => <>{why(m)} · {Math.round(scoreModel(m, editorial.criteria))}/100</>} caption={page.title} />
        </>}
        <h2 id="criteria">How the picks are ranked</h2>
        <p className="prose">We screen for the requirements above, then rank qualifying models by their weighted score. Scores describe listed configurations. Affiliate commissions never change the ranking. Check the installed CPU, RAM and drives before buying.</p>
        <div className="table-scroll" role="region" aria-label="Ranking criteria and points by model" tabIndex={0}>
          <table className="grid-table">
            <thead><tr><th scope="col">Criterion</th><th scope="col">Weight</th><th scope="col">How points are awarded</th>
              {picks.map((m) => <th key={m.slug} scope="col">{m.shortName}</th>)}
            </tr></thead>
            <tbody>{editorial.criteria.map((criterion) => <tr key={criterion.label}><th scope="row">{criterion.label}</th><td>{criterion.weight}%</td><td>{criterion.method}</td>
              {picks.map((m) => <td key={m.slug}>{(criterion.fraction(m) * criterion.weight).toLocaleString("en-US", { maximumFractionDigits: 1 })}</td>)}
            </tr>)}
            {picks.length > 0 && <tr><th scope="row">Total</th><td colSpan={2}>100 possible</td>
              {picks.map((m) => <td key={m.slug}><strong>{scoreModel(m, editorial.criteria).toLocaleString("en-US", { maximumFractionDigits: 1 })}</strong></td>)}
            </tr>}</tbody>
          </table>
        </div>
        {slug === "best-mini-pc-for-plex-4k" && <p><Link href="/guides/jellyfin-direct-play-vs-transcoding">Check whether Jellyfin is converting the video</Link> before buying for 4K. If you run your media server in Proxmox, <Link href="/guides/proxmox-lxc-quick-sync">verify Quick Sync in the container</Link>.</p>}
        {slug === "low-power-mini-pc-home-server" && <p><Link href="/guides/mini-pc-power-consumption#power-cost">Compare electricity costs with your own measurements</Link>.</p>}
        <h2 id="costs">Total cost to get it running</h2>
        <p className="prose">{editorial.costs} Add the price of any missing RAM, SSD and power brick to the unit price. For card upgrades, include the riser, bracket and network card. Part prices are currently unavailable from our price feed.</p>
        {budgets.length > 0 && <ul className="chips" aria-label="Shortlists by asking price">{budgets.map((item) =>
          <li key={item.slug}><Link href={`/best/${item.slug}`}>Used mini PCs {item.label.toLowerCase()}</Link></li>
        )}</ul>}
        <h2 id="risks">What to check before buying</h2>
        <p className="prose">{editorial.risk} <Link href="/guides/check-a-used-mini-pc-listing">Read the listing checklist</Link>.</p>
        <h2 id="alternatives">When to consider a new Intel N100 or N150 system</h2>
        <p className="prose">{editorial.n100} Compare the complete price and warranty of an N150 system as well. For a second seller, check the selection at <a href="https://www.dellrefurbished.com/desktop-computers">Dell Refurbished US</a>. <Link href="/guides/used-mini-pc-vs-n100">Compare a used business mini PC with an N100 build</Link>.</p>
        {slug === "mini-pcs-with-pcie-slot" && <PcieShortlist options={list.map(({ slug, name }) => ({ slug, name }))} />}
        {useCase?.finderQuery && <p><Link href={`/${useCase.finderQuery}`}>Open this filter in the finder →</Link></p>}
        <h2>Related reading</h2>
        <ul>{guides.map((g) => <li key={g.slug}><Link href={`/guides/${g.slug}`}>{g.title}</Link></li>)}
          {related.map((u) => <li key={u.slug}><Link href={`/best/${u.slug}`}>{u.title}</Link></li>)}
        </ul>
      </article>
      {indexable && <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: serializeJsonLd(ld) }} />}
    </>
  );
}
