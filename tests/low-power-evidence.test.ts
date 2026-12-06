import assert from "node:assert/strict";
import { test } from "node:test";
import { getUseCase, matches } from "../data/usecases";
import { getView, measuredIdle } from "../lib/catalog";

test("low-power rows each use a qualifying observation’s matching source and hardware context", () => {
  const picks = matches(getUseCase("low-power-mini-pc-home-server")!);
  assert.equal(picks.length, 11);
  for (const m of picks) {
    const r = measuredIdle(m, 15)!;
    assert.ok(m.power!.some((x) => (x.idleMaxW ?? x.idleW) <= 15 && x.config === r.config && x.source.url === r.source.url));
    assert.match(r.source.url, /^https:\/\/www\.servethehome\.com\/[^/]+\/[34]\/$/);
  }
  const m = getView("lenovo-thinkcentre-m920q")!;
  assert.match(measuredIdle(m, 15)!.config, /quad-core CPU but does not name the processor/);
  const r = m.power![0];
  const twoRuns = { ...m, power: [{ ...r, idleW: 8, idleMaxW: 20, config: "nonqualifying", source: { ...r.source, url: "https://example.invalid" } }, r] };
  assert.equal(measuredIdle(twoRuns)!.config, "nonqualifying");
  assert.equal(measuredIdle(twoRuns, 15)!.source.url, r.source.url);
  assert.match(measuredIdle(getView("lenovo-thinkcentre-m720q")!, 15)!.config, /^Dual-core Pentium Gold G5400T$/);
});
