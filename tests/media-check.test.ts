import assert from "node:assert/strict";
import { test } from "node:test";
import { getView } from "../lib/catalog";
import { mediaHardwarePath, SOURCE_CODECS } from "../lib/media-check";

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

test("the checker exposes 8-bit HEVC independently of Main 10", () => {
  assert.ok(SOURCE_CODECS.some(choice => choice.value === "hevc8"));
  const main = mediaHardwarePath("intel-gen9", "hevc8");
  assert.equal(main.sourceDecode, true);
  assert.equal(main.h264Encode, true);
  assert.equal(mediaHardwarePath("intel-gen9", "hevc10").sourceDecode, false);
  assert.equal(mediaHardwarePath("intel-gen9.5", "hevc8").sourceDecode, true);
  assert.equal(mediaHardwarePath("amd-vcn1", "hevc8").sourceDecode, true);
});
