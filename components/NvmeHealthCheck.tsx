"use client";

import { useEffect, useRef, useState } from "react";
import { assessHealth, boundNvmeInput, EMPTY_HEALTH, MEDIA_COUNT_LENGTH, type HealthInputs } from "../lib/nvme-health";
import { parseSmartctlText, SMARTCTL_MAX_CHARS } from "../lib/smartctl-text";

const fields: { key: keyof HealthInputs; label: string; hint: string; max: number }[] = [
  { key: "warning", label: "Critical Warning", hint: "Decimal byte or hexadecimal, such as 0x00.", max: 4 },
  { key: "used", label: "Percentage Used", hint: "Whole percent, 0 to 255.", max: 4 },
  { key: "spare", label: "Available Spare", hint: "Whole percent, 0 to 100.", max: 4 },
  { key: "threshold", label: "Available Spare Threshold", hint: "The threshold from this drive, 0 to 100%.", max: 4 },
  { key: "errors", label: "Media and Data Integrity Errors", hint: "Whole counts such as 1000 or 1,000. Not Error Log Entries.", max: MEDIA_COUNT_LENGTH },
];

export function NvmeHealthCheck() {
  const [input, setInput] = useState(EMPTY_HEALTH);
  const panel = useRef<HTMLElement>(null);
  useEffect(() => {
    const restored = { ...EMPTY_HEALTH };
    for (const { key, max } of fields) {
      restored[key] = boundNvmeInput(panel.current?.querySelector<HTMLInputElement>(`#nvme-health-${key}`)?.value ?? "", max);
    }
    if (Object.values(restored).some(Boolean)) setInput(restored);
  }, []);
  const [importMessage, setImportMessage] = useState("");
  const [importFailed, setImportFailed] = useState(false);
  const logInput = useRef<HTMLTextAreaElement>(null);
  const result = assessHealth(input);
  const importReadings = () => {
    const box = logInput.current;
    if (!box) return;
    const text = box.value;
    box.value = "";
    const parsed = parseSmartctlText(text);
    setImportFailed("error" in parsed);
    if ("error" in parsed) {
      setImportMessage(parsed.error + " Current readings were not changed.");
      return;
    }
    setInput(parsed.values);
    setImportMessage(`Imported ${parsed.count} of 5 readings. Missing values are blank.`);
  };
  return (
    <section ref={panel} className="panel" aria-labelledby="nvme-health-title">
      <h2 id="nvme-health-title" style={{ marginTop: 0 }}>Check the drive’s reported values</h2>
      <p className="small">Type only these five values from an NVMe drive. No upload or saved history. Leave a value blank if the drive does not report it.</p>
      <details style={{ marginBlock: "1rem" }} onToggle={event => {
        if (!event.currentTarget.open && logInput.current) logInput.current.value = "";
      }}>
        <summary>Paste a smartctl NVMe health log</summary>
        <p className="small" id="nvme-import-help">Paste the SMART/Health Information section from one English smartctl report, without the serial number or device identity. Import replaces all five entries. Missing readings become blank. The pasted text stays in this browser and is cleared after import.</p>
        <label htmlFor="nvme-log-input">SMART/Health Information log</label>
        <textarea id="nvme-log-input" ref={logInput} rows={5} spellCheck={false}
          autoComplete="off" autoCorrect="off" aria-describedby="nvme-import-help"
          style={{ display: "block", boxSizing: "border-box", width: "100%", marginBlock: "0.5rem" }}
          onInput={event => {
            if (event.currentTarget.value.length > SMARTCTL_MAX_CHARS) {
              event.currentTarget.value = "";
              setImportFailed(true);
              setImportMessage("That text was too long. Paste only the SMART/Health section (up to 32,768 characters).");
            }
          }} />
        <button className="btn" type="button" onClick={importReadings}>Import readings</button>
        <p className="small" aria-live="polite">{importMessage}</p>
      </details>
      <div className="btn-row" style={{ alignItems: "start", gap: "1rem" }}>
        {fields.map(({ key, label, hint, max }) => (
          <div key={key} style={{ minWidth: 0, maxWidth: "100%" }}>
            <label htmlFor={`nvme-health-${key}`}>{label}</label><br />
            <input id={`nvme-health-${key}`} type="text" style={{ boxSizing: "border-box", width: "100%", maxWidth: "16rem" }} autoComplete="off" inputMode={key === "warning" ? "text" : "numeric"} aria-invalid={result.invalid.includes(key)}
              aria-describedby={`nvme-hint-${key}`} value={input[key]} onChange={e => {
                setImportFailed(false);
                setImportMessage("");
                setInput({ ...input, [key]: boundNvmeInput(e.target.value, max) });
              }} />
            <p className="small muted" id={`nvme-hint-${key}`}>{hint}</p>
          </div>
        ))}
      </div>
      <div role="status" className="small">
        {importFailed ? <p><strong>Import failed. No result for this log.</strong> The fields still show the previous entries. Paste one complete health block or clear the fields and enter the readings manually.</p> : <>
        {result.urgent.length > 0 ? <p><strong>Stop before relying on this drive.</strong></p> :
          result.review.length > 0 ? <p><strong>Review before keeping the drive.</strong></p> :
          result.clear ? <p><strong>No flags in these five values.</strong> This is not a health guarantee.</p> :
          <p><strong>Not enough valid values to rule out these flags.</strong></p>}
        {[...result.urgent, ...result.review].length > 0 && <ul>{[...result.urgent, ...result.review].map(message => <li key={message}>{message}</li>)}</ul>}
        {result.invalid.length > 0 && <p>Correct: {fields.filter(f => result.invalid.includes(f.key)).map(f => f.label).join(", ")}.</p>}
        {result.missing.length > 0 && <p>Missing: {fields.filter(f => result.missing.includes(f.key)).map(f => f.label).join(", ")}.</p>}
        </>}
      </div>
      <p className="small muted">Compare with a second reading and check for read failures or resets while the return window is open. This is for NVMe SMART, not SATA SMART. Keep a backup regardless of the result.</p>
      <button className="btn" type="button" onClick={() => {
        setImportFailed(false);
        setInput(EMPTY_HEALTH);
        setImportMessage("");
        if (logInput.current) logInput.current.value = "";
      }}>Clear values</button>
    </section>
  );
}
