import assert from "node:assert/strict";
import { test } from "node:test";
import { getModel } from "../data/models";
import { buildList } from "../lib/build";

test("Dell 3080 and 7080 Micro parts lists use their documented slide-in SATA assemblies", () => {
  for (const slug of ["dell-optiplex-3080-micro", "dell-optiplex-7080-micro"]) {
    const model = getModel(slug)!;
    const part = buildList(model).find((item) => item.id === "sata");
    assert.match(part!.spec, /slide-in caddy/);
    assert.doesNotMatch(part!.spec, /cable/i);
    assert.ok(part!.compatibility.includes(model.storage.sataAssembly!.note));
  }
  const other = buildList(getModel("lenovo-thinkcentre-m920q")!).find((item) => item.id === "sata");
  assert.match(other!.spec, /any required cable or adapter/);
});
