import assert from "node:assert/strict";
import { test } from "node:test";
import { getUseCase, matches } from "../data/usecases";
import { getView, hasInternalSecondEthernet, hasLan, onlyGraphicsExpansionDocumented } from "../lib/catalog";
import { DEFAULT_ANSWERS, recommend } from "../lib/quiz";
import { buildList, itemLink } from "../lib/build";

test("Dell optional Ethernet is documented on select 7080 Micro units, not a 10GbE promise", () => {
  const dell = getView("dell-optiplex-7080-micro")!;
  assert.equal(dell.pcieSlot, "gpu-option");
  assert.equal(hasInternalSecondEthernet(dell), true);
  assert.equal(onlyGraphicsExpansionDocumented(dell), false);
  assert.equal(hasLan(dell, "2.5GbE"), true);
  assert.equal(hasLan(dell, "10GbE"), false);
  assert.match(dell.internalNicNote!.specUrl, /optiplex7080_micro_specs\/add-in-cards/);
  assert.match(dell.internalNicNote!.serviceUrl, /optiplex7080_micro_sm\/installing-the-network-interface-card/);
  assert.match(dell.internalNicNote!.checks, /rear photo.*riser\/bracket/);
  const part = buildList(dell).find((x) => x.id === "nic")!;
  assert.match(part.spec, /select configurations/);
  assert.equal(itemLink(part), null);
});

test("router, second-port quiz, and physical PCIe lists retain Dell and documented Lenovo but not 3080", () => {
  const dell = "dell-optiplex-7080-micro", lower = "dell-optiplex-3080-micro";
  const lenovo = ["lenovo-thinkcentre-m920x", "lenovo-thinkcentre-m90q-gen-1"];
  for (const models of [
    matches(getUseCase("mini-pcs-for-opnsense-router")!).map((m) => m.slug),
    matches(getUseCase("mini-pcs-with-pcie-slot")!).map((m) => m.slug),
    recommend({ ...DEFAULT_ANSWERS, use: "router" }).matches.map((m) => m.model.slug),
    recommend({ ...DEFAULT_ANSWERS, network: "second-port" }).matches.map((m) => m.model.slug),
  ]) {
    assert.ok([dell, ...lenovo].every((slug) => models.includes(slug)));
    assert.ok(!models.includes(lower));
  }
  assert.ok(matches(getUseCase("mini-pcs-with-faster-than-gigabit-networking")!).some((m) => m.slug === dell));
  assert.ok(!matches(getUseCase("mini-pcs-that-support-10gbe")!).some((m) => m.slug === dell));
});
