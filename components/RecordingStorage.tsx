"use client";

import { useEffect, useRef, useState } from "react";
import { fullRecordingDays, recordingStorage } from "../lib/recording-storage";

const gb = new Intl.NumberFormat("en", { maximumFractionDigits: 4 });
const gib = new Intl.NumberFormat("en", { maximumFractionDigits: 3 });

export function RecordingStorage() {
  const rateRef = useRef<HTMLInputElement>(null), daysRef = useRef<HTMLInputElement>(null);
  const [rate, setRate] = useState(""), [days, setDays] = useState("");
  const capacityRef = useRef<HTMLInputElement>(null);
  const [capacity, setCapacity] = useState("");
  useEffect(() => {
    setRate(rateRef.current?.value ?? "");
    setDays(daysRef.current?.value ?? "");
    setCapacity(capacityRef.current?.value ?? "");
  }, []);
  const estimate = recordingStorage(rate, days);
  const fullDays = fullRecordingDays(rate, capacity);
  return <section id="recording-storage" className="panel" aria-labelledby="recording-storage-title">
    <h3 id="recording-storage-title">Continuous recording storage calculator</h3>
    <p className="small muted" id="recording-format">Use plain numbers such as 1000 or 0.5, without commas. Bitrate accepts 0.001 to 10000 Mb/s, and retention accepts 1 to 3650 whole days.</p>
    <div className="two-col">
      <div className="field"><label htmlFor="recording-rate">Combined recording bitrate (Mb/s)</label>
        <input id="recording-rate" ref={rateRef} type="text" inputMode="decimal" autoComplete="off" aria-invalid={Boolean(rate.trim() && !recordingStorage(rate, "1"))} aria-describedby="recording-rate-help recording-format" onChange={e => setRate(e.currentTarget.value)} />
        <p id="recording-rate-help" className="small muted">Add the average bitrates of the streams you actually record, including recorded audio. Don’t add a separate detection-only stream. Four cameras at 2 Mb/s each total 8 Mb/s.</p></div>
      <div className="field"><label htmlFor="recording-days">Days of continuous footage</label>
        <input id="recording-days" ref={daysRef} type="text" inputMode="numeric" aria-invalid={Boolean(days.trim() && !recordingStorage("1", days))} aria-describedby="recording-format" autoComplete="off" onChange={e => setDays(e.currentTarget.value)} /></div>
    </div>
    <p role="status">{estimate ? <><strong>{gb.format(estimate.totalGB)} GB</strong> for {Number(days)} {Number(days) === 1 ? "day" : "days"} (about {gib.format(estimate.totalGiB)} GiB); {gb.format(estimate.dailyGB)} GB per day.</>
      : rate.trim() && days.trim() ? "Enter a bitrate from 0.001 to 10,000 Mb/s (up to three decimal places) and 1 to 3,650 whole days."
      : "Enter both values to estimate storage. An unknown bitrate is not zero."}</p>
    <p className="small muted">GB uses 1,000,000,000 bytes; GiB uses 1,073,741,824. This estimates stream data, not the drive size to buy. It excludes container and filesystem overhead, snapshots, other files and spare space. It does not predict motion-only storage or guarantee a retention period.</p>
    <details><summary>How many full days will my available space hold?</summary>
      <div className="field"><label htmlFor="recording-capacity">Space available for recordings (decimal GB)</label>
        <input id="recording-capacity" ref={capacityRef} type="text" inputMode="decimal" autoComplete="off" aria-invalid={Boolean(capacity.trim() && fullRecordingDays("1", capacity) === null)} aria-describedby="recording-capacity-help recording-format" onChange={e => setCapacity(e.currentTarget.value)} />
        <p id="recording-capacity-help" className="small muted">Use the space left after reserving room for overhead, growth and other files, not the drive’s advertised capacity. This uses the same combined bitrate above and ignores the requested days.</p></div>
      <p role="status">{fullDays !== null ? <><strong>{gb.format(fullDays)} full {fullDays === 1 ? "day" : "days"}</strong> at this average rate, rounded down. Actual retention may be shorter.</> :
        "Enter a valid bitrate above and 0 to 1,000,000 GB of available space (up to three decimal places)."}</p>
    </details>
  </section>;
}
