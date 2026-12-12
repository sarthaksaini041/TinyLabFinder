"use client";

import { useEffect, useRef, useState } from "react";
import { fullRecordingDays, recordingBitrateBudget, recordingHeadroom, recordingStorage } from "../lib/recording-storage";

const gb = new Intl.NumberFormat("en", { maximumFractionDigits: 5 });
const gib = new Intl.NumberFormat("en", { maximumFractionDigits: 3 });

export function RecordingStorage() {
  const rateRef = useRef<HTMLInputElement>(null), daysRef = useRef<HTMLInputElement>(null);
  const [rate, setRate] = useState(""), [days, setDays] = useState("");
  const capacityRef = useRef<HTMLInputElement>(null);
  const [capacity, setCapacity] = useState("");
  const camerasRef = useRef<HTMLInputElement>(null);
  const [cameras, setCameras] = useState("");
  useEffect(() => {
    setCameras(camerasRef.current?.value ?? "");
    setRate(rateRef.current?.value ?? "");
    setDays(daysRef.current?.value ?? "");
    setCapacity(capacityRef.current?.value ?? "");
  }, []);
  const estimate = recordingStorage(rate, days);
  const plan = recordingHeadroom(rate, days, capacity);
  const fullDays = fullRecordingDays(rate, capacity);
  const budget = recordingBitrateBudget(capacity, days, cameras);
  return <section id="recording-storage" className="panel" aria-labelledby="recording-storage-title">
    <h3 id="recording-storage-title">Continuous recording storage calculator</h3>
    <p className="small muted" id="recording-format">Use plain numbers such as 1000, 0.5 or .5, without commas. Bitrate accepts 0.001 to 10000 Mb/s, and retention accepts 1 to 3650 whole days.</p>
    <div className="two-col">
      <div className="field"><label htmlFor="recording-rate">Combined recording bitrate (Mb/s)</label>
        <input id="recording-rate" ref={rateRef} type="text" inputMode="decimal" autoComplete="off" aria-invalid={Boolean(rate.trim() && !recordingStorage(rate, "1"))} aria-describedby="recording-rate-help recording-format" onChange={e => setRate(e.currentTarget.value)} />
        <p id="recording-rate-help" className="small muted">Add the average bitrates of the streams you actually record, including recorded audio. Don’t add a separate detection-only stream. Four cameras at 2 Mb/s each total 8 Mb/s.</p></div>
      <div className="field"><label htmlFor="recording-days">Days of continuous footage</label>
        <input id="recording-days" ref={daysRef} type="text" inputMode="numeric" aria-invalid={Boolean(days.trim() && !recordingStorage("1", days))} aria-describedby="recording-format" autoComplete="off" onChange={e => setDays(e.currentTarget.value)} /></div>
    </div>
    <p role="status">{estimate ? <><strong>{gb.format(estimate.totalGB)} GB</strong> for {Number(days)} {Number(days) === 1 ? "day" : "days"} (about {gib.format(estimate.totalGiB)} GiB); {gb.format(estimate.dailyGB)} GB per day.</>
      : rate.trim() && days.trim() ? "Enter a bitrate from 0.001 to 10,000 Mb/s (up to three decimal places) and 1 to 3,650 whole days."
      : "Enter bitrate and days for storage, or use days and available space below to budget bitrate."}</p>
    <p className="small muted">GB uses 1,000,000,000 bytes; GiB uses 1,073,741,824. This estimates stream data, not the drive size to buy. It excludes container and filesystem overhead, snapshots, other files and spare space. It does not predict motion-only storage or guarantee a retention period.</p>
    <details><summary>Plan from available space: full days, cleanup headroom or bitrate per camera</summary>
      <div className="field"><label htmlFor="recording-capacity">Space available for recordings (decimal GB)</label>
        <input id="recording-capacity" ref={capacityRef} type="text" inputMode="decimal" autoComplete="off" aria-invalid={Boolean(capacity.trim() && fullRecordingDays("1", capacity) === null)} aria-describedby="recording-capacity-help recording-format" onChange={e => setCapacity(e.currentTarget.value)} />
        <p id="recording-capacity-help" className="small muted">Use the space left after reserving room for overhead, growth and other files, not the drive’s advertised capacity. For the check below, leave the cleanup hour in this figure. The full-days estimate uses the combined bitrate above, not the requested days.</p></div>
      <p role="status">{fullDays !== null ? <><strong>{gb.format(fullDays)} full {fullDays === 1 ? "day" : "days"}</strong> at this average rate, rounded down. Actual retention may be shorter.</> :
        "Enter a valid bitrate above and 0 to 1,000,000 GB of available space (up to three decimal places)."}</p>
      <h4>Will I have an extra hour before cleanup?</h4>
      <p className="small">Frigate may remove old footage early when roughly an hour of space remains. This check adds one hour at your average rate to the requested days. The full days and bitrate budget do not set that hour aside. Allow more for spikes.</p>
      <p role="status" aria-label="Cleanup headroom">{plan ? <>
        One extra hour adds {gb.format(plan.hourGB)} GB. Plan for <strong>{gb.format(plan.targetGB)} GB</strong> including that hour. {plan.balanceGB === null
          ? "Enter valid available space to compare."
          : plan.balanceGB < 0 ? "Short by " + gb.format(-plan.balanceGB) + " GB."
          : plan.balanceGB === 0 ? "Exact fit with no further margin."
          : gb.format(plan.balanceGB) + " GB left beyond that hour."}
      </> : "Enter combined bitrate and whole days above to check cleanup headroom."}</p>
      <h4>What average bitrate fits my retention goal?</h4>
      <p className="small" id="recording-cameras-help">Use the space and days above. Divide the budget equally across 1 to 999 continuously recorded cameras. You can leave the combined bitrate blank.</p>
      <div className="field"><label htmlFor="recording-cameras">Number of recording cameras</label>
        <input id="recording-cameras" ref={camerasRef} type="text" inputMode="numeric" autoComplete="off" aria-invalid={Boolean(cameras.trim() && !recordingBitrateBudget("1", "1", cameras))} aria-describedby="recording-cameras-help" onChange={e => setCameras(e.currentTarget.value)} /></div>
      <p role="status" aria-label="Recording bitrate budget">{!budget ? "Enter valid available space, whole days above and a whole camera count from 1 to 999."
        : budget.zeroSpace ? "No recording space available. Reserve space before planning a bitrate."
        : <><strong>{budget.each ? gb.format(budget.each) : "Less than 1"} kb/s per camera</strong> on average for {budget.days} {budget.days === 1 ? "day" : "days"} with {budget.count} {budget.count === 1 ? "camera" : "cameras"}. Combined budget: {budget.combined ? gb.format(budget.combined) : "less than 1"} kb/s. {budget.each === 0 ? "There isn’t room for even 1 kb/s each. Increase space or reduce days or cameras." : "Both budgets round down to whole kb/s."}</>}</p>
      <p className="small muted">1,000 kb/s = 1 Mb/s. Allow for recorded audio within each share. This is a storage budget, not a camera setting or retention guarantee. Lower rates can lose detail in motion. Test busy and night scenes, and check actual disk growth.</p>
    </details>
  </section>;
}
