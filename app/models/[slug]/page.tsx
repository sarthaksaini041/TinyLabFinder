import type { Metadata } from "next";
import { cookies } from "next/headers";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Breadcrumbs } from "../../../components/Breadcrumbs";
import { ListingLinks } from "../../../components/ListingLinks";
import { MediaTable } from "../../../components/MediaTable";
import { SpecSheet } from "../../../components/SpecSheet";
import { CATALOG, alternatives, getView } from "../../../lib/catalog";
import { mediaCheckHref } from "../../../lib/media-deeplink";
import { MEDIA, VERDICT_TEXT } from "../../../lib/media";
import { absoluteUrl } from "../../../lib/site";
import { BRAND_COLLECTIONS } from "../../../data/brands";
import { comparisonsFor } from "../../../data/comparisons";
import { GUIDES } from "../../../data/guides";
import { EDITORIAL_UPDATED, useCasesFor } from "../../../data/usecases";
import { AffiliateDisclosure } from "../../../components/AffiliateDisclosure";
import { BuildList } from "../../../components/model/BuildList";
import { PriceBox } from "../../../components/model/PriceBox";
import { SaveButton } from "../../../components/model/SaveButton";
import { ModelPhoto } from "../../../components/ModelPhoto";
import { getModelMarket } from "../../../lib/prices/server";
import { measuredIdle } from "../../../lib/catalog";
import { modelFaqs } from "../../../lib/faq";
import { EditorialCredit } from "../../../components/EditorialCredit";
import { GlossaryTerm } from "../../../components/GlossaryTerm";
import { InlinePriceAlert } from "../../../components/InlinePriceAlert";
import { aggregateOffer, serializeJsonLd } from "../../../lib/editorial-seo";
import { compactSpecs, modelVerdict } from "../../../lib/model-editorial";
import { isFreshUsPrice, marketDate, usMoney } from "../../../lib/prices/evidence";
import { SESSION_COOKIE } from "../../../lib/auth/session";

type Props = { params: Promise<{ slug: string }> };
const measurementDate = (date: string) => date.length === 4 ? date : marketDate(date);

export function generateStaticParams() {
  return CATALOG.map((m) => ({ slug: m.slug }));
}
export const dynamicParams = false;
// Check offer freshness on each request against the most recent stored daily snapshot.
export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const m = getView((await params).slug);
  if (!m) return {};
  const { image } = await getModelMarket(m.slug, "EBAY_US");
  // Searchers for this model usually need specs and an upgrade check, not a PCIe claim.
  const isOptiPlex3080Micro = m.slug === "dell-optiplex-3080-micro";
  const isM75qGen2 = m.slug === "lenovo-thinkcentre-m75q-gen-2";
  const isM90qGen1 = m.slug === "lenovo-thinkcentre-m90q-gen-1";
  const memoryLimit = m.confidence === "high" ? "official max RAM" : "listed max RAM (verify)";
  const title = isOptiPlex3080Micro
    ? "Dell OptiPlex 3080 Micro Specs & RAM / SSD Upgrades"
    : isM75qGen2 ? "Lenovo ThinkCentre M75q Gen 2 Tiny: RAM & SSD Upgrades"
    : isM90qGen1 ? "Lenovo ThinkCentre M90q Gen 1 Tiny: Dual NVMe & PCIe Riser"
    : `${m.shortName} specs, used price & upgrades: RAM, NVMe, PCIe`;
  const description = isOptiPlex3080Micro
    ? "Check Dell OptiPlex 3080 Micro CPU options, DDR4 RAM upgrades, M.2 NVMe storage and the 2.5-inch bay. See what to check before buying one used."
    : isM75qGen2 ? "Check the M75q Gen 2 Tiny’s 64 GB DDR4 ceiling, single M.2 NVMe slot, Lenovo-listed 2242 and 2280 SSDs, and optional 2.5-inch drive."
    : isM90qGen1 ? "Check the M90q Gen 1 Tiny’s two M.2 NVMe SSD slots, 64 GB DDR4 ceiling, and PCIe riser trade-off before buying one used."
    : m.ram.capacityDisagreement ? `Check ${m.name} SSD sizes, 2.5-inch drive options and HP’s conflicting ${m.ram.maxOfficialGB} GB and ${m.ram.capacityDisagreement.otherGB} GB RAM specifications before buying used.`
    : `${m.name}: ${m.storage.m2Nvme}× M.2 NVMe + ${m.storage.sata25}× 2.5" SATA, ${m.ram.maxOfficialGB} GB ${memoryLimit}, ${m.pcieSlot === "none" ? "no PCIe slot" : "PCIe expansion"}. ${VERDICT_TEXT[m.verdict]}. What to check before buying one used.`;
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
  const hasSession = Boolean((await cookies()).get(SESSION_COOKIE)?.value);
  const { price, image } = await getModelMarket(m.slug, "EBAY_US");
  const currentPrice = isFreshUsPrice(price) ? price : null;
  const offers = aggregateOffer(currentPrice);
  const amended = m.pageUpdated && m.pageUpdated > EDITORIAL_UPDATED ? m.pageUpdated : EDITORIAL_UPDATED;
  const families = m.cpuList.map((c) => c.igpuFamily);
  const modelUrl = absoluteUrl(`/models/${m.slug}`);
  const productId = `${modelUrl}#product`;
  const listingModel = { name: m.name, slug: m.slug };
  const ld = [
    {
      "@context": "https://schema.org",
      "@type": "WebPage",
      name: `${m.name} specifications`,
      url: modelUrl,
      dateModified: amended,
      mainEntity: { "@id": productId },
    },
    {
      "@context": "https://schema.org",
      "@type": "Product",
      "@id": productId,
      url: modelUrl,
      name: m.name,
      brand: { "@type": "Brand", name: m.brand },
      manufacturer: { "@type": "Organization", name: m.brand },
      model: m.shortName,
      category: "Mini PC / small form factor desktop",
      description: m.ram.capacityDisagreement ? `${m.name}: ${m.storage.m2Nvme}× M.2 NVMe. HP sources disagree on maximum RAM.` : `${m.name}: ${m.storage.m2Nvme}× M.2 NVMe, ${m.storage.sata25}× 2.5" SATA, up to ${m.ram.maxOfficialGB} GB ${m.ram.type}${m.confidence === "check" ? " listed; verify capacity" : " (official)"}.`,
      ...(image ? { image: [image.imageUrl] } : {}),
      ...(offers ? { offers } : {}),
    },
  ];

  return (
    <>
      <Breadcrumbs prefetch={false} items={[...(brand ? [{ name: brand.brand, href: `/brands/${brand.slug}` }] : []), { name: m.shortName, href: `/models/${m.slug}` }]} />
      <div className="layout">
        <article>
          <div className="model-hero">
            <ModelPhoto name={m.name} image={image?.imageUrl} listingUrl={image?.listingUrl} size="hero" priority />
            <div>
          <h1>{m.name}</h1>
          <div className="panel model-verdict">
            <p><strong>Good for:</strong> {modelVerdict(m)}</p>
            <p><strong>Skip it if:</strong> {m.storage.m2Nvme < 2 ? "you need two internal NVMe SSDs." : "you need full-size drive bays for a growing hard-drive array."}</p>
            {currentPrice && <p>US median about {usMoney(currentPrice.median)} across {currentPrice.n} listings, checked {marketDate(currentPrice.at)}.</p>}
            {measuredIdle(m) && <p>Measured idle draw: <a href="#power">{measuredIdle(m)?.label} with the reviewed configuration</a>.</p>}
            {m.notes[0] && <p><strong>Buying note:</strong> {m.notes[0]}</p>}
            <a href="#price" className="btn btn--primary">Check prices</a>
          </div>
          <EditorialCredit updated={amended} />
          <p style={{ display: "flex", gap: 12, flexWrap: "wrap", alignItems: "center" }}>
            {hasSession ? <SaveButton slug={m.slug} /> : (
              <Link className="btn" prefetch={false} href={`/login?next=/models/${m.slug}`}>☆ Log in to save</Link>
            )}
            <span className="verdict"><span className={`dot dot--${m.verdict}`} aria-hidden="true" />{VERDICT_TEXT[m.verdict]}</span>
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
              <Link prefetch={false} href="/contact">Know the answer? Send a correction.</Link>
            </p>
          )}

          <nav aria-label="On this page">
            <ul className="chips">
              {[
                ["specs", "Specs"], ["evidence", "Evidence"], ["upgrades", "Upgrades"], ["power", "Power"], ["transcoding", "Transcoding"],
                ["buying-checks", "Buying checklist"], ["alternatives", "Alternatives"], ["faq", "FAQs"],
              ].map(([id, label]) => <li key={id}><a href={`#${id}`}>{label}</a></li>)}
            </ul>
          </nav>
          <section className="panel" aria-labelledby="price">
            <h2 id="price" style={{ marginTop: 0 }}>Used price and listings</h2>
            <PriceBox key={m.slug} slug={m.slug} initial={currentPrice} />
            <ListingLinks model={listingModel} market="EBAY_US" />
            <InlinePriceAlert modelSlug={m.slug} modelName={m.name} />
          </section>

          <h2 id="specs">Specifications</h2>
          <dl className="faq">{compactSpecs(m).map(([label, value]) => <div key={label}>
            <dt>{label === "Idle power" ? <GlossaryTerm term="idle" /> : label}</dt><dd>{value}</dd>
          </div>)}</dl>
          <p className="small">Spec terms <GlossaryTerm term="m2" /> · <GlossaryTerm term="nvme" /> · <GlossaryTerm term="sodimm" />
            {m.pcieSlot !== "none" && <> · <GlossaryTerm term="pcie-riser" /></>}
            {m.vpro === "some-skus" && <> · <GlossaryTerm term="amt" /></>}
          </p>
          <section className="panel" aria-labelledby="evidence">
            <h3 id="evidence" style={{ marginTop: 0 }}>Evidence at a glance</h3>
            <ul className="small">
              <li>{m.confidence === "high" ? "Manufacturer documents support the key specifications." : "Confirm the key specifications for the exact unit before buying."}</li>
              {m.sources.length > 0 && <li>Manufacturer references <ul>{m.sources.map((source) =>
                <li key={source.url}><a href={source.url}>{source.label}</a></li>
              )}</ul></li>}
              <li>{power.length > 0 ? <a href="#power">Sourced power measurements and test configurations</a> : "A wall-meter measurement is unavailable for this model."}</li>
            </ul>
          </section>
          <h3>Full spec sheet</h3>
          <SpecSheet m={m} />
          {m.storage.sataAssembly && (
            <p className="small prose">
              <strong>2.5-inch drive assembly.</strong> {m.storage.sataAssembly.note}{" "}
              <a href={m.storage.sataAssembly.guideUrl}>Dell’s 2.5-inch drive installation guide</a>.
            </p>
          )}

          {m.notes.length > 0 && (
            <>
              <h2>What owners should know</h2>
              <ul className="prose">{m.notes.map((n) => <li key={n}>{n}</li>)}</ul>
            </>
          )}


          <h2 id="power">Power consumption</h2>
          {power.length === 1 && <p className="prose">{power[0].config} Measured idle draw was {measuredIdle(m)?.label}. {power[0].loadW && <>Load draw was {power[0].loadW} W. </>}{power[0].method}. <a href={power[0].source.url}>{power[0].source.label}</a> ({measurementDate(power[0].measuredOn)}). {power[0].via && <a href={power[0].via.url}>{power[0].via.label}</a>}</p>}
          {power.length > 1 ? (
            <div className="table-scroll"><table className="grid-table">
              <thead><tr><th>Idle</th><th>Load</th><th>Configuration</th><th>Method</th><th>Source</th></tr></thead>
              <tbody>{power.map((p) => (
                <tr key={p.source.url + p.config}><td>{p.idleMaxW ? `${p.idleW}–${p.idleMaxW}` : `~${p.idleW}`} W</td><td>{p.loadW ? `${p.loadW} W` : "–"}</td><td>{p.config}</td><td>{p.method} ({measurementDate(p.measuredOn)})</td>
                  <td><a href={p.source.url} rel="nofollow noopener" target="_blank">{p.source.label}</a>{p.via && <span className="small muted"> (cited via <a href={p.via.url} rel="nofollow noopener" target="_blank">{p.via.label}</a>)</span>}</td></tr>
              ))}</tbody>
            </table></div>
          ) : null}
          {power.length > 0 && <p className="small muted">Third-party readings we have not re-measured. Your drives, BIOS power settings and OS change idle draw; see <Link prefetch={false} href="/guides/mini-pc-power-consumption">how to measure it</Link> or <Link prefetch={false} href="/contact">send your own reading</Link>.</p>}
          {power.length ? null : (
            <p className="prose">
              <strong>Not measured yet.</strong> We only publish idle figures with a source, the configuration and the method.
              {measuredIdle(m) ? "" : " If you have measured one at the wall, "}<Link prefetch={false} href="/contact">send us your reading</Link>{" "}
              (CPU, RAM, drives, OS, meter and date). See <Link prefetch={false} href="/guides/mini-pc-power-consumption">how to measure idle power</Link>.
            </p>
          )}

          <h2 id="upgrades">What to buy with it</h2>
          <BuildList m={m} />
          <p><Link prefetch={false} href={`/models/${m.slug}/parts`}>See compatible parts for the {m.shortName}</Link></p>

          <h2 id="proxmox">Running Proxmox</h2>
          <p>Plan guest memory around the fitted RAM and reserve space for backups outside the node. This chassis has {m.storage.m2Nvme} NVMe storage {m.storage.m2Nvme === 1 ? "slot" : "slots"}. <Link prefetch={false} href="/best/best-mini-pc-for-proxmox">Compare Proxmox candidates</Link>.</p>
          <h2 id="transcoding">Plex and Jellyfin transcoding</h2>
          <p className="small">Video terms <GlossaryTerm term="hevc" /> · <GlossaryTerm term="av1" />
            {m.vendor === "Intel" && <> · <GlossaryTerm term="quick-sync" /></>}
          </p>
          <p className="prose">{MEDIA[m.bestIgpu].note} These capabilities depend on the installed processor. Check which CPU a listing actually has.</p>
          <p><Link prefetch={false} href={mediaCheckHref(m.slug)}>Check this model’s hardware decoding and H.264 output</Link></p>
          {new Set(families).size > 1 ? <MediaTable families={families} /> : <p>{MEDIA[m.bestIgpu].label} supports hardware decoding for {Object.entries(MEDIA[m.bestIgpu].decode).filter(([, supported]) => supported).map(([codec]) => ({ h264: "H.264", hevc10: "10-bit HEVC", vp9: "VP9", av1: "AV1" }[codec] ?? codec)).join(", ")}.</p>}
          <p className="small muted">
            Plex needs a Plex Pass for hardware transcoding; Jellyfin does not. More detail in{" "}
            <Link prefetch={false} href="/guides/quick-sync-generations-plex-jellyfin">our Quick Sync generations guide</Link>.
          </p>

          <h2 id="buying-checks">Before you buy one used</h2>
          <ul className="prose">
            <li>Confirm the exact CPU model in the listing photos or System Information screenshot, not just &quot;Core i5&quot;.</li>
            <li id="power-adapter"><strong>Power adapter.</strong> Check that a power adapter of the right wattage is included{m.psuW ? ` (${m.psuW.map((w) => `${w} W`).join(" or ")})` : ""}. Many ex-office units ship without one.</li>
            <li id="bios-password"><strong>BIOS password.</strong> Ask whether the BIOS is unlocked. Ex-corporate machines sometimes keep an admin password.</li>
            {m.storage.sata25 > 0 && !m.storage.sataAssembly && <li>A 2.5&quot; drive needs the caddy and cable, which are often missing when a unit shipped with only an M.2 SSD.</li>}
            {m.pcieSlot !== "none" && <li>Ask whether the PCIe riser and matching bracket are included.</li>}
          </ul>
          <p><Link prefetch={false} href="/guides/check-a-used-mini-pc-listing">Full listing checklist</Link> · <Link prefetch={false} href="/guides/used-mini-pc-bios-password">BIOS locks</Link> · <Link prefetch={false} href="/guides/used-mini-pc-model-numbers">Model numbers</Link> · <Link prefetch={false} href="/guides/used-mini-pc-first-week">First-week checks</Link></p>

          <h2 id="where-to-buy">Find one</h2>
          <ListingLinks model={listingModel} />
          <AffiliateDisclosure />
          <h2 id="faq">Frequently asked questions</h2>
          <dl className="faq">
            {faqs.map((f) => (<div key={f.id} id={f.id}><dt>{f.q}</dt><dd>{f.a}</dd></div>))}
          </dl>

          <details className="model-next"><summary>Related workloads, guides and comparisons ({uses.length + guides.length + related.length})</summary>
          {uses.length > 0 && (
            <>
              <h2>Good for</h2>
              <ul className="chips">{uses.map((u) => <li key={u.slug}><Link prefetch={false} href={`/best/${u.slug}`}>{u.label}</Link></li>)}</ul>
            </>
          )}

          {guides.length > 0 && (
            <>
              <h2>Related guides</h2>
              <ul>{guides.map((g) => <li key={g.slug}><Link prefetch={false} href={`/guides/${g.slug}`}>{g.title}</Link></li>)}</ul>
            </>
          )}

          {related.length > 0 && (
            <>
              <h2>Head-to-head comparisons</h2>
              <ul>{related.map((c) => <li key={c.slug}><Link prefetch={false} href={`/compare/${c.slug}`}>{c.title}</Link></li>)}</ul>
            </>
          )}

          </details>
          <h2 id="alternatives">Similar models to consider</h2>
          <ul className="cards">
            {alts.map((a) => (
              <li key={a.slug} className="card">
                <Link prefetch={false} href={`/models/${a.slug}`} className="card__title">{a.name}</Link>
                <span className="small muted">
                  {a.storage.m2Nvme}× NVMe · {a.ram.capacityDisagreement ? "Verify RAM limit" : `${a.ram.maxOfficialGB} GB max`} · {a.pcieSlot === "none" ? "no PCIe" : "PCIe"} · {VERDICT_TEXT[a.verdict]}
                </span>
              </li>
            ))}
          </ul>
          <p><Link prefetch={false} href={`/compare?m=${[m.slug, ...alts.slice(0, 2).map((a) => a.slug)].join(",")}`}>Compare these side by side →</Link></p>
        </article>
      </div>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: serializeJsonLd(ld) }} />
    </>
  );
}
