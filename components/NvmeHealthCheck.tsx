"use client";

import { useState } from "react";
import { assessHealth, EMPTY_HEALTH, type HealthInputs } from "../lib/nvme-health";

const fields: { key: keyof HealthInputs; label: string; hint: string; max: number }[] = [
  { key: "warning", label: "Critical Warning", hint: "Decimal byte or hexadecimal, such as 0x00.", max: 4 },
  { key: "used", label: "Percentage Used", hint: "Whole percent, 0 to 255.", max: 4 },
  { key: "spare", label: "Available Spare", hint: "Whole percent, 0 to 100.", max: 4 },
  { key: "threshold", label: "Available Spare Threshold", hint: "The threshold from this drive, 0 to 100%.", max: 4 },
  { key: "errors", label: "Media and Data Integrity Errors", hint: "Plain digits, without separators. Not the Error Log Entries field.", max: 40 },
];

export function NvmeHealthCheck() {
  const [input, setInput] = useState(EMPTY_HEALTH);
  const result = assessHealth(input);
  return (
    <section className="panel" aria-labelledby="nvme-health-title">
      <h2 id="nvme-health-title" style={{ marginTop: 0 }}>Check the drive’s reported values</h2>
      <p className="small">Type only these five values from an NVMe drive. No upload or saved history. Leave a value blank if the drive does not report it.</p>
      <div className="btn-row" style={{ alignItems: "start", gap: "1rem" }}>
        {fields.map(({ key, label, hint, max }) => (
          <div key={key} style={{ minWidth: 0, maxWidth: "100%" }}>
            <label htmlFor={`nvme-health-${key}`}>{label}</label><br />
            <input id={`nvme-health-${key}`} type="text" style={{ boxSizing: "border-box", width: "100%", maxWidth: "16rem" }} maxLength={key === "errors" ? undefined : max} autoComplete="off" inputMode={key === "warning" ? "text" : "numeric"} aria-invalid={result.invalid.includes(key)}
              aria-describedby={`nvme-hint-${key}`} value={input[key]} onChange={e => {
                const value = e.target.value;
                const trimmed = key === "errors" && value.length > max ? value.trim() : value;
                setInput({ ...input, [key]: trimmed.length > max ? trimmed.slice(0, max - 1) + "…" : trimmed });
              }} />
            <p className="small muted" id={`nvme-hint-${key}`}>{hint}</p>
          </div>
        ))}
      </div>
      <div role="status" className="small">
        {result.urgent.length > 0 ? <p><strong>Stop before relying on this drive.</strong></p> :
          result.review.length > 0 ? <p><strong>Review before keeping the drive.</strong></p> :
          result.clear ? <p><strong>No flags in these five values.</strong> This is not a health guarantee.</p> :
          <p><strong>Not enough valid values to rule out these flags.</strong></p>}
        {[...result.urgent, ...result.review].length > 0 && <ul>{[...result.urgent, ...result.review].map(message => <li key={message}>{message}</li>)}</ul>}
        {result.invalid.length > 0 && <p>Correct: {fields.filter(f => result.invalid.includes(f.key)).map(f => f.label).join(", ")}.</p>}
        {result.missing.length > 0 && <p>Missing: {fields.filter(f => result.missing.includes(f.key)).map(f => f.label).join(", ")}.</p>}
      </div>
      <p className="small muted">Compare with a second reading and check for read failures or resets while the return window is open. This is for NVMe SMART, not SATA SMART. Keep a backup regardless of the result.</p>
      <button className="btn" type="button" onClick={() => setInput(EMPTY_HEALTH)}>Clear values</button>
    </section>
  );
}
