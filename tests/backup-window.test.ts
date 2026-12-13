import test from "node:test";
import assert from "node:assert/strict";
import { backupWindow, backupInputErrors } from "../lib/backup-window";
import { estimateMirror, minimumMirrorGB } from "../lib/nas-mirror";
test("measured window boundaries distinguish sustained rates, floors and missing data", () => {
  assert.deepEqual(backupWindow("360","60","100"),{required:100,validRate:true,elapsed:3600,fits:true});
  assert.deepEqual(backupWindow("360.001","60","100"),{required:100.001,validRate:true,elapsed:3601,fits:false});
  assert.deepEqual(backupWindow("360","60",""),{required:100,validRate:true,elapsed:null,fits:null});
  assert.equal(backupWindow("0.001","10080","0.001")?.required,0.001);
  for (const v of ["0","","1,000","0.0001","1000000.001"]) assert.equal(backupWindow(v,"1",""),null);
  for (const v of ["0","10081","1.1",""]) assert.equal(backupWindow("1",v,""),null);
  for (const v of ["0","1,000","100000.001"]) assert.equal(backupWindow("1","60",v)?.validRate,false);
});
test("only the optional forward mirror target accepts known zero", () => {
  assert.equal(estimateMirror("1","2","0.000")?.marginTB,1);
  assert.equal(estimateMirror("1","2","")?.marginTB,null);
  assert.equal(estimateMirror("0","2","0"),null);
  assert.equal(estimateMirror("1","0","0"),null);
  assert.equal(minimumMirrorGB("0","10"),null);
});

test("backup errors identify each invalid field independently of missing inputs", () => {
  assert.deepEqual(backupInputErrors("1", "10081", ""), [false, true, false]);
  assert.deepEqual(backupInputErrors("1000000.001", "", "0"), [true, false, true]);
  assert.deepEqual(backupInputErrors("1000000", "10080", "100000"), [false, false, false]);
});

import { recoveryDrill } from "../lib/backup-window";

test("recovery drill counts preparation and verification independently of transfer", () => {
  const exact = recoveryDrill("90", "50", "10", "40");
  assert.deepEqual(exact, { kind: "ready", invalid: [false, false, false, false],
    restoreSeconds: 1800, totalSeconds: 2400, spareSeconds: 0, fractional: false, required: 50 });
  const late = recoveryDrill("90.001", "50", "10", "40");
  assert.equal(late.spareSeconds, -1);
  assert.equal(late.required, 50.001);
  assert.equal(recoveryDrill("90", "50", "0", "40").spareSeconds, 600);
  assert.equal(recoveryDrill("90", "50", "40", "40").required, null);
  assert.equal(recoveryDrill("90", "50", "41", "40").required, null);
  assert.equal(recoveryDrill("1000000", "0.001", "10080", "10080").restoreSeconds, 1e12);
});

test("recovery drill distinguishes a measured zero overhead from missing or invalid values", () => {
  assert.equal(recoveryDrill("1", "1", "", "5").kind, "incomplete");
  assert.equal(recoveryDrill("1", "1", "0", "5").kind, "ready");
  assert.deepEqual(recoveryDrill("1,000", "0", "10081", "0").invalid, [true, true, true, true]);
  assert.deepEqual(recoveryDrill("0.001", "100000", "1.1", "10080").invalid, [false, false, true, false]);
  assert.equal(recoveryDrill("0.001", "100000", "0", "10080").restoreSeconds, 1);
});

import { backupCapacityMB } from "../lib/backup-window";

test("reverse backup window floors to whole decimal MB without assuming a speed or time", () => {
  assert.equal(backupCapacityMB("30","50"), 90000);
  assert.equal(backupCapacityMB("1","1.999"), 119);
  assert.equal(backupWindow("0.119","1","1.999")?.fits,true);
  assert.equal(backupWindow("0.120","1","1.999")?.fits,false);
  assert.equal(backupCapacityMB("1","0.001"), 0);
  assert.equal(backupCapacityMB("10080","100000"), 60480000000);
  for(const v of ["", "0", "1,000", "-1", "1e3"]) {
    assert.equal(backupCapacityMB(v,"50"), null);
    assert.equal(backupCapacityMB("30",v), null);
  }
});

test("backup and restore accept leading decimals and reject grouping", () => {
  assert.deepEqual(backupInputErrors(".001","1",",5"),[false,false,false]);
  assert.equal(backupWindow(".5","1","8,5")?.fits,true);
  assert.equal(recoveryDrill(",5",".5","0","17").restoreSeconds,1000);
  for(const v of ["1,000","1,234.5","1,2,3",".","0.0001","1 000"]) {
    assert.deepEqual(backupInputErrors(v,"1",v),[true,false,true]);
    assert.deepEqual(recoveryDrill(v,v,"0","1").invalid,[true,true,false,false]);
  }
});

test("size a restore without inventing a measured speed or predicting downtime", () => {
  assert.deepEqual(recoveryDrill("90", "", "10", "40"), {
    kind: "size", invalid: [false, false, false, false], required: 50, transferMinutes: 30,
  });
  assert.equal(recoveryDrill("90.001", " ", "10", "40").required, 50.001);
  assert.equal(recoveryDrill("90", "", "40", "40").required, null);
  assert.equal(recoveryDrill("90", "", "41", "40").transferMinutes, 0);
  for (const rate of ["0", "1,000", "-1", "1e3", "100000.001"])
    assert.equal(recoveryDrill("90", rate, "10", "40").kind, "incomplete");
  assert.equal(recoveryDrill("90", "", "", "40").kind, "incomplete");
  assert.equal(recoveryDrill("90", "", "10081", "40").kind, "incomplete");
});
test("a rounded-up restore second is not an exact deadline tie", () => {
  for (const [size, spare, fractional] of [["2.999", 0, true], ["3", 0, false], ["3.001", -1, true],
      ["3.05", -1, false], ["2.94", 1, true]] as const) {
    const result = recoveryDrill(size, "50", "2", "3");
    assert.equal(result.kind, "ready");
    assert.equal(result.spareSeconds, spare);
    assert.equal(result.fractional, fractional);
  }
});
