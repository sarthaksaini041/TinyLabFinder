"use client";

import { useEffect, useRef, useState } from "react";
import { boundNvmeInput, compareMediaErrors, MEDIA_COUNT_LENGTH, type MediaErrorComparison } from "../lib/nvme-health";

function explanation(result: MediaErrorComparison): string {
  switch (result.kind) {
    case "unconfirmed": return "Confirm both readings are from the same drive and log scope before comparing.";
    case "missing": return "Enter both counts. A missing reading is not zero.";
    case "invalid": return "Use a whole count within the NVMe counter range. Use digits alone or commas between groups of three, as in 1,000.";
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
  const widget = useRef<HTMLDetailsElement>(null);
  // Native fields can be populated before hydration, even while the
  // comparison button is not yet active. Read only this comparison's values.
  useEffect(() => {
    const root = widget.current;
    if (!root) return;
    const read = (id: string) => root.querySelector<HTMLInputElement>(id);
    setEarlier(boundNvmeInput(read("#nvme-compare-earlier")?.value ?? "", MEDIA_COUNT_LENGTH));
    setLater(boundNvmeInput(read("#nvme-compare-later")?.value ?? "", MEDIA_COUNT_LENGTH));
    setSameScope(read("#nvme-compare-scope")?.checked ?? false);
  }, []);
  return (
    <details ref={widget} style={{ marginBlock: "1.25rem" }}>
      <summary>Compare two media error readings</summary>
      <p className="small" id="nvme-compare-help">Use the Media and Data Integrity Errors counts, not Error Information Log Entries. Use two readings from the same drive and the same log scope. Use whole counts such as 1000 or 1,000. No serial numbers needed.</p>
      <div className="btn-row" style={{ alignItems: "start", gap: "1rem" }}>
        {([["earlier", "Earlier media error count", earlier, setEarlier], ["later", "Later media error count", later, setLater]] as const).map(([key, label, value, setValue]) => (
          <div key={key} style={{ maxWidth: "100%" }}>
            <label htmlFor={`nvme-compare-${key}`}>{label}</label><br />
            <input id={`nvme-compare-${key}`} type="text" inputMode="numeric" autoComplete="off" value={value}
              aria-describedby="nvme-compare-help" style={{ width: "100%", maxWidth: "16rem", boxSizing: "border-box" }}
              onChange={e => { setValue(boundNvmeInput(e.target.value, MEDIA_COUNT_LENGTH)); setShowResult(false); }} />
          </div>
        ))}
      </div>
      <p><label><input id="nvme-compare-scope" type="checkbox" checked={sameScope} onChange={e => { setSameScope(e.target.checked); setShowResult(false); }} /> Same drive and same log scope</label></p>
      <button type="button" className="btn" onClick={() => setShowResult(true)}>Compare counts</button>
      <p className="small" aria-live="polite" style={{ overflowWrap: "anywhere" }}>{showResult ? explanation(compareMediaErrors(earlier, later, sameScope)) : ""}</p>
    </details>
  );
}
