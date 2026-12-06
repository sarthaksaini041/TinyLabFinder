import type { Metadata } from "next";
import Link from "next/link";
import { GLOSSARY } from "../../data/glossary";
import { Breadcrumbs } from "../../components/Breadcrumbs";

export const metadata: Metadata = {
  title: "Mini PC and homelab glossary",
  description: "Definitions of terms used in mini PC listings and specs, from M.2 and NVMe to Quick Sync, SO-DIMM, Flex IO, vPro and wall-meter idle power.",
  alternates: { canonical: "/glossary" },
};

export default function GlossaryPage() {
  return (
    <>
      <Breadcrumbs items={[{ name: "Glossary", href: "/glossary" }]} />
      <article className="prose">
        <h1>Mini PC and homelab glossary</h1>
        <dl className="faq">{GLOSSARY.map(([id, name, definition, href]) => <div key={id} id={id}>
          <dt>{name}</dt><dd>{definition} <Link href={href}>Read more about {name}</Link>.</dd>
        </div>)}</dl>
      </article>
    </>
  );
}
