import type { Model } from "../../data/models";
import { amazonEnabled } from "../../lib/affiliate/amazon";
import { buildList, itemLink } from "../../lib/build";
import { TrackedAffiliateLink } from "../TrackedAffiliateLink";

/** "What to buy with it": compatible parts derived from the spec data. No prices shown. */
export function BuildList({ m, shopping = false }: { m: Model; shopping?: boolean }) {
  const items = buildList(m);
  const affiliate = shopping && amazonEnabled();
  return (
    <>
      <ul className="build-list">
        {items.map((it) => {
          const href = affiliate ? itemLink(it) : null;
          return (
            <li key={it.id} className="build-list__item">
              <div>
                <strong>{it.label}</strong>{it.optional && <span className="small muted"> · optional</span>}
                <div className="small">{it.spec}</div>
                <div className="small muted">{it.compatibility}</div>
              </div>
              {href && <TrackedAffiliateLink href={href} model={m.slug} label={`Find ${it.label} on Amazon`}>Find on Amazon ↗</TrackedAffiliateLink>}
            </li>
          );
        })}
      </ul>
      <p className="small muted">
        We list the spec to look for rather than a price, because part prices change daily and we only show prices from a live source.
        {affiliate && " As an Amazon Associate we earn from qualifying purchases."}
      </p>
    </>
  );
}
