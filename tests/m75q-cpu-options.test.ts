import assert from "node:assert/strict";
import { test } from "node:test";
import { CATALOG, getView } from "../lib/catalog";
import { buildList } from "../lib/build";
import { modelFaqs } from "../lib/faq";

test("M75q Gen 2 documents confirmed Ryzen PRO 5000 examples separately from modeled media capabilities", () => {
  const model = getView("lenovo-thinkcentre-m75q-gen-2")!;
  assert.deepEqual(model.additionalCpuOptions, [
    { name: "Ryzen 5 PRO 5650GE", cores: 6, threads: 12 },
    { name: "Ryzen 7 PRO 5750GE", cores: 8, threads: 16 },
  ]);
  assert.deepEqual(model.cpuList.map((cpu) => cpu.id), ["r5-4650ge", "r7-4750ge"]);
  assert.equal(model.bestIgpu, "amd-vcn2");
  assert.equal(model.storage.m2Nvme, 1);
  assert.equal(model.ram.maxOfficialGB, 64);
  assert(model.sources.some(({ url }) => url.includes("ThinkCentre_M75q_Gen_2_Spec.html")));
  assert.equal(CATALOG.filter((entry) => entry.additionalCpuOptions?.length).length, 1);
});

test("Lenovo PSREF rates are processor-dependent on the kit and FAQ", () => {
  const model = getView("lenovo-thinkcentre-m75q-gen-2")!;
  assert.match(buildList(model).find((item) => item.id === "ram")!.spec, /2 × 32 GB.*2666, 2933 or 3200 MT\/s depending on the processor/);
  assert.match(modelFaqs(model)[0].a, /Lenovo lists 2666, 2933 or 3200 MT\/s depending on the processor/);
  assert.match(modelFaqs(getView("dell-optiplex-7080-micro")!)[0].a, /Dell lists 2666 MT\/s/);
});
