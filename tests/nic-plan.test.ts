import assert from "node:assert/strict";
import test from "node:test";
import { duration, planNic } from "../lib/nic-plan";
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
