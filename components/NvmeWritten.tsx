"use client";

import { useRef, useState } from "react";
import { additionalWrites, writtenRange } from "../lib/nvme-written";

export function NvmeWritten() {
  const field = useRef<HTMLInputElement>(null);
  const [result, setResult] = useState<ReturnType<typeof writtenRange>>(null);
  return (
    <details style={{ marginBlock: "1.25rem" }}>
      <summary>Convert Data Units Written to GB and TB</summary>
      <p className="small" id="nvme-written-help">Copy only the raw count before any bracketed size. Use digits or groups of three separated by commas, for example 1,000,000.</p>
      <form onSubmit={event => { event.preventDefault(); setResult(writtenRange(field.current?.value ?? "") ?? "invalid"); }}>
      <label htmlFor="nvme-written">Data Units Written (raw count)</label><br />
      <input ref={field} id="nvme-written" type="text" inputMode="numeric" autoComplete="off"
        style={{ boxSizing: "border-box", width: "100%", maxWidth: "16rem" }}
        aria-describedby="nvme-written-help nvme-write-result" aria-invalid={result === "invalid"}
        onInput={() => setResult(null)} />
      <button type="submit" className="btn">Convert count</button>
      </form>
      <p className="small" id="nvme-write-result" role="status" style={{ overflowWrap: "anywhere" }}>
        {result === "invalid" ? "Enter a whole count within the NVMe counter range, without units." :
          result === "unreported" ? "Zero means not reported. It does not mean the SSD is unused." :
          result ? <>Host writes: <strong>up to {result.gb} GB ({result.tb} TB)</strong> in decimal units. Because the counter rounds up, this reading covers {result.lower.toLocaleString("en-US")} to {result.upper.toLocaleString("en-US")} bytes. It does not measure remaining life.</> : null}
      </p>
    </details>
  );
}

const issues = {
  unconfirmed: "Confirm the drive, log scope and counter continuity first.",
  missing: "Enter both readings. A missing reading is not zero.",
  invalid: "Use whole raw counts, such as 1000 or 1,000, without units.",
  unreported: "Zero means not reported. Both counts must be nonzero to compare.",
  decreased: "The count fell. Check the order, drive and log scope. A reset makes these readings incomparable.",
};

export function NvmeWriteChange() {
  const [result, setResult] = useState<ReturnType<typeof additionalWrites> | null>(null);
  return (
    <details style={{ marginBlock: "1.25rem" }}>
      <summary>Compare two Data Units Written readings</summary>
      <p className="small" id="write-change-help">To check how much the host wrote during a trial, enter the raw counts before and after it. Include only digits or grouped counts like 1,000. Other activity on the drive also counts.</p>
      <form onInput={() => setResult(null)} onSubmit={event => {
        event.preventDefault();
        const data = new FormData(event.currentTarget);
        setResult(additionalWrites(String(data.get("earlier") ?? ""), String(data.get("later") ?? ""), data.has("same")));
      }}>
        <div className="btn-row" style={{ alignItems: "start", gap: "1rem" }}>
          {(["earlier", "later"] as const).map(name => (
            <label key={name} style={{ maxWidth: "100%" }}>
              {name === "earlier" ? "Earlier write count" : "Later write count"}<br />
              <input name={name} type="text" inputMode="numeric" autoComplete="off"
                aria-describedby="write-change-help" style={{ width: "100%", maxWidth: "16rem", boxSizing: "border-box" }} />
            </label>
          ))}
        </div>
        <p><label><input type="checkbox" name="same" /> Same drive and log scope, no counter reset</label></p>
        <button type="submit" className="btn">Compare host writes</button>
      </form>
      <p className="small" role="status" style={{ overflowWrap: "anywhere" }}>
        {typeof result === "string" ? issues[result] : result && <>
          Additional host writes: <strong>{result.lower.toLocaleString("en-US")} to {result.upper.toLocaleString("en-US")} bytes</strong>.
          {" "}{result.lower === 0n ? "The count stayed the same, but small writes can be hidden by rounding." : "Both readings round up, so the difference is a range."}
        </>}
      </p>
    </details>
  );
}
