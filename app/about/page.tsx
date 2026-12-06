import type { Metadata } from "next";
import Link from "next/link";
import { Breadcrumbs } from "../../components/Breadcrumbs";
import { MODELS } from "../../data/models";
import { EDITORIAL_UPDATED, MIN_MATCHES } from "../../data/usecases";
import { COMPARISON_MIN_DIFFERENCES, COMPARISON_MIN_PRICE_DELTA } from "../../lib/comparison-evidence";
import { PRICE_FRESH_HOURS } from "../../lib/prices/config";
import { EditorialCredit } from "../../components/EditorialCredit";
import { editorialAuthor, editorialReviewer } from "../../lib/editorial-seo";
import { SITE } from "../../lib/site";

export const metadata: Metadata = {
  title: "About and methodology",
  description: `How ${SITE.name} collects and checks mini PC specifications, what the confidence labels mean, and how the site makes money.`,
  alternates: { canonical: "/about" },
};

export default function About() {
  const high = MODELS.filter((m) => m.confidence === "high").length;
  return (
    <div className="prose">
      <Breadcrumbs items={[{ name: "About", href: "/about" }]} />
      <h1>About &amp; methodology</h1>
      <p>
        {SITE.name} exists because the same questions come up every day in home-server communities: which used office
        mini PC has two NVMe slots, which one takes a PCIe card, which generation transcodes 4K, and whether a listing is a
        fair price. The answers are scattered across manuals, reviews and forum threads, and listing titles are often wrong.
      </p>
      <EditorialCredit updated={EDITORIAL_UPDATED} />
      <p><Link href="/glossary">Browse the hardware glossary</Link></p>
      <h2 id="editorial-team">Editorial credit</h2>
      <p>TinyLab Finder publishes the catalog and guides. Corrections and manufacturer sources can be sent through the <Link href="/contact">contact page</Link>.</p>
      {([["Author", editorialAuthor], ["Reviewer", editorialReviewer]] as const).map(([role, profile]) => profile && (
        <section key={role} id={profile.path.split("#")[1]}>
          <h3>{profile.name} · {role}</h3>
          <p>{profile.bio}</p>
          {profile.hardwareRun.length > 0 && <ul aria-label="Hardware experience">{profile.hardwareRun.map((hardware) => <li key={hardware}>{hardware}</li>)}</ul>}
          {profile.links.length > 0 && <ul aria-label={`Links for ${profile.name}`}>{profile.links.map(({ label, url }) => <li key={url}><a href={url}>{label}</a></li>)}</ul>}
        </section>
      ))}
      <h2 id="methodology">Editorial methodology</h2>
      <h3 id="spec-sources">Specifications and evidence</h3>
      <p>We start with Lenovo PSREF and hardware manuals, Dell setup and service manuals, and HP QuickSpecs and service guides. Each model links to the sources used. A high-confidence entry has manufacturer support for key fields. A verify label calls for additional checking. If two official documents disagree, we show the conflicting figures and ask buyers to verify the exact unit.</p>
      <p>Common CPU options are indexed separately from the chassis. An option in the catalog may differ from the CPU in a used listing. Owner reports of expansion or memory compatibility stay labeled with their provenance. The stated memory and codec capabilities describe the hardware and configuration documented on the page.</p>
      <h3 id="ranking">How recommendations are ranked</h3>
      <p>Every shortlist applies an eligibility filter, then compares the matches with its published score out of 100. Weights depend on the stated use case. The score captures listed capabilities and evidence rather than runtime performance. Each page shows the weights and the points earned by its shortlist. Where scores tie, the list uses the stated secondary ordering and then the model slug for a stable order.</p>
      <p>Use-case lists need independent buying guidance and at least {MIN_MATCHES} qualifying models. Under-budget pages also need at least {MIN_MATCHES} fresh eBay US medians under the stated cap. A head-to-head qualifies for indexing when it has an original editorial verdict or at least {COMPARISON_MIN_DIFFERENCES} meaningful spec differences and a fresh US median gap of at least ${COMPARISON_MIN_PRICE_DELTA}.</p>
      <h3 id="prices">Asking price samples</h3>
      <p>We use active fixed-price eBay Browse listings from used categories, excluding likely parts and incomplete units and filtering unusually low observations. A snapshot needs at least three eligible listings. We use prices for current recommendations and US structured data for up to {PRICE_FRESH_HOURS} hours after observation. Market samples are refreshed daily when the integration is available.</p>
      <p>The range and median describe observed asking prices. Seller configurations differ, and shipping, tax and missing parts can change the checkout total. If a sample ages out or is unavailable, we show marketplace searches and omit the affected structured offer or price comparison.</p>
      <h3 id="power">Measured power</h3>
      <p>We publish figures with a cited configuration, method and source date. Wall-meter tests depend on the hardware, operating environment and workload. Start with the source closest to your build, then measure your own unit for an electricity estimate.</p>
      <p>Manufacturer documentation supports the key figures on {high} of {MODELS.length} catalog entries.</p>
      <h2 id="affiliate">How the site is funded</h2>
      <p>
        Display advertising and affiliate links can earn TinyLab Finder a commission. Scores and eligibility rules use the published criteria regardless of whether an affiliate program is enabled. Ads are labeled and affiliate links carry a disclosure.
      </p>
      <p><Link href="/contact">Send a correction</Link> with the exact model number and a supporting manual or measurement.</p>
    </div>
  );
}
