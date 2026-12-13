"use client";

import { useRef, useState } from "react";
import { writtenRange } from "../lib/nvme-written";

export function NvmeWritten() {
  const field = useRef<HTMLInputElement>(null);
  const [result, setResult] = useState<ReturnType<typeof writtenRange>>(null);
  return (
    <details style={{ marginBlock: "1.25rem" }}>
      <summary>Convert Data Units Written to GB and TB</summary>
      <p className="small" id="nvme-written-help">Copy only the raw count before any bracketed size. Use digits or groups of three separated by commas, for example 1,000,000.</p>
      <form onSubmit={event => { event.preventDefault(); setResult(writtenRange(field.current?.value ?? "")); }}>
      <label htmlFor="nvme-written">Data Units Written (raw count)</label><br />
      <input ref={field} id="nvme-written" type="text" inputMode="numeric" autoComplete="off"
        style={{ boxSizing: "border-box", width: "100%", maxWidth: "16rem" }}
        aria-describedby="nvme-written-help" aria-invalid={result === "invalid"}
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
