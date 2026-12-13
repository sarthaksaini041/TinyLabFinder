"use client";
import { useEffect, useRef, useState } from "react";
import { backupCapacityMB, backupWindow, backupInputErrors, recoveryDrill } from "../lib/backup-window";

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
  const capacity = backupCapacityMB(values[1], values[2]);
  const plan = backupWindow(values[0], values[1], values[2]);
  return <section className="panel" id="backup-window" aria-labelledby="backup-title">
    <h2 id="backup-title">Will a NAS backup fit your time window?</h2>
    <p>Enter the data you expect to copy on this run, not your drive’s capacity. To find how much will fit, leave data blank and enter time and speed. Exclude setup and verification from the window only if your speed excludes them too. For an incremental run, enter the changed data.</p>
    <div className="two-col">{fields.map(([id, label], i) => <div className="field" key={id}><label htmlFor={id}>{label}</label>
      <input type="text" inputMode={i === 1 ? "numeric" : "decimal"} id={id} autoComplete="off" aria-invalid={invalid[i]} aria-describedby={invalid[i] ? "backup-help " + id + "-error" : "backup-help"} ref={el => { refs.current[i] = el; }}
        onChange={e => { const next = e.currentTarget.value; setValues(old => old.map((n, j) => j === i ? next : n)); }} />{invalid[i] && <p className="field-error" id={id + "-error"}>{messages[i]}</p>}</div>)}</div>
    <p className="small muted" id="backup-help">Use a decimal point or comma. For three decimal places after a whole number, use a point (1,000 is ambiguous). Enter 0.001–1000000 GB, 1–10080 minutes and, if known, 0.001–100000 MB/s. GB and MB are decimal; use up to three decimal places.</p>
    <div role="status">
      {capacity !== null && !invalid[0] && <p><strong>Maximum data at this rate: {capacity === 0 ? "less than 0.001" : String(capacity / 1000)} GB</strong> (decimal, rounded down to whole MB).{capacity > 1000000000 && " This exceeds the data field’s limit."}</p>}
      {!plan && capacity !== null && !invalid[0] ? <p>Enter a data size to compare it against this window.</p> : !plan ? <p>{invalid[0] || invalid[1] ? "Correct the marked inputs to calculate the required rate." : "Enter a positive data size and time window to calculate the required rate."}</p> : <>
      <p><strong>Required average: {format.format(plan.required)} MB/s</strong> (rounded up to 0.001 MB/s).</p>
      <p>{!plan.validRate ? "Enter a valid measured rate or leave it blank." : plan.elapsed === null ? "Add a measured copy rate to check the window. A network port rating is not a measured file-copy speed." :
        (plan.fits ? "Fits the transfer window" : "Exceeds the transfer window") + " at this rate: " + format.format(plan.elapsed) + " seconds, rounded up."}</p>
    </>}</div>
    <p className="small muted">Measure a comparable copy between the same endpoints, in the same direction. Bottlenecks, changed data and other work can vary; this is not a full-job completion guarantee. <a href="https://helpcenter.veeam.com/docs/vbr/userguide/realtime_statistics_web.html">How backup throughput differs from total job time</a>.</p>
    <RecoveryDrill />
  </section>;
}

const drillFields = [
  ["size", "Full data to restore (decimal GB)", "Use 0.001 to 1000000 GB, up to three decimal places."],
  ["rate", "Measured restore speed (MB/s, optional)", "Use 0.001 to 100000 MB/s, up to three decimal places, or leave this blank."],
  ["extra", "Other downtime (whole minutes)", "Use 0 to 10080 minutes, with 0 only for a known zero."],
  ["target", "Downtime target (whole minutes)", "Use 1 to 10080 minutes."],
] as const;

function RecoveryDrill() {
  const refs = useRef<(HTMLInputElement | null)[]>([]);
  const [values, setValues] = useState(["", "", "", ""]);
  useEffect(() => setValues(drillFields.map((_, i) => refs.current[i]?.value ?? "")), []);
  const drill = recoveryDrill(values[0], values[1], values[2], values[3]);
  return <details id="restore-drill">
    <summary>Will a full restore meet my downtime target?</summary>
    <p>Use the full amount you need back, not just changes from last night. Before buying, leave speed blank to find the minimum rate to test. Time a test restore to a separate location. Use its restore throughput, not the backup speed or network port rating.</p>
    <p className="small" id="restore-help">Count time for finding the backup, preparing storage, restarting services and verifying that files open. Don’t count steps already included in your measured rate. Enter 0 only for known zero extra time. Use a decimal point or comma. For three decimal places after a whole number, use a point (1,000 is ambiguous).</p>
    <div className="two-col">{drillFields.map(([key, label, hint], i) => {
      const id = "restore-" + key;
      return <div className="field" key={id}>
        <label htmlFor={id}>{label}</label>
        <input id={id} type="text" inputMode={i < 2 ? "decimal" : "numeric"} autoComplete="off"
          ref={el => { refs.current[i] = el; }} aria-invalid={drill.invalid[i]}
          aria-describedby={drill.invalid[i] ? "restore-help " + id + "-error" : "restore-help"}
          onChange={e => { const value = e.currentTarget.value; setValues(old => old.map((n, j) => i === j ? value : n)); }} />
        {drill.invalid[i] && <p className="field-error" id={id + "-error"}>{hint}</p>}
      </div>;
    })}</div>
    <div role="status" aria-label="Recovery drill result">
      {drill.kind === "incomplete" ? <p>{drill.invalid.some(Boolean) ? "Correct the marked fields before comparing downtime." : "Enter the data size, other downtime and target. Unknown time is not zero."}</p> : <>
        {drill.kind === "size" ? drill.required !== null && <p>{format.format(drill.transferMinutes)} minutes available for the restore. Add a measured restore speed to estimate downtime.</p> : <>
          <p>Restore: {format.format(drill.restoreSeconds)} s. <strong>Estimated total downtime: {format.format(drill.totalSeconds)} s</strong> including other steps, rounded up to whole seconds.</p>
          <p><strong>{drill.spareSeconds === 0 ? (drill.fractional ? "Less than 1 s left before the target." : "Exactly at the target, with no margin.") :
            drill.spareSeconds < 0 ? "Over the target by " + (drill.fractional ? "less than " : "") + format.format(-drill.spareSeconds) + " s." :
            (drill.fractional ? "More than " : "") + format.format(drill.spareSeconds) + " s left before the target."}</strong></p>
        </>}
        <p>{drill.required === null ? "Other steps use the entire window or more. A faster transfer alone cannot meet this target." :
          "Minimum average restore speed: " + format.format(drill.required) + " MB/s, rounded up to 0.001 MB/s."}</p>
      </>}
    </div>
    <p className="small muted">This estimates downtime until data and services are usable. Compare it with your recovery time objective (RTO); it does not say how recent recovered data will be. A small sample can miss bottlenecks. <a href="https://docs.aws.amazon.com/wellarchitected/latest/framework/rel09-bp04.html">Test and verify a recovery</a> before relying on the estimate.</p>
  </details>;
}
