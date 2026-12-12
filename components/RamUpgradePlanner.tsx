"use client";

import { useEffect, useRef, useState } from "react";
import { RAM_MODULE_SIZES, RAM_PLAN_MODELS, RAM_TARGETS, ramPlan, type RamModule } from "../lib/ram-plan";

type Slot = RamModule | 0 | "";
function parseSlot(input: string): Slot {
  return input === "0" ? 0 : RAM_MODULE_SIZES.find((size) => size === Number(input)) ?? "";
}
const quantity = (modules: readonly number[]) => modules.length === 2 && modules[0] === modules[1]
  ? `2 × ${modules[0]} GB`
  : modules.map((size) => `1 × ${size} GB`).join(" + ");

export function RamUpgradePlanner() {
  const [model, setModel] = useState(0);
  const [slots, setSlots] = useState<[Slot, Slot]>(["", ""]);
  const [reuseInstalled, setReuseInstalled] = useState(true);
  const [target, setTarget] = useState<typeof RAM_TARGETS[number]>(32);
  const [leaveFree, setLeaveFree] = useState(false);
  const panel = useRef<HTMLElement>(null);
  // A visitor may already have edited the native controls before hydration.
  useEffect(() => {
    const root = panel.current;
    if (!root) return;
    const value = (key: string) => root.querySelector<HTMLSelectElement>("#ram-plan-" + key)?.value ?? "";
    const modelIndex = Number(value("model"));
    if (RAM_PLAN_MODELS[modelIndex]) setModel(modelIndex);
    const goal = RAM_TARGETS.find(size => size === Number(value("target")));
    if (goal) setTarget(goal);
    setSlots([parseSlot(value("slot-0")), parseSlot(value("slot-1"))]);
    setReuseInstalled(value("reuse") !== "replace");
    setLeaveFree(root.querySelector<HTMLInputElement>("#ram-plan-free")?.checked ?? false);
  }, []);
  const plan = slots.includes("") ? null : ramPlan(slots.filter((value): value is RamModule => typeof value === "number" && value > 0), target, reuseInstalled);
  const selected = RAM_PLAN_MODELS[model];

  return (
    <section ref={panel} className="panel" id="ram-planner" aria-labelledby="ram-planner-title">
      <h2 id="ram-planner-title" style={{ marginTop: 0 }}>Plan a Dell Micro RAM upgrade</h2>
      <p className="small">Enter the size of each installed stick, not just the listing’s total. If a seller only says “16 GB,” ask whether that means one 16 GB stick or two 8 GB sticks.</p>
      <div className="two-col">
        <div className="field">
          <label htmlFor="ram-plan-model">Dell Micro model</label>
          <select id="ram-plan-model" value={model} onChange={(e) => {
            setModel(Number(e.currentTarget.value));
            setSlots(["", ""]);
          }}>
            {RAM_PLAN_MODELS.map(({ label }, i) => <option key={label} value={i}>{label}</option>)}
          </select>
        </div>
        <div className="field">
          <label htmlFor="ram-plan-target">Minimum RAM you want</label>
          <select id="ram-plan-target" value={target} onChange={(e) => {
            const next = RAM_TARGETS.find((n) => n === Number(e.currentTarget.value));
            if (next !== undefined) setTarget(next);
          }}>
            {RAM_TARGETS.map((size) => <option key={size} value={size}>{size} GB</option>)}
          </select>
        </div>
        {slots.map((value, i) => (
          <div className="field" key={i}>
            <label htmlFor={`ram-plan-slot-${i}`}>Slot {i + 1} currently contains</label>
            <select id={`ram-plan-slot-${i}`} value={value} onChange={(e) => {
              const input = e.currentTarget.value;
              const next = parseSlot(input);
              setSlots((prev) => i === 0 ? [next, prev[1]] : [prev[0], next]);
            }}>
              <option value="">Unknown / not checked</option>
              <option value={0}>Empty slot</option>
              {RAM_MODULE_SIZES.map((size) => <option key={size} value={size}>{size} GB stick</option>)}
            </select>
          </div>
        ))}
      </div>
      <div className="field">
        <label htmlFor="ram-plan-reuse">How should the plan use the current RAM?</label>
        <select id="ram-plan-reuse" value={reuseInstalled ? "compatible" : "replace"}
          aria-describedby="ram-plan-reuse-note" onChange={(e) => setReuseInstalled(e.currentTarget.value === "compatible")}>
          <option value="compatible">Reuse a stick if I can confirm a match</option>
          <option value="replace">Use only new sticks if upgrading</option>
        </select>
        <p className="small muted" id="ram-plan-reuse-note">If the seller can’t confirm a part number, compare the cost of new sticks instead of assuming a match.</p>
      </div>
      <label><input id="ram-plan-free" type="checkbox" checked={leaveFree} onChange={(e) => setLeaveFree(e.currentTarget.checked)} /> Also plan for one empty socket after the upgrade</label>
      {leaveFree && <div role="status" aria-label="Free socket plan" className="small">
        {target === 64 ? <p><strong>No one-stick option for 64 GB.</strong> Dell lists two 32 GB sticks; both sockets are needed.</p>
          : slots.includes("") ? <p>Confirm both slots before deciding what to keep or buy for a one-stick setup.</p>
          : (() => {
            const installed = slots.filter((v): v is RamModule => typeof v === "number" && v > 0);
            const keep = installed.filter(v => v >= target).sort((a,b) => a-b)[0];
            const retained = keep && (reuseInstalled || installed.length === 1) ? keep : undefined;
            const remove = [...installed];
            if (retained) remove.splice(remove.indexOf(retained), 1);
            return <p><strong>One socket free:</strong> {retained ? `Keep one ${retained} GB stick. No purchase needed.` : `Buy one ${target} GB stick.`} {remove.length ? `Remove ${quantity(remove)}.` : "No sticks to remove."} Final capacity: {retained ?? target} GB. One socket stays available for later; a matched pair may offer more memory bandwidth.</p>;
          })()}
      </div>}
      <div role="status" className="small">
        {!plan ? <p>Confirm both slots to see an upgrade plan.</p> : plan.satisfied ?
          <p><strong>No extra RAM needed:</strong> {plan.current} GB installed already meets your {target} GB goal.</p> :
          <>
            <p>Currently installed: {plan.current} GB. Options based on capacity alone:</p>
            <ul>
              {([["Fewest sticks to buy", plan.fewest], ["Two-stick alternative", plan.matched]] as const).map(([label, option]) =>
                option && <li key={label}><strong>{label}:</strong> {quantity(option.setup)} ({option.total} GB).
                  Buy {quantity(option.buy)}. {option.reuse > 0 ? `Keep ${option.reuse} existing stick${option.reuse === 1 ? "" : "s"} only if compatible with the new RAM. ` : ""}{option.remove.length ? `Remove ${quantity(option.remove)}.` : "No sticks to remove."}
                </li>
              )}
            </ul>
          </>}
      </div>
      <p className="small muted">Uses <a href={selected.source}>Dell’s listed configurations for the {selected.label}</a>, not every possible mixed-size setup. Verify DDR4 SODIMM type, speed for your CPU, and the module part numbers. Matching capacity alone does not guarantee compatibility. Fewer sticks is not necessarily cheaper.</p>
    </section>
  );
}
