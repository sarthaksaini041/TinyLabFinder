import type { Metadata } from "next";
import Link from "next/link";
import { measuredIdle } from "../../../lib/catalog";
import { notFound } from "next/navigation";
import { Breadcrumbs } from "../../../components/Breadcrumbs";
import { ModelTable } from "../../../components/ModelTable";
import { PcieShortlist } from "../../../components/PcieShortlist";
import { GUIDES } from "../../../data/guides";
import { PUBLISHED_USE_CASES, getUseCase, matches } from "../../../data/usecases";
import { SITE, absoluteUrl } from "../../../lib/site";

type Props = { params: Promise<{ slug: string }> };
export const dynamicParams = false;
export function generateStaticParams() {
  return PUBLISHED_USE_CASES.map((u) => ({ slug: u.slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const u = getUseCase((await params).slug);
  if (!u) return {};
  return {
    title: u.title,
    description: u.description,
    alternates: { canonical: `/best/${u.slug}` },
    openGraph: { title: u.title, description: u.description, url: `/best/${u.slug}`, images: ["/opengraph-image"] },
    twitter: { card: "summary_large_image", title: u.title, description: u.description },
  };
}

export default async function UseCasePage({ params }: Props) {
  const u = getUseCase((await params).slug);
  if (!u) notFound();
  const list = matches(u);
  const guides = u.guides.map((g) => GUIDES.find((x) => x.slug === g)).filter((g): g is NonNullable<typeof g> => Boolean(g));
  const related = u.related.map((r) => PUBLISHED_USE_CASES.find((x) => x.slug === r)).filter((r): r is NonNullable<typeof r> => Boolean(r));
  const ld = {
    "@context": "https://schema.org",
    "@type": "ItemList",
    name: u.title,
    description: u.description,
    url: absoluteUrl(`/best/${u.slug}`),
    numberOfItems: list.length,
    itemListElement: list.map((m, i) => ({ "@type": "ListItem", position: i + 1, url: absoluteUrl(`/models/${m.slug}`), name: m.name })),
  };
  return (
    <>
      <Breadcrumbs items={[{ name: "Best for", href: "/best" }, { name: u.label, href: `/best/${u.slug}` }]} />
      <div className="layout">
        <article>
          <h1>{u.title}</h1>
          <p className="lede">{u.context}</p>
          <p className="notice small"><strong>Criteria:</strong> {u.criteria} {list.length} of our models match. Data last reviewed {SITE.dataUpdated}.</p>
          {u.slug === "best-mini-pc-for-plex-4k" && (
            <p className="small">Before buying for 4K, <Link href="/guides/jellyfin-direct-play-vs-transcoding">check whether Jellyfin is converting the video</Link>. Direct Play, a container remux, or audio-only conversion does not require hardware video transcoding. <Link href="/guides/quick-sync-generations-plex-jellyfin#media-check">Check your CPU’s hardware decode and H.264 encode support</Link>.</p>
          )}
          {u.slug === "mini-pcs-with-intel-vpro-amt" && (
            <p className="small"><strong>Buying a ThinkCentre M920q for AMT?</strong> <a href="https://psref.lenovo.com/syspool/Sys/PDF/ThinkCentre/ThinkCentre_M920_Tiny/ThinkCentre_M920_Tiny_Spec.html">Lenovo lists M920 Tiny configurations with AMT 12.0 and others without it</a>. Ask for the exact machine type and model, then check its System Management entry before paying more. The similarly named <a href="https://psref.lenovo.com/syspool/Sys/PDF/ThinkCentre/ThinkCentre_M720_Tiny/ThinkCentre_M720_Tiny_Spec.html">M720 Tiny is listed as non-vPro</a>.</p>
          )}
          {u.slug === "low-power-mini-pc-home-server" && (
            <p className="small">Planning a purchase? <Link href="/guides/mini-pc-power-consumption#power-cost">Compare electricity costs using your own measurements</Link>.</p>
          )}
          <ModelTable models={list} cols={["released", "gen", "why"]} why={u.slug === "low-power-mini-pc-home-server" ? (m) => {
            const reading = measuredIdle(m, 15);
            return reading ? <>{reading.label} idle · {reading.config} · <a href={reading.source.url} aria-label={`Original wall-meter test for ${m.name}`}>Original test</a></> : "No qualifying measurement";
          } : u.why} caption={u.title} />
          {u.slug === "mini-pcs-with-pcie-slot" && (
            <>
              <p className="small" id="m90q-optional-rear-ports"><strong>Need an extra rear port and a network card?</strong> On the <Link href="/models/lenovo-thinkcentre-m90q-gen-1">ThinkCentre M90q Gen 1</Link>, <a href="https://psref.lenovo.com/syspool/Sys/PDF/ThinkCentre/ThinkCentre_M90q/ThinkCentre_M90q_Spec.PDF#page=5">Lenovo lists the PCIe card and optional rear ports as alternatives</a>. Don&apos;t count on keeping an optional second HDMI, DisplayPort or serial module with the card installed. That doesn&apos;t apply to the standard rear HDMI and DisplayPort. Check the exact unit&apos;s rear photos before buying.</p>
              <PcieShortlist options={list.map(({ slug, name }) => ({ slug, name }))} />
            </>
          )}
          {u.finderQuery && <p><Link href={`/${u.finderQuery}`}>Open this filter in the finder →</Link></p>}
          {guides.length > 0 && (
            <>
              <h2>Guides</h2>
              <ul>{guides.map((g) => <li key={g.slug}><Link href={`/guides/${g.slug}`}>{g.title}</Link></li>)}</ul>
            </>
          )}
          {related.length > 0 && (
            <>
              <h2>Related lists</h2>
              <ul>{related.map((r) => <li key={r.slug}><Link href={`/best/${r.slug}`}>{r.title}</Link></li>)}</ul>
            </>
          )}
          <p className="small muted">Something wrong or missing? <Link href="/contact">Send a correction</Link>. Lists are built from each model&apos;s documented specs; models marked &quot;verify&quot; have fields we could not confirm from an official document.</p>
        </article>
      </div>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ld) }} />
    </>
  );
}
