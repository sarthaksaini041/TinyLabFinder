import { GUIDES } from "../../../data/guides";
import { PUBLISHED_USE_CASES } from "../../../data/usecases";
import { CATALOG } from "../../../lib/catalog";

export const dynamic = "force-static";

export function GET() {
  return Response.json([
    ...CATALOG.map((model) => ({
      href: `/models/${model.slug}`, title: model.name, kind: "Models",
      keywords: [...model.searchAliases, ...model.cpuList.map((cpu) => cpu.name)].join(" "),
    })),
    ...GUIDES.map((guide) => ({ href: `/guides/${guide.slug}`, title: guide.title, kind: "Guides", keywords: guide.description })),
    ...PUBLISHED_USE_CASES.map((list) => ({ href: `/best/${list.slug}`, title: list.label, kind: "Best for", keywords: list.description })),
  ]);
}
