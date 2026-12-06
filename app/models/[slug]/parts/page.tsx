import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Breadcrumbs } from "../../../../components/Breadcrumbs";
import { EditorialCredit } from "../../../../components/EditorialCredit";
import { BuildList } from "../../../../components/model/BuildList";
import { EDITORIAL_UPDATED } from "../../../../data/usecases";
import { CATALOG, getView, nvmeStorageLabel } from "../../../../lib/catalog";
import { modelVerdict } from "../../../../lib/model-editorial";

type Props = { params: Promise<{ slug: string }> };
export const dynamicParams = false;

export function generateStaticParams() {
  return CATALOG.map(({ slug }) => ({ slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const model = getView((await params).slug);
  if (!model) notFound();
  const title = `${model.name} compatible RAM, SSD and power adapter`;
  const description = `Check ${model.name} memory, NVMe SSDs, SATA fittings and power adapter options against the exact configuration before ordering parts.`;
  return {
    title, description, alternates: { canonical: `/models/${model.slug}/parts` },
    ...(model.confidence === "high" ? {} : { robots: { index: false, follow: true } }),
    openGraph: { title, description, images: ["/opengraph-image"] },
  };
}

export default async function PartsPage({ params }: Props) {
  const model = getView((await params).slug);
  if (!model) notFound();
  const modelPath = `/models/${model.slug}`;
  return (
    <>
      <Breadcrumbs items={[{ name: model.shortName, href: modelPath }, { name: "Compatible parts", href: `${modelPath}/parts` }]} />
      <article className="prose">
        <h1>Compatible parts for the {model.name}</h1>
        <p className="lede">{modelVerdict(model)}</p>
        <EditorialCredit updated={EDITORIAL_UPDATED} />
        <p>{model.name} has {nvmeStorageLabel(model.storage)}. Match the mounting posts as well as the interface, and check the installed drive count before buying a second SSD.</p>
        {model.confidence === "check" && <p className="notice">Confirm the model’s RAM and slot details with the manufacturer and seller before ordering parts.</p>}
        <h2>Memory, storage, networking and power</h2>
        <BuildList m={model} shopping />
        {model.adapterNote && <p>{model.adapterNote.note} <a href={model.adapterNote.sourceUrl}>Manufacturer power adapter specification</a>.</p>}
        {model.storage.sataAssembly && <p><a href={model.storage.sataAssembly.guideUrl}>Manufacturer 2.5-inch drive installation procedure</a></p>}
        {model.pcieNote && <p>{model.pcieNote.note} <a href={model.pcieNote.sourceUrl}>Manufacturer PCIe documentation</a>.</p>}
        <h2>Check the service documentation</h2>
        {model.sources.length > 0 && <ul>{model.sources.map(({ url, label }) => <li key={url}><a href={url}>{label}</a></li>)}</ul>}
        <ul>
          <li><Link href={`${modelPath}#specs`}>{model.shortName} specifications</Link></li>
          <li><Link href={`${modelPath}#buying-checks`}>{model.shortName} buying checklist</Link></li>
          <li><Link href="/guides/mini-pc-ram-upgrade">Check SO-DIMM type and capacity</Link></li>
          <li><Link href="/guides/mini-pc-nvme-ssd-upgrade">Choose an NVMe SSD</Link></li>
          <li><Link href="/guides/used-mini-pc-power-adapters">Match a power adapter</Link></li>
        </ul>
      </article>
    </>
  );
}
