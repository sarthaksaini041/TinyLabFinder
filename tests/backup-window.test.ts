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
