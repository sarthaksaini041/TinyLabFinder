import assert from "node:assert/strict";
import { test } from "node:test";
import { getView } from "../lib/catalog";
import { mediaHardwarePath } from "../lib/media-check";

test("two CPUs in the same model can differ on 10-bit HEVC", () => {
  const model = getView("hp-elitedesk-800-g3-mini")!;
  const old = model.cpuList.find((cpu) => cpu.name.includes("6500T"))!;
  const newer = model.cpuList.find((cpu) => cpu.name.includes("7500T"))!;
  assert.equal(mediaHardwarePath(old.igpuFamily, "hevc10").sourceDecode, false);
  assert.equal(mediaHardwarePath(newer.igpuFamily, "hevc10").sourceDecode, true);
  assert.equal(mediaHardwarePath(old.igpuFamily, "h264").sourceDecode, true);
});

test("AV1 decode is independent of H.264 output encoding", () => {
  assert.deepEqual(mediaHardwarePath("intel-xe", "av1"), {
    engine: "Intel Quick Sync (Xe, 11th–13th gen)", sourceDecode: true, h264Encode: true,
  });
  assert.equal(mediaHardwarePath("intel-gen9.5", "av1").sourceDecode, false);
  assert.equal(mediaHardwarePath("intel-gen9.5", "av1").h264Encode, true);
  assert.equal(mediaHardwarePath("amd-vcn2", "hevc10").sourceDecode, true);
});
