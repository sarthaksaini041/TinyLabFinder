"use client";

import { useEffect, useRef, useState } from "react";
import { memoryFields, memoryKeys, planMemory, type Plan } from "../lib/vm-plan";

const empty: Plan = { host: "", reserve: "", existing: "", each: "", count: "" };
const format = new Intl.NumberFormat("en").format;

export function VmPlan() {
  const [values, setValues] = useState(empty);
  const form = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const initial = { ...empty };
    for (const key of memoryKeys) initial[key] = form.current?.querySelector<HTMLInputElement>("#vm-" + key)?.value ?? "";
    setValues(initial);
  }, []);
  const plan = planMemory(values);
  return (
    <section id="vm-plan" className="panel" aria-labelledby="vm-title">
      <h3 id="vm-title">How much RAM do I need for Proxmox guests?</h3>
      <p className="small">Leave installed RAM blank to size a purchase, or enter it to check how many more guests fit on one node without overcommitting memory. Count each guest at its planned maximum. One GiB is 1,024 MiB.</p>
      <p className="small"><a href="https://www.proxmox.com/en/products/proxmox-virtual-environment/requirements">Proxmox recommends</a> at least 2 GB for the OS and services alone, plus guest memory. The check reads 2 GB literally (1,908 MiB rounded up). This floor does not guarantee enough working memory. Allow extra for ZFS or Ceph (roughly 1 GB per TB used). Include that allowance and your own safety margin in the reserve.</p>
      <div ref={form} className="two-col">
        {memoryKeys.map(key => {
          const invalid = plan.kind === "invalid" && plan.invalid.includes(key);
          return <div className="field" key={key}>
            <label htmlFor={"vm-" + key}>{memoryFields[key]}</label>
            <input id={"vm-" + key} type="text" inputMode="numeric" autoComplete="off"
              value={values[key]} aria-invalid={invalid} aria-describedby={invalid ? "vm-result" : undefined}
              onChange={e => setValues({ ...values, [key]: e.currentTarget.value })} />
          </div>;
        })}
      </div>
      <p role="status" id="vm-result" className="small">
        {plan.kind === "invalid" ? "Use positive whole numbers up to 7 digits without separators. Only other guests can be zero." :
          plan.kind === "incomplete" ? "Enter the reserve, existing guest total, memory per new guest and guest count." :
          plan.belowMinimum ? "Your reserve is below the recommended 2 GB host floor. Increase it before planning guests." :
          plan.kind === "size" ?
            <><strong>Budget: {format(plan.required)} MiB. Round up to {format(plan.minGiB)} GiB for whole-GiB comparisons.</strong><br />
              {plan.example ?
                <>Of 8, 16, 32 and 64 GiB, the smallest example that covers this budget is {plan.example} GiB ({format(plan.example * 1024 - plan.required)} MiB left).</> :
                "None of the 8, 16, 32 or 64 GiB examples covers this budget."}
              {" "}Check installed memory and the exact model’s supported capacity before buying.</> :
          <><strong>{format(Math.abs(plan.remaining))} MiB {plan.remaining < 0 ? "short" : "left"} after the planned allocation.</strong><br />
            Total including reserve: {format(plan.required)} MiB. Maximum new guests of this size by RAM alone: {format(plan.capacity)}.</>}
      </p>
      <p className="small muted">Zero left means no spare RAM beyond your reserve. This does not check CPU, I/O, firmware limits or actual workload performance.</p>
      <button className="btn" type="button" onClick={() => {
        setValues(empty);
        form.current?.querySelector<HTMLInputElement>("#vm-host")?.focus();
      }}>Clear RAM plan</button>
    </section>
  );
}
