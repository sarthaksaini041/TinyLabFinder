import assert from "node:assert/strict";
import test from "node:test";
import { copyDeadline, diagnoseNic, duration, planNic } from "../lib/nic-plan";
test("unchanged peer, higher path and equal/unequal disk ceilings", () => {
  assert.deepEqual(planNic("100", 1, 2.5, 1, ""), { oldRate:125,newRate:125,oldSeconds:800,newSeconds:800,storageKnown:false });
  assert.equal(planNic("100",1,2.5,10,"")?.newSeconds,320);
  assert.equal(planNic("100",1,2.5,10,"100")?.newSeconds,1000);
  assert.equal(planNic("100",1,2.5,10,"200")?.newSeconds,500);
  assert.equal(planNic("0,001",10,1,10,"")?.newSeconds,0.008);
  for(const invalid of ["0","-1","1e3","999999","1.0001","NaN"]) {
    assert.equal(planNic(invalid,1,2.5,10,""),null); assert.equal(planNic("100",1,2.5,10,invalid),null);
  }
  assert.equal(planNic("1",3,2.5,10,""),null);
  assert.equal(duration(800),"13 min 20 sec"); assert.equal(duration(320),"5 min 20 sec");
  assert.equal(duration(59.9),"1 min"); assert.equal(duration(0.05),"under 1 sec");
});

test("exact whole seconds and legitimate fractional seconds round correctly", () => {
  assert.equal(planNic("16.1", 1, 2.5, 2.5, "100")?.oldSeconds, 161);
  assert.equal(duration(planNic("16.100", 1, 2.5, 2.5, "100")!.newSeconds), "2 min 41 sec");
  assert.equal(duration(planNic("16.101", 1, 2.5, 2.5, "100")!.newSeconds), "2 min 42 sec");
  assert.equal(duration(planNic("4.025", 0.1, 0.1, 0.1, "")!.oldSeconds), "5 min 22 sec");
});

test("ambiguous grouped amounts never become silently smaller transfer estimates", () => {
  for (const value of ["1,000", " 10,500 ", "100,001", "1,000,000"]) {
    assert.equal(planNic(value, 1, 2.5, 1, ""), null);
    assert.equal(planNic("100", 1, 2.5, 1, value), null);
  }
  for (const [size, seconds] of [["1000", 8000], ["1.000", 8], ["0,001", 0.008], ["1,5", 12], ["1000,001", 8000.008]] as const) {
    assert.equal(planNic(size, 1, 2.5, 1, "")?.oldSeconds, seconds);
  }
});

test("fractions without a leading zero work for both inputs", () => {
  assert.equal(planNic(".5", 1, 2.5, 1, "")?.oldSeconds, 4);
  assert.equal(planNic(",5", 1, 2.5, 1, ".5")?.newSeconds, 1000);
  for (const bad of [".", ",", ".0001", ",000", ",1,2"]) assert.equal(planNic(bad, 1, 2.5, 1, ""), null);
});

test("diagnosis keeps all ties and selects the smallest sufficient listed port", () => {
  assert.deepEqual(diagnoseNic(2.5, 2.5, "312.5"), {
    links: ["mini PC port", "switch or peer", "slower drive"], ceiling: 312.5, minimumPort: 2.5,
  });
  assert.deepEqual(diagnoseNic(2.5, 1, ""), { links: ["switch or peer"], ceiling: null, minimumPort: null });
  assert.equal(diagnoseNic(1, 10, "125.001")?.minimumPort, 2.5);
  assert.equal(diagnoseNic(10, 10, "125")?.minimumPort, 1);
  assert.equal(diagnoseNic(1, 10, "1,000"), null);
});

test("deadline checks both external limits before recommending a port", () => {
  assert.deepEqual(copyDeadline("100", "10", 1, "100"), {
    required: 166.667, port: 2.5, limits: ["switch or peer", "slower drive"], unknown: false, tight: false,
  });
  assert.deepEqual(copyDeadline("100","10",2.5,"100")?.limits, ["slower drive"]);
  assert.equal(copyDeadline("100", "10", 2.5, "")?.unknown, true);
  assert.equal(copyDeadline("100000", "1", 10, "100000")?.port, null);
  assert.equal(copyDeadline("100000","99999",10,"100000")?.port, 1);
});
test("deadline thresholds use exact amounts without rounding in a faster or slower port", () => {
  assert.equal(copyDeadline("75","10",2.5,"200")?.tight, true);
  assert.equal(copyDeadline("75","10",2.5,"200")?.port, 1);
  assert.equal(copyDeadline("75.001","10",2.5,"200")?.port, 2.5);
  assert.equal(copyDeadline("75.001","10",2.5,"200")?.required, 125.002);
  assert.deepEqual(copyDeadline("75","10",2.5,"124.999")?.limits, ["slower drive"]);
  assert.equal(copyDeadline("7.5","10",0.1,"12.5")?.port, 0.1);
  for (const v of ["", "0", "1.5", "1,000", "-1", "100000"]) assert.equal(copyDeadline("100",v,1,""), null);
  assert.equal(copyDeadline("1,000","1",1,""), null);
  assert.equal(copyDeadline("100","1",1,"1,000"), null);
});
