import assert from "node:assert/strict";
import { test } from "node:test";
import { ramPlan, RAM_MODULE_SIZES, RAM_TARGETS, type RamModule } from "../lib/ram-plan";

test("16 GB installed can mean one reusable stick or two sticks that need removal", () => {
  const one = ramPlan([16], 32);
  const two = ramPlan([8, 8], 32);
  assert(!one.satisfied && !two.satisfied);
  assert.deepEqual(one.fewest, { setup: [16, 16], buy: [16], remove: [], total: 32, reuse: 1 });
  assert.equal(one.matched, undefined);
  assert.deepEqual(two.fewest, { setup: [32], buy: [32], remove: [8, 8], total: 32, reuse: 0 });
  assert.deepEqual(two.matched?.buy, [16, 16]);
});

test("already satisfied, empty and mixed existing RAM remain explicit", () => {
  assert.deepEqual(ramPlan([16, 32], 32), { current: 48, satisfied: true });
  const empty = ramPlan([], 64);
  const mixed = ramPlan([16, 32], 64);
  assert(!empty.satisfied && !mixed.satisfied);
  assert.deepEqual(empty.fewest.buy, [32, 32]);
  assert.deepEqual(mixed.fewest.buy, [32]);
  assert.deepEqual(mixed.fewest.remove, [16]);
});

test("an unknown-compatible stick can be explicitly excluded without forcing a purchase", () => {
  const useNew = ramPlan([16, 32], 64, false);
  const reuse = ramPlan([16, 32], 64, true);
  assert(!useNew.satisfied && !reuse.satisfied);
  assert.deepEqual(useNew.fewest, { setup: [32, 32], buy: [32, 32], remove: [16, 32], total: 64, reuse: 0 });
  assert.deepEqual(reuse.fewest.buy, [32]);
  assert.deepEqual(ramPlan([16, 32], 32, false), { current: 48, satisfied: true });
  assert.deepEqual(ramPlan([32, 16], 64, false).fewest?.buy, useNew.fewest.buy);
});

test("all input combinations stick to published configurations and reach the target", () => {
  for (const a of [0, ...RAM_MODULE_SIZES]) for (const b of [0, ...RAM_MODULE_SIZES]) for (const target of RAM_TARGETS) for (const reuse of [true, false]) {
    const modules = [a, b].filter((size): size is RamModule => size > 0);
    const plan = ramPlan(modules, target, reuse);
    if (plan.satisfied) { assert(a + b >= target); continue; }
    for (const option of [plan.fewest, plan.matched]) if (option) {
      assert(option.total >= target && option.total <= 64);
      assert(option.setup.length === 1 || (option.setup.length === 2 && option.setup[0] === option.setup[1]));
      assert.equal(option.setup.length, modules.length - option.remove.length + option.buy.length);
      if (!reuse) { assert.deepEqual(option.remove, modules); assert.equal(option.reuse, 0); assert.deepEqual(option.buy, option.setup); }
      assert(option.buy.length > 0);
    }
  }
});
