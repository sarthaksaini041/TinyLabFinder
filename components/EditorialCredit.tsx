import Link from "next/link";
import { editorialAuthor, editorialReviewer } from "../lib/editorial-seo";
import { marketDate } from "../lib/prices/evidence";
import { SITE } from "../lib/site";

export function EditorialCredit({ updated, published }: { updated: string; published?: string }) {
  return (
    <p className="small muted">
      By <Link href={editorialAuthor?.path ?? "/about"}>{editorialAuthor?.name ?? SITE.name}</Link>
      {editorialReviewer && <> · Reviewed by <Link href={editorialReviewer.path}>{editorialReviewer.name}</Link></>}
      {published && <> · Published <time dateTime={published}>{marketDate(published)}</time></>}
      {" · "}Updated <time dateTime={updated}>{marketDate(updated)}</time>
      {" · "}<Link href="/about#methodology">Editorial methodology</Link>
    </p>
  );
}
