import assert from "node:assert/strict";
import { test } from "node:test";
import { getUseCase, matches } from "../data/usecases";
import { getView, hasInternalSecondEthernet, onlyGraphicsExpansionDocumented } from "../lib/catalog";
import { DEFAULT_ANSWERS, recommend } from "../lib/quiz";
import { buildList } from "../lib/build";

test("a Dell graphics connector remains a physical PCIe option, not a second internal Ethernet path", () => {
  const dell = getView("dell-optiplex-7080-micro")!;
  assert.equal(dell.pcieSlot, "gpu-option");
  assert.equal(hasInternalSecondEthernet(dell), false);
  assert.equal(onlyGraphicsExpansionDocumented(dell), true);
  assert.equal(onlyGraphicsExpansionDocumented(getView("lenovo-thinkcentre-m920x")!), false);
  const pcie = getUseCase("mini-pcs-with-pcie-slot")!;
  assert.ok(matches(pcie).some((m) => m.slug === dell.slug));
  assert.match(pcie.why(dell), /graphics option.*Ethernet not documented/i);
  const nic = buildList(dell).find((part) => part.id === "nic");
  assert.match(nic!.label, /USB/);
  assert.match(nic!.compatibility, /not verified/);
});

test("documented Lenovo paths, including the dGPU-capable M920x, stay in the chooser and router list", () => {
  const good = ["lenovo-thinkcentre-m920x", "lenovo-thinkcentre-m90q-gen-1"];
  const dell = "dell-optiplex-7080-micro";
  const sets = [
    matches(getUseCase("mini-pcs-for-opnsense-router")!).map((m) => m.slug),
    recommend({ ...DEFAULT_ANSWERS, use: "router" }).matches.map(({ model }) => model.slug),
    recommend({ ...DEFAULT_ANSWERS, network: "second-port" }).matches.map(({ model }) => model.slug),
  ];
  for (const set of sets) {
    assert.ok(good.every((slug) => set.includes(slug)));
    assert.ok(!set.includes(dell));
  }
});
