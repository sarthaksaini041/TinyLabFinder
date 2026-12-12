import test from "node:test";
import assert from "node:assert/strict";
import { fullRecordingDays, recordingBitrateBudget, recordingHeadroom, recordingStorage } from "../lib/recording-storage";

test("continuous stream uses decimal megabits, binary GiB only for alternate display", () => {
  assert.equal(recordingStorage("1","1")?.totalGB,10.8);
  assert.equal(recordingStorage("8","7")?.totalGB,604.8);
  assert.equal(recordingStorage("0.001","1")?.totalGB,0.0108);
  assert.equal(recordingStorage("1","1")?.totalGiB,10800000000 / 2 ** 30);
  assert.equal(recordingStorage("10000","3650")?.totalGB,394200000);
});
test("missing or invalid inputs never invent a retention estimate", () => {
  for (const r of ["","0","-1","10000.001","1.0001","1,000","NaN","Infinity","1e1"]) assert.equal(recordingStorage(r,"1"),null);
  for (const d of ["","0","1.5","3651","Infinity"]) assert.equal(recordingStorage("8",d),null);
});

test("inverse floors only complete days at the modeled constant rate", () => {
  for (const [space, days] of [["0",0],["10.799",0],["10.8",1],["1,000",null],["21.599",1],["21.600",2],["",null],["1000000.001",null],["-1",null]] as const) assert.equal(fullRecordingDays("1",space),days);
  assert.equal(fullRecordingDays("", "10"),null);
});

test("fixed recording space yields a whole kb/s budget, not a rounded-up setting", () => {
  assert.deepEqual(recordingBitrateBudget("604.8", "7", "4"), {combined:8000, each:2000, count:4, days:7, zeroSpace:false});
  assert.equal(recordingBitrateBudget("604.799", "7", "4")?.each,1999);
  assert.equal(recordingBitrateBudget("604.799", "7", "4")?.combined,7999);
  assert.equal(recordingBitrateBudget("0.001","1","1")?.each,0);
  assert.equal(recordingBitrateBudget("0.001","1","1")?.zeroSpace,false);
  assert.equal(recordingBitrateBudget("0","1","1")?.zeroSpace,true);
  assert.equal(recordingBitrateBudget("1000000","1","1")?.combined,92592592);
});
test("bitrate budget distinguishes unknown space and rejects partial days and invalid counts", () => {
  for (const value of ["", "-1", "1000000.001", "0.0001", "1,000"]) assert.equal(recordingBitrateBudget(value,"7","4"),null);
  for (const value of ["", "0", "1.2", "3651"]) assert.equal(recordingBitrateBudget("604.8",value,"4"),null);
  for (const value of ["", "0", "1.5", "-1", "1000", "1e1"]) assert.equal(recordingBitrateBudget("604.8","7",value),null);
});

test("cleanup hour is separate from retention, with exact boundary and unknown space", () => {
  assert.deepEqual(recordingHeadroom("8","7","604.8"), {hourGB:3.6, targetGB:608.4, balanceGB:-3.6});
  assert.equal(recordingHeadroom("8","7","608.4")?.balanceGB,0);
  assert.equal(recordingHeadroom("8","7","608.399")?.balanceGB,-0.001);
  assert.equal(recordingHeadroom("8","7","608.401")?.balanceGB,0.001);
  assert.equal(recordingHeadroom("8","7","0")?.balanceGB,-608.4);
  assert.equal(recordingHeadroom("8","7","")?.balanceGB,null);
  assert.equal(recordingHeadroom("8","7","1,000")?.balanceGB,null);
  assert.equal(recordingHeadroom("10000","3650","")?.targetGB,394204500);
  assert.equal(recordingHeadroom("8","1.1",""),null);
  assert.equal(recordingHeadroom("","7",""),null);
});

test("leading decimals work for recording rate and available space without grouping", () => {
  assert.equal(recordingStorage(" .5 ","1")?.totalGB,5.4);
  assert.equal(fullRecordingDays(".001",".5"),46);
  assert.equal(recordingHeadroom(".001","1",".5")?.balanceGB,0.48875);
  assert.equal(recordingBitrateBudget(".5","1","2")?.each,23);
  for (const v of [".","..5",".0001","1,000","-.5"]) {
    assert.equal(recordingStorage(v,"1"),null);
    assert.equal(fullRecordingDays("1",v),null);
  }
});
