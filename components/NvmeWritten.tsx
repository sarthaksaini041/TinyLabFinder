"use client";

import { useEffect, useRef, useState } from "react";
import { additionalWrites, compareTbw, writtenRange } from "../lib/nvme-written";

// Before hydration a native form submission would navigate with a query
// string. Keep inputs editable, unnamed and local, and gate both buttons.
function useReady() {
  const [ready, setReady] = useState(false);
  useEffect(() => setReady(true), []);
  return ready;
}

export function NvmeWritten() {
  const ready = useReady();
  const rating = useRef<HTMLInputElement>(null);
  const [comparison, setComparison] = useState<ReturnType<typeof compareTbw>>(null);
  const field = useRef<HTMLInputElement>(null);
  const [result, setResult] = useState<ReturnType<typeof writtenRange>>(null);
  return (
    <details style={{ marginBlock: "1.25rem" }}>
      <summary>Convert Data Units Written to GB and TB, or check a TBW rating</summary>
      <p className="small" id="nvme-written-help">Copy only the raw count before any bracketed size. Use digits or groups of three separated by commas, for example 1,000,000.</p>
      <form onInput={() => { setResult(null); setComparison(null); }} onSubmit={event => {
        event.preventDefault();
        const range = writtenRange(field.current?.value ?? "") ?? "invalid";
        setResult(range);
        setComparison(typeof range === "object" ? compareTbw(range, rating.current?.value ?? "") : null);
      }}>
      <label htmlFor="nvme-written">Data Units Written (raw count)</label><br />
      <input ref={field} id="nvme-written" type="text" inputMode="numeric" autoComplete="off"
        style={{ boxSizing: "border-box", width: "100%", maxWidth: "16rem" }}
        aria-describedby="nvme-written-help nvme-write-result" aria-invalid={result === "invalid"} />
      <p className="small" id="nvme-tbw-help">Optional: use the manufacturer’s host write rating for the exact model and capacity, not the drive size. Enter whole decimal TB without commas, e.g. 600.</p>
      <label htmlFor="nvme-tbw">Rated terabytes written (TBW)</label><br />
      <input ref={rating} id="nvme-tbw" type="text" inputMode="numeric" autoComplete="off"
        style={{ boxSizing: "border-box", width: "100%", maxWidth: "16rem" }}
        aria-describedby="nvme-tbw-help nvme-write-result" aria-invalid={comparison === "invalid"} />
      <button type="submit" className="btn" disabled={!ready}>{ready ? "Convert count" : "Loading calculator…"}</button>
      </form>
      <p className="small" id="nvme-write-result" role="status" style={{ overflowWrap: "anywhere" }}>
        {result === "invalid" ? "Enter a whole count within the NVMe counter range, without units." :
          result === "unreported" ? "Zero means not reported. It does not mean the SSD is unused." :
          result ? <>Host writes: <strong>up to {result.gb} GB ({result.tb} TB)</strong> in decimal units. Because the counter rounds up, this reading covers {result.lower.toLocaleString("en-US")} to {result.upper.toLocaleString("en-US")} bytes. It does not measure remaining life.</> : null}
        {comparison === "invalid" ? " Enter a positive whole TBW rating (up to nine digits), or leave it blank." : comparison && <>
          <br />Host writes as a share of the published rating: <strong>{comparison.low}% to {comparison.high}%</strong> (rounded outwards).
          {" "}{comparison.relation === "boundary" ? "The counter’s rounding means the total may be just below or exactly at the rating." : `The unrounded range is ${comparison.relation} the rating.`}
          {" "}This is not SMART Percentage Used or a warranty decision.
        </>}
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
  const ready = useReady();
  const earlier = useRef<HTMLInputElement>(null);
  const later = useRef<HTMLInputElement>(null);
  const same = useRef<HTMLInputElement>(null);
  const [result, setResult] = useState<ReturnType<typeof additionalWrites> | null>(null);
  return (
    <details style={{ marginBlock: "1.25rem" }}>
      <summary>Compare two Data Units Written readings</summary>
      <p className="small" id="write-change-help">To check how much the host wrote during a trial, enter the raw counts before and after it. Include only digits or grouped counts like 1,000. Other activity on the drive also counts.</p>
      <form onInput={() => setResult(null)} onSubmit={event => {
        event.preventDefault();
        setResult(additionalWrites(earlier.current?.value ?? "", later.current?.value ?? "", !!same.current?.checked));
      }}>
        <div className="btn-row" style={{ alignItems: "start", gap: "1rem" }}>
          {(["earlier", "later"] as const).map(name => (
            <label key={name} style={{ maxWidth: "100%" }}>
              {name === "earlier" ? "Earlier write count" : "Later write count"}<br />
              <input ref={name === "earlier" ? earlier : later} type="text" inputMode="numeric" autoComplete="off"
                aria-describedby="write-change-help" style={{ width: "100%", maxWidth: "16rem", boxSizing: "border-box" }} />
            </label>
          ))}
        </div>
        <p><label><input type="checkbox" ref={same} /> Same drive and log scope, no counter reset</label></p>
        <button type="submit" className="btn" disabled={!ready}>{ready ? "Compare host writes" : "Loading comparison…"}</button>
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
