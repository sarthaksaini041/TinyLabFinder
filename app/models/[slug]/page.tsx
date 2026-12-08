import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Breadcrumbs } from "../../../components/Breadcrumbs";
import { ListingLinks } from "../../../components/ListingLinks";
import { MediaTable } from "../../../components/MediaTable";
import { SpecSheet } from "../../../components/SpecSheet";
import { CATALOG, alternatives, getView, onlyGraphicsExpansionDocumented } from "../../../lib/catalog";
import { mediaCheckHref } from "../../../lib/media-deeplink";
import { MEDIA, VERDICT_TEXT } from "../../../lib/media";
import { SITE, absoluteUrl } from "../../../lib/site";
import { BRAND_COLLECTIONS } from "../../../data/brands";
import { HP_705_G4_MINI } from "../../../data/models";
import { comparisonsFor } from "../../../data/comparisons";
import { GUIDES } from "../../../data/guides";
import { useCasesFor } from "../../../data/usecases";
import { AffiliateDisclosure } from "../../../components/AffiliateDisclosure";
import { BuildList } from "../../../components/model/BuildList";
import { PriceBox } from "../../../components/model/PriceBox";
import { SaveButton } from "../../../components/model/SaveButton";
import { ModelPhoto } from "../../../components/ModelPhoto";
import { getModelMarket } from "../../../lib/prices/server";
import { measuredIdle } from "../../../lib/catalog";
import { modelFaqs } from "../../../lib/faq";

type Props = { params: Promise<{ slug: string }> };

export function generateStaticParams() {
  return CATALOG.map((m) => ({ slug: m.slug }));
}
export const dynamicParams = false;
// Re-render every 6 hours so the photo and price in the HTML follow the daily eBay sync.
export const revalidate = 21600;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const m = getView((await params).slug);
  if (!m) return {};
  const { image } = await getModelMarket(m.slug);
  // Searchers for this model usually need specs and an upgrade check, not a PCIe claim.
  const isOptiPlex3080Micro = m.slug === "dell-optiplex-3080-micro";
  const isM75qGen2 = m.slug === "lenovo-thinkcentre-m75q-gen-2";
  const isM90qGen1 = m.slug === "lenovo-thinkcentre-m90q-gen-1";
  const isHp705G4 = m.slug === HP_705_G4_MINI;
  const title = isOptiPlex3080Micro
    ? "Dell OptiPlex 3080 Micro Specs & RAM / SSD Upgrades"
    : isM75qGen2 ? "Lenovo ThinkCentre M75q Gen 2 Tiny: RAM & SSD Upgrades"
    : isM90qGen1 ? "Lenovo ThinkCentre M90q Gen 1 Tiny: Dual NVMe & PCIe Riser"
    : isHp705G4 ? "HP EliteDesk 705 G4 Mini: RAM, Storage and Used Buying Guide"
    : `${m.shortName} specs, used price & upgrades: RAM, NVMe, PCIe`;
  const description = isOptiPlex3080Micro
    ? "Check Dell OptiPlex 3080 Micro CPU options, DDR4 RAM upgrades, M.2 NVMe storage and the 2.5-inch bay. See what to check before buying one used."
    : isM75qGen2 ? "Check the M75q Gen 2 Tiny’s Ryzen PRO 4000 and 5000 options, 64 GB DDR4 ceiling, and Lenovo-listed 2242 and 2280 SSD sizes for its single M.2 slot."
    : isM90qGen1 ? "Check the M90q Gen 1 Tiny’s two M.2 NVMe SSD slots, 64 GB DDR4 ceiling, and PCIe riser trade-off before buying one used."
    : isHp705G4 ? "Check the HP 705 G4 Mini’s AMD processor options, 32 GB DDR4 limit, SSD and SATA cage, and which adapter the exact configuration needs."
    : m.ram.capacityDisagreement ? `Check ${m.name} SSD sizes, 2.5-inch drive options and HP’s conflicting ${m.ram.maxOfficialGB} GB and ${m.ram.capacityDisagreement.otherGB} GB RAM specifications before buying used.`
    : `${m.name}: ${m.storage.m2Nvme}× M.2 NVMe + ${m.storage.sata25}× 2.5" SATA, ${m.ram.maxOfficialGB} GB official max RAM, ${m.pcieSlot === "none" ? "no PCIe slot" : "PCIe expansion"}. ${VERDICT_TEXT[m.verdict]}. What to check before buying one used.`;
  return {
    title,
    description,
    alternates: { canonical: `/models/${m.slug}` },
    openGraph: { title, description, url: `/models/${m.slug}`, images: image ? [{ url: image.imageUrl, alt: `${m.name}` }, "/opengraph-image"] : ["/opengraph-image"] },
    twitter: { card: "summary_large_image", title, description },
  };
}

export default async function ModelPage({ params }: Props) {
  const m = getView((await params).slug);
  if (!m) notFound();
  const brand = BRAND_COLLECTIONS.find((collection) => collection.brand === m.brand);
  const alts = alternatives(m);
  const related = comparisonsFor(m.slug);
  const uses = useCasesFor(m);
  const faqs = modelFaqs(m);
  const guides = GUIDES.filter((g) => g.models?.(m));
  const power = m.power ?? [];
  const isHp705G4 = m.slug === HP_705_G4_MINI;
  const { price, image } = await getModelMarket(m.slug);
  const money = (v: number, c: string) => new Intl.NumberFormat("en-US", { style: "currency", currency: c, maximumFractionDigits: 0 }).format(v);
  const families = m.cpuList.map((c) => c.igpuFamily);
  const ld = [
    {
      "@context": "https://schema.org",
      "@type": "WebPage",
      name: `${m.name} specifications`,
      url: absoluteUrl(`/models/${m.slug}`),
      dateModified: m.pageUpdated ?? SITE.dataUpdated,
      about: { "@type": "Thing", name: m.name, manufacturer: { "@type": "Organization", name: m.brand } },
    },
    ...(price ? [{
      "@context": "https://schema.org",
      "@type": "Product",
      name: m.name,
      brand: { "@type": "Brand", name: m.brand },
      category: "Mini PC / small form factor desktop",
      description: isHp705G4 ? `${m.name}: 1 M.2 NVMe slot; 2.5-inch SATA bay only on supported configurations; 32 GB official DDR4 maximum.` : m.ram.capacityDisagreement ? `${m.name}: ${m.storage.m2Nvme}× M.2 NVMe. HP sources disagree on maximum RAM.` : `${m.name}: ${m.storage.m2Nvme}× M.2 NVMe, ${m.storage.sata25}× 2.5" SATA, up to ${m.ram.maxOfficialGB} GB ${m.ram.type} (official).`,
      ...(image ? { image: [image.imageUrl] } : {}),
      offers: { "@type": "AggregateOffer", priceCurrency: price.currency, lowPrice: price.min, offerCount: price.n, availability: "https://schema.org/InStock", itemCondition: "https://schema.org/UsedCondition" },
    }] : []),
    {
      "@context": "https://schema.org",
      "@type": "FAQPage",
      mainEntity: faqs.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })),
    },
  ];

  return (
    <>
      <Breadcrumbs items={[...(brand ? [{ name: brand.brand, href: `/brands/${brand.slug}` }] : []), { name: m.shortName, href: `/models/${m.slug}` }]} />
      <div className="layout">
        <article>
          <div className="model-hero">
            <ModelPhoto name={m.name} image={image?.imageUrl} listingUrl={image?.listingUrl} size="hero" priority />
            <div>
          <h1>{m.name}</h1>
          <p className="lede">
            A {m.released} {m.family} {m.chipset ? `on the ${m.chipset} chipset ` : ""}with {m.storage.m2Nvme} M.2 NVMe{" "}
            {m.storage.m2Nvme === 1 ? "slot" : "slots"}, {m.storage.sata25} 2.5&quot; {m.storage.sataConfigNote ? "bay on supported configurations" : "bay"}{m.ram.capacityDisagreement ? ". HP’s published RAM limits disagree; check the exact unit." : ` and up to ${m.ram.maxOfficialGB} GB of RAM (official).`}{" "}
            {isHp705G4 ? "Some factory graphics configurations replace the SATA cage. Verify the exact used unit." : m.internalNicNote ? "Dell lists optional Ethernet and graphics configurations; verify the exact used unit." : onlyGraphicsExpansionDocumented(m) ? "Dell documents a graphics-card option; other PCIe cards are not verified." : m.pcieSlot !== "none" ? "It can take a PCIe card, which is rare in this size." : m.extraNicOption ? "It has a vendor slot for a second network port." : "It has no internal expansion slot."}
          </p>
          <p style={{ display: "flex", gap: 12, flexWrap: "wrap", alignItems: "center" }}>
            <SaveButton slug={m.slug} />
            <span className="verdict"><span className={`dot dot--${m.verdict}`} aria-hidden="true" />{isHp705G4 ? "Media support depends on the exact CPU" : VERDICT_TEXT[m.verdict]}</span>
            {m.confidence === "high" ? (
              <span className="badge badge--high">Specs widely confirmed</span>
            ) : (
              <span className="badge badge--check">Verify specs before buying</span>
            )}
          </p>
            </div>
          </div>
          {m.confidence === "check" && (
            <p className="notice small">
              We could not confirm every field on this page from an official {m.brand} document. Treat slot counts and
              RAM limits as a starting point and confirm them for the exact machine type in a listing.{" "}
              <Link href="/contact">Know the answer? Send a correction.</Link>
            </p>
          )}

          <h2>Used price</h2>
          <PriceBox slug={m.slug} initial={price} />
          {price && (
            <p className="prose small muted" style={{ marginTop: 0 }}>
              Used {m.shortName} units on eBay US currently start at {money(price.min, price.currency)}, and the typical asking price is about{" "}
              {money(price.median, price.currency)} across {price.n} fixed-price listings. The spread mostly reflects the CPU fitted
              {isHp705G4 ? "(check whether it is AMD PRO A-series or Ryzen)" : `(${m.cpuList.map((c) => c.name.replace("Core ", "")).join(", ")})`}, RAM and SSD included, and whether a power adapter is in the box.
            </p>
          )}

          <h2>Specifications</h2>
          <SpecSheet m={m} />
          {m.storage.sataAssembly && (
            <p className="small prose">
              <strong>2.5-inch drive assembly.</strong> {m.storage.sataAssembly.note}{" "}
              <a href={m.storage.sataAssembly.guideUrl}>Dell’s 2.5-inch drive installation guide</a>.
            </p>
          )}
          {m.sources.length > 0 && (
            <p className="small muted">
              Checked against:{" "}
              {m.sources.map((src, i) => (
                <span key={src.url}>{i > 0 && ", "}<a href={src.url} rel="nofollow noopener" target="_blank">{src.label}</a></span>
              ))}
              . Official limits can be lower than what owners report working.
            </p>
          )}

          {m.notes.length > 0 && (
            <>
              <h2>What owners should know</h2>
              <ul className="prose">{m.notes.map((n) => <li key={n}>{n}</li>)}</ul>
            </>
          )}


          <h2>Power consumption</h2>
          {power.length ? (
            <div className="table-scroll"><table className="grid-table">
              <thead><tr><th>Idle</th><th>Load</th><th>Configuration</th><th>Method</th><th>Source</th></tr></thead>
              <tbody>{power.map((p) => (
                <tr key={p.source.url + p.config}><td>{p.idleMaxW ? `${p.idleW}–${p.idleMaxW}` : `~${p.idleW}`} W</td><td>{p.loadW ? `${p.loadW} W` : "–"}</td><td>{p.config}</td><td>{p.method} ({p.measuredOn})</td>
                  <td><a href={p.source.url} rel="nofollow noopener" target="_blank">{p.source.label}</a>{p.via && <span className="small muted"> (cited via <a href={p.via.url} rel="nofollow noopener" target="_blank">{p.via.label}</a>)</span>}</td></tr>
              ))}</tbody>
            </table></div>
          ) : null}
          {power.length > 0 && <p className="small muted">Third-party readings we have not re-measured. Your drives, BIOS power settings and OS change idle draw; see <Link href="/guides/mini-pc-power-consumption">how to measure it</Link> or <Link href="/contact">send your own reading</Link>.</p>}
          {power.length ? null : (
            <p className="prose">
              <strong>Not measured yet.</strong> We only publish idle figures with a source, the configuration and the method.
              {measuredIdle(m) ? "" : " If you have measured one at the wall, "}<Link href="/contact">send us your reading</Link>{" "}
              (CPU, RAM, drives, OS, meter and date). See <Link href="/guides/mini-pc-power-consumption">how to measure idle power</Link>.
            </p>
          )}

          <h2>What to buy with it</h2>
          <BuildList m={m} />

          <h2>Plex and Jellyfin transcoding</h2>
          <p className="prose">{MEDIA[m.bestIgpu].note} {isHp705G4 ? "The table covers the Ryzen 5 PRO 2400GE only, not the AMD PRO A-series APUs or optional discrete Radeon RX 560. Check which CPU a listing actually has." : "The table covers the graphics families in our CPU catalog, not every configuration sold. Check the exact CPU in a listing."} {m.additionalCpuOptions?.length ? "We list some other processor options above but do not provide codec results for them here." : null}</p>
          <p><Link href={mediaCheckHref(m.slug)}>Check this model’s hardware decoding and H.264 output</Link></p>
          <MediaTable families={families} />
          <p className="small muted">
            Plex needs a Plex Pass for hardware transcoding; Jellyfin does not. More detail in{" "}
            <Link href="/guides/quick-sync-generations-plex-jellyfin">our Quick Sync generations guide</Link>.
          </p>

          <h2 id="buying-checks">Before you buy one used</h2>
          <ul className="prose">
            <li>{isHp705G4 ? "Confirm the full AMD processor model and HP product number from the seller." : <>Confirm the exact CPU model in the listing photos or System Information screenshot, not just &quot;Core i5&quot;.</>}</li>
            {isHp705G4 ? <li>{m.adapterNote?.note}</li> : <li>Check that a power adapter of the right wattage is included{m.psuW ? ` (${m.psuW.map((w) => `${w} W`).join(" or ")})` : ""}. Many ex-office units ship without one.</li>}
            <li>Ask whether the BIOS is unlocked. Ex-corporate machines sometimes keep an admin password.</li>
            {m.storage.sata25 > 0 && !m.storage.sataAssembly && <li>{isHp705G4 ? m.storage.sataConfigNote : <>A 2.5&quot; drive needs the caddy and cable, which are often missing when a unit shipped with only an M.2 SSD.</>}</li>}
            {m.pcieSlot !== "none" && <li>The PCIe riser is usually not included. Budget for it separately.</li>}
          </ul>
          <p><Link href="/guides/check-a-used-mini-pc-listing">Full listing checklist →</Link></p>

          <h2 id="where-to-buy">Find one</h2>
          <ListingLinks model={m} />
          <AffiliateDisclosure />
          <p>
            <Link className="btn btn--primary" href={`/alerts?model=${m.slug}`}>Email me when one is listed under my price</Link>
          </p>

          <h2>Frequently asked questions</h2>
          <dl className="faq">
            {faqs.map((f) => (<div key={f.q}><dt>{f.q}</dt><dd>{f.a}</dd></div>))}
          </dl>

          {uses.length > 0 && (
            <>
              <h2>Good for</h2>
              <ul className="chips">{uses.map((u) => <li key={u.slug}><Link href={`/best/${u.slug}`}>{u.label}</Link></li>)}</ul>
            </>
          )}

          {guides.length > 0 && (
            <>
              <h2>Related guides</h2>
              <ul>{guides.map((g) => <li key={g.slug}><Link href={`/guides/${g.slug}`}>{g.title}</Link></li>)}</ul>
            </>
          )}

          {related.length > 0 && (
            <>
              <h2>Head-to-head comparisons</h2>
              <ul>{related.map((c) => <li key={c.slug}><Link href={`/compare/${c.slug}`}>{c.title}</Link></li>)}</ul>
            </>
          )}

          <h2>Similar models to consider</h2>
          <ul className="cards">
            {alts.map((a) => (
              <li key={a.slug} className="card">
                <Link href={`/models/${a.slug}`} className="card__title">{a.name}</Link>
                <span className="small muted">
                  {a.storage.m2Nvme}× NVMe · {a.ram.capacityDisagreement ? "Verify RAM limit" : `${a.ram.maxOfficialGB} GB max`} · {a.pcieSlot === "none" ? "no PCIe" : "PCIe"} · {VERDICT_TEXT[a.verdict]}
                </span>
              </li>
            ))}
          </ul>
          <p><Link href={`/compare?m=${[m.slug, ...alts.slice(0, 2).map((a) => a.slug)].join(",")}`}>Compare these side by side →</Link></p>
        </article>
      </div>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ld) }} />
    </>
  );
}
