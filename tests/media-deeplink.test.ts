import assert from "node:assert/strict";
import { test } from "node:test";
import { mediaCheckHref, mediaModelFromSearch } from "../lib/media-deeplink";

test("the model handoff targets the checker and only accepts one known model", () => {
  const known = { slug: "dell-optiplex-3080-micro", cpus: ["i3-10100t", "i5-10500t"] };
  assert.equal(mediaCheckHref(known.slug), "/guides/quick-sync-generations-plex-jellyfin?model=dell-optiplex-3080-micro#media-check");
  assert.equal(mediaModelFromSearch(new URLSearchParams("model="+known.slug+"&cpu=ignore"), [known]), known);
  for (const q of ["", "model=invalid", "model=", "model="+known.slug+"&model="+known.slug]) {
    assert.equal(mediaModelFromSearch(new URLSearchParams(q), [known]), undefined);
  }
});
