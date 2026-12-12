"use client";
import { useEffect, useRef, useState } from "react";
import { backupWindow, backupInputErrors } from "../lib/backup-window";

const fields = [
  ["backup-data", "Data to copy this run (decimal GB)"],
  ["backup-minutes", "Available transfer time (whole minutes)"],
  ["backup-rate", "Measured end-to-end copy rate (MB/s, optional)"],
] as const;
const messages = ["Enter 0.001 to 1000000 decimal GB, with up to three decimal places.", "Enter 1 to 10080 whole minutes.", "Enter 0.001 to 100000 MB/s, with up to three decimal places, or leave this blank."];
const format = new Intl.NumberFormat("en", { maximumFractionDigits: 3 });

export function BackupWindow() {
  const refs = useRef<(HTMLInputElement | null)[]>([]);
  const [values, setValues] = useState(["", "", ""]);
  useEffect(() => setValues(fields.map((_, i) => refs.current[i]?.value ?? "")), []);
  const invalid = backupInputErrors(values[0], values[1], values[2]);
  const plan = backupWindow(values[0], values[1], values[2]);
  return <section className="panel" id="backup-window" aria-labelledby="backup-title">
    <h2 id="backup-title">Will a NAS backup fit your time window?</h2>
    <p>Enter the data you expect to copy on this run, not your drive’s capacity. Reserve time for setup, verification and other jobs first. For an incremental run, enter the changed data.</p>
    <div className="two-col">{fields.map(([id, label], i) => <div className="field" key={id}><label htmlFor={id}>{label}</label>
      <input type="text" inputMode={i === 1 ? "numeric" : "decimal"} id={id} autoComplete="off" aria-invalid={invalid[i]} aria-describedby={invalid[i] ? "backup-help " + id + "-error" : "backup-help"} ref={el => { refs.current[i] = el; }}
        onChange={e => { const next = e.currentTarget.value; setValues(old => old.map((n, j) => j === i ? next : n)); }} />{invalid[i] && <p className="field-error" id={id + "-error"}>{messages[i]}</p>}</div>)}</div>
    <p className="small muted" id="backup-help">Use plain numbers without commas. Enter 0.001–1000000 GB, 1–10080 minutes and, if known, 0.001–100000 MB/s. GB and MB are decimal; use up to three decimal places.</p>
    <div role="status">{!plan ? <p>{invalid[0] || invalid[1] ? "Correct the marked inputs to calculate the required rate." : "Enter a positive data size and time window to calculate the required rate."}</p> : <>
      <p><strong>Required average: {format.format(plan.required)} MB/s</strong> (rounded up to 0.001 MB/s).</p>
      <p>{!plan.validRate ? "Enter a valid measured rate or leave it blank." : plan.elapsed === null ? "Add a measured copy rate to check the window. A network port rating is not a measured file-copy speed." :
        (plan.fits ? "Fits the transfer window" : "Exceeds the transfer window") + " at this rate: " + format.format(plan.elapsed) + " seconds, rounded up."}</p>
    </>}</div>
    <p className="small muted">Measure a comparable copy between the same endpoints, in the same direction. Bottlenecks, changed data and other work can vary; this is not a full-job completion guarantee. <a href="https://helpcenter.veeam.com/docs/vbr/userguide/realtime_statistics_web.html">How backup throughput differs from total job time</a>.</p>
  </section>;
}
