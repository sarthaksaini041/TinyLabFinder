"use client";

import Link from "next/link";
import { useState } from "react";
import { estimateMirror } from "../lib/nas-mirror";

const format = new Intl.NumberFormat("en", { maximumFractionDigits: 3 });
const fields = [["first", "First drive (TB)"], ["second", "Second drive (TB)"], ["target", "Data to store (TB, optional)"]] as const;
const defaults = { first: "2", second: "2", target: "" };

export function NasMirror() {
  const [values, setValues] = useState(defaults);
  const result = estimateMirror(values.first, values.second, values.target);
  return (
    <section id="nas-mirror" className="panel" aria-labelledby="nas-mirror-title">
      <h2 id="nas-mirror-title" style={{ marginTop: 0 }}>Estimate a two-drive SSD mirror</h2>
      <p className="small">Use the capacities printed on the drives (decimal TB). Count only the two drives dedicated to data, not the boot drive.</p>
      <div className="two-col">
        {fields.map(([key, label]) => (
          <div className="field" key={key}>
            <label htmlFor={`nas-${key}`}>{label}</label>
            <input id={`nas-${key}`} type="text" inputMode="decimal" value={values[key]}
              maxLength={7} aria-describedby="nas-mirror-range"
              onChange={(event) => {
                const value = event.currentTarget.value.replace(",", ".");
                setValues((current) => ({ ...current, [key]: value }));
              }} />
          </div>
        ))}
      </div>
      <p id="nas-mirror-range" className="small muted">Enter 0.001 to 100 TB, with up to three decimal places.</p>
      <div role="status" className="small">
        {result ? (
          <>
            <p><strong>{format.format(result.tb)} TB ({format.format(result.tib)} TiB)</strong> before filesystem overhead.</p>
            {result.unusedTB > 0 && <p>{format.format(result.unusedTB)} TB on the larger drive cannot be used in this mirror.</p>}
            {result.marginTB !== null && <p>{result.marginTB < 0
              ? `Too small: short by ${format.format(-result.marginTB)} TB even before overhead.`
              : result.marginTB === 0 ? "No: the data would fill the theoretical capacity, leaving no room for overhead."
              : `${format.format(result.marginTB)} TB of theoretical room remains. Verify free space after overhead and allow for growth.`}</p>}
          </>
        ) : <p>Enter valid sizes for both drives and, optionally, the data you need to store.</p>}
      </div>
      <p className="small muted">A mirror can tolerate one drive failing. It is not a backup. Actual space is lower after formatting, metadata and snapshots.</p>
      <p className="small btn-row"><Link href="/best/mini-pcs-with-two-nvme-slots">Find mini PCs with two NVMe slots</Link></p>
    </section>
  );
}
