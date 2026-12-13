"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { estimateMirror, minimumMirrorGB, mirrorUpgrade } from "../lib/nas-mirror";

const format = new Intl.NumberFormat("en", { maximumFractionDigits: 3 });
const fields = [["first", "First drive (TB)"], ["second", "Second drive (TB)"], ["target", "Data to store (TB, optional)"]] as const;
const defaults = { first: "2", second: "2", target: "" };

export function NasMirror() {
  const [ready, setReady] = useState(false);
  const [replacement, setReplacement] = useState("");
  const replacementInput = useRef<HTMLInputElement>(null);
  const [values, setValues] = useState(defaults);
  const [plannedData, setPlannedData] = useState("");
  const [unit, setUnit] = useState<"TB" | "TiB">("TB");
  const unitInput = useRef<HTMLSelectElement>(null);
  const [reserve, setReserve] = useState("20");
  const forwardFields = useRef<Partial<Record<keyof typeof defaults, HTMLInputElement | null>>>({});
  const plannedInput = useRef<HTMLInputElement>(null);
  const reserveInput = useRef<HTMLInputElement>(null);
  useEffect(() => {
    // Preserve edits made while the server-rendered fields were visible but not yet hydrated.
    setValues({
      first: (forwardFields.current.first?.value ?? defaults.first),
      second: (forwardFields.current.second?.value ?? defaults.second),
      target: (forwardFields.current.target?.value ?? defaults.target),
    });
    setPlannedData((plannedInput.current?.value ?? ""));
    setUnit(unitInput.current?.value === "TiB" ? "TiB" : "TB");
    setReserve(reserveInput.current?.value ?? "20");
    setReplacement(replacementInput.current?.value ?? "");
    setReady(true);
  }, []);
  const minimumGB = minimumMirrorGB(plannedData, reserve, unit);
  const upgrade = mirrorUpgrade(values.first, values.second, replacement);
  const result = estimateMirror(values.first, values.second, values.target);
  return (
    <section id="nas-mirror" className="panel" aria-labelledby="nas-mirror-title">
      <h2 id="nas-mirror-title" style={{ marginTop: 0 }}>Estimate a two-drive SSD mirror</h2>
      <p className="small">Use the capacities printed on the drives (decimal TB). Count only the two drives dedicated to data, not the boot drive.</p>
      <div className="two-col">
        {fields.map(([key, label]) => (
          <div className="field" key={key}>
            <label htmlFor={`nas-${key}`}>{label}</label>
            <input id={`nas-${key}`} type="text" inputMode="decimal" defaultValue={defaults[key]} ref={(input) => { forwardFields.current[key] = input; }}
              aria-describedby="nas-mirror-range"
              onChange={(event) => {
                const value = event.currentTarget.value;
                setValues((current) => ({ ...current, [key]: value }));
              }} />
          </div>
        ))}
      </div>
      <p id="nas-mirror-range" className="small muted">Drives: 0.001 to 100 TB, up to three decimal places. Use a point for three decimal places (1.025). Commas work for one or two (1,5). Do not group digits. For data, enter 0 if there is none, or leave blank if unknown.</p>
      <div role="status" className="small">
        {!ready ? <p>Waiting for the calculator. Estimates require JavaScript.</p> : result ? (
          <>
            <p><strong>{format.format(result.tb)} TB ({format.format(result.tib)} TiB)</strong> before filesystem overhead.</p>
            {result.unusedTB > 0 && <p>{format.format(result.unusedTB)} TB on the larger drive cannot be used in this mirror.</p>}
            {result.marginTB !== null && <p>{result.marginTB < 0
              ? `Too small: short by ${format.format(-result.marginTB)} TB even before overhead.`
              : result.marginTB === 0 ? "No: the data would fill the theoretical capacity, leaving no room for overhead."
              : `${format.format(result.marginTB)} TB of theoretical room remains. Verify free space after overhead and allow for growth.`}</p>}
          </>
        ) : <p>Enter valid sizes for both drives and, optionally, the data you need to store.</p>}
      </div>
      <p className="small muted">A mirror can tolerate one drive failing. It is not a backup. Actual space is lower after formatting, metadata and snapshots.</p>
      <details id="mirror-upgrade">
        <summary>Will one larger SSD grow my mirror?</summary>
        <p className="small">Use your two current drive sizes above. Compare replacing the smaller drive first (either if equal) with buying two drives of the new size. These are capacity ceilings before overhead, not space available today.</p>
        <div className="field">
          <label htmlFor="nas-replacement">New SSD size (TB)</label>
          <input id="nas-replacement" type="text" inputMode="decimal" autoComplete="off" defaultValue="" ref={replacementInput}
            aria-describedby="nas-mirror-range" onChange={e => setReplacement(e.currentTarget.value)} />
        </div>
        <div role="status" aria-label="Drive upgrade estimate" className="small">
          {!ready ? <p>Waiting for the calculator.</p> : !upgrade ? <p>Enter both current drive sizes and the new SSD size, from 0.001 to 100 TB each.</p>
            : upgrade === "no-growth" ? <p>No capacity gain. Enter a size larger than the smaller current drive to model an upgrade.</p> : <>
              <p>Now: {format.format(upgrade.current)} TB. <strong>After one replacement: {format.format(upgrade.afterOne)} TB.</strong> {upgrade.gainAfterOne === 0
                ? "No gain yet. The other drive still sets the limit."
                : "Potential gain: " + format.format(upgrade.gainAfterOne) + " TB."}</p>
              <p>{upgrade.afterBoth > upgrade.afterOne
                ? <strong>After both replacements: {format.format(upgrade.afterBoth)} TB.</strong>
                : "The remaining drive is already large enough. A second SSD of this size adds no capacity."}</p>
            </>}
        </div>
        <p className="small muted">For example, two 2 TB drives still mirror only 2 TB after one 4 TB replacement. With <a href="https://openzfs.github.io/openzfs-docs/Basic%20Concepts/Pool%20Structure/Changing%20Pool%20Layout.html">OpenZFS</a>, both members must expose the extra space, and pool expansion may not be automatic. Check actual device and partition sizes and verify a separate backup. Replace one at a time and wait for each rebuild (resilver) to finish and the mirror to be healthy before proceeding.</p>
      </details>
      <details>
        <summary>How large should each drive be?</summary>
        <p className="small">Work backwards from the data you plan to store. The reserve is the share of the mirror you want to leave unused, not a percentage added to your data.</p>
        <div className="two-col">
          <div className="field"><label htmlFor="nas-plan-data">Planned data ({unit})</label>
            <input id="nas-plan-data" type="text" inputMode="decimal" defaultValue="" ref={plannedInput} aria-describedby="nas-plan-limits" onChange={(e) => setPlannedData(e.currentTarget.value)} /></div>
          <div className="field"><label htmlFor="nas-unit">Unit shown by your storage tool</label>
            <select id="nas-unit" ref={unitInput} defaultValue="TB" aria-describedby="nas-unit-help" onChange={e => setUnit(e.currentTarget.value === "TiB" ? "TiB" : "TB")}>
              <option value="TB">TB (decimal)</option>
              <option value="TiB">TiB (binary)</option>
            </select></div>
          <div className="field"><label htmlFor="nas-plan-reserve">Space to leave unused (%)</label>
            <input id="nas-plan-reserve" type="text" inputMode="numeric" defaultValue="20" ref={reserveInput} aria-describedby="nas-plan-limits" onChange={(e) => setReserve(e.currentTarget.value)} /></div>
        </div>
        <p id="nas-unit-help" className="small muted">Changing the unit keeps the number you typed. <a href="https://physics.nist.gov/cuu/Units/binary.html">One TiB</a> is about 1.10 TB. For example, with 20% reserved, 1 TiB needs at least 1.375 TB per drive, not 1.25 TB as for 1 TB.</p>
        <p id="nas-plan-limits" className="small muted">Enter 0.001 to 100 {unit} (use a point for three decimal places, no grouping) and a whole percentage from 0 to 99. Choose your own reserve; 20% is just an example.</p>
        <p role="status" className="small">{minimumGB === null
          ? "Enter valid planned data and a reserve to see the minimum drive size."
          : <><strong>At least {format.format(minimumGB / 1000)} TB per drive</strong> before filesystem overhead, rounded up to the next whole GB when needed. Both data drives must meet this size. Choose larger drives to cover formatting, snapshots and other overhead.</>}</p>
      </details>
      <p className="small btn-row"><Link href="/best/mini-pcs-with-two-nvme-slots">Find mini PCs with two NVMe slots</Link></p>
    </section>
  );
}
