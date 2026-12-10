"use client";

import { useState } from "react";
import { boundNvmeInput, compareMediaErrors, type MediaErrorComparison } from "../lib/nvme-health";

function explanation(result: MediaErrorComparison): string {
  switch (result.kind) {
    case "unconfirmed": return "Confirm both readings are from the same drive and log scope before comparing.";
    case "missing": return "Enter both counts. A missing reading is not zero.";
    case "invalid": return "Use whole digits within the NVMe counter range, without separators.";
    case "lower": return "The later count is lower. Check the drive, log scope and order of the readings. No change can be calculated reliably.";
    case "unchanged": return "No change in this counter. That does not prove the drive is healthy.";
    case "increase": return `Increase: ${result.count}. The drive reported additional unrecovered media or data integrity errors between these readings. Back up important data and investigate before relying on it.`;
  }
}

export function NvmeMediaErrorsCompare() {
  const [earlier, setEarlier] = useState("");
  const [later, setLater] = useState("");
  const [sameScope, setSameScope] = useState(false);
  const [showResult, setShowResult] = useState(false);
  return (
    <details style={{ marginBlock: "1.25rem" }}>
      <summary>Compare two media error readings</summary>
      <p className="small" id="nvme-compare-help">Use the Media and Data Integrity Errors counts, not Error Information Log Entries. Use two readings from the same drive and the same log scope. No serial numbers needed.</p>
      <div className="btn-row" style={{ alignItems: "start", gap: "1rem" }}>
        {([["earlier", "Earlier media error count", earlier, setEarlier], ["later", "Later media error count", later, setLater]] as const).map(([key, label, value, setValue]) => (
          <div key={key} style={{ maxWidth: "100%" }}>
            <label htmlFor={`nvme-compare-${key}`}>{label}</label><br />
            <input id={`nvme-compare-${key}`} type="text" inputMode="numeric" autoComplete="off" value={value}
              aria-describedby="nvme-compare-help" style={{ width: "100%", maxWidth: "16rem", boxSizing: "border-box" }}
              onChange={e => { setValue(boundNvmeInput(e.target.value, 40)); setShowResult(false); }} />
          </div>
        ))}
      </div>
      <p><label><input type="checkbox" checked={sameScope} onChange={e => { setSameScope(e.target.checked); setShowResult(false); }} /> Same drive and same log scope</label></p>
      <button type="button" className="btn" onClick={() => setShowResult(true)}>Compare counts</button>
      <p className="small" aria-live="polite" style={{ overflowWrap: "anywhere" }}>{showResult ? explanation(compareMediaErrors(earlier, later, sameScope)) : ""}</p>
    </details>
  );
}
