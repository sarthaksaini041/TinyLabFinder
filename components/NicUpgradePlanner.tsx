"use client";
import { useEffect, useRef, useState } from "react";
import { copyDeadline, diagnoseNic, duration, planNic } from "../lib/nic-plan";

export function NicUpgradePlanner() {
  const [size, setSize] = useState("100"), [disk, setDisk] = useState("");
  const [current, setCurrent] = useState(1), [next, setNext] = useState(2.5), [path, setPath] = useState(1);
  const [minutes, setMinutes] = useState("");
  const section = useRef<HTMLElement>(null);
  // Hydrate from the native controls: slow connections can leave them editable
  // before React takes over. Do not substitute the example for the user's rates.
  useEffect(() => {
    const root = section.current;
    if (!root) return;
    const read = (id: string) => root.querySelector<HTMLInputElement | HTMLSelectElement>(id)?.value;
    setMinutes(read("#nic-minutes") ?? "");
    setSize(read("#nic-size") ?? "100");
    setDisk(read("#nic-disk") ?? "");
    setCurrent(Number(read("#nic-port-0") ?? 1));
    setNext(Number(read("#nic-port-1") ?? 2.5));
    setPath(Number(read("#nic-port-2") ?? 1));
  }, []);
  const plan = planNic(size, current, next, path, disk);
  const goal = copyDeadline(size, minutes, path, disk);
  const diagnosis = diagnoseNic(next, path, disk);
  const ports = [[current, setCurrent, "Current mini PC port"], [next, setNext, "Proposed mini PC port"], [path, setPath, "Slowest other link (switch or peer)"]] as const;
  return <section ref={section} className="panel" aria-labelledby="nic-plan-title" id="nic-upgrade">
    <h2 id="nic-plan-title">Would a faster Ethernet port help this copy?</h2>
    <p className="small">Compare one wired file copy before buying a NIC. Change only the mini PC port; keep the switch, receiving device and drives the same.</p>
    <div className="two-col">
      <div className="field"><label htmlFor="nic-size">Data to copy (decimal GB)</label><input id="nic-size" type="text" inputMode="decimal" defaultValue="100" onChange={e => setSize(e.target.value)} /></div>
      {ports.map(([value, setValue, label], i) => <div className="field" key={label}><label htmlFor={"nic-port-"+i}>{label} (Gb/s)</label>
        <select id={"nic-port-"+i} defaultValue={value} onChange={e => setValue(Number(e.target.value))}>{[0.1, 1, 2.5, 5, 10].map(x => <option key={x} value={x}>{x}</option>)}</select></div>)}
      <div className="field"><label htmlFor="nic-disk">Slower drive’s sustained speed (MB/s, optional)</label><input id="nic-disk" type="text" inputMode="decimal" defaultValue="" onChange={e => setDisk(e.target.value)} aria-describedby="nic-disk-help" /></div>
    </div>
    <p id="nic-disk-help" className="small muted">Use the lower of a local source read and destination write measurement, not the speed of the existing network copy. Leave blank if unknown.</p>
    <div role="status" className="small">{plan ? <>
      <p><strong>Current: {duration(plan.oldSeconds)}. Proposed: {duration(plan.newSeconds)}.</strong> Ideal transfer times, rounded up to whole seconds; real copies can take longer.</p>
      <p>{plan.newRate === plan.oldRate ? "No change in the modeled ceiling. A different mini PC port alone does not improve it." : plan.newRate > plan.oldRate ? "The proposed port raises the modeled ceiling." : "The proposed port lowers the modeled ceiling."} Current: {plan.oldRate} MB/s; proposed: {plan.newRate} MB/s.</p>
      {!plan.storageKnown && <p>Drive speed is unknown: this comparison includes network limits only.</p>}
    </> : !size.trim() && diagnosis ? <p>Enter a file size for transfer times. The bottleneck check does not need it.</p> : <p>Enter a positive size and, if supplied, a positive drive rate (up to 100000 each, with at most three decimal places). For example, type 1000 for one thousand or 1.000 for one; do not use thousands separators.</p>}
      {(plan || !size.trim()) && <>
      {diagnosis && <p><strong>Proposed limits: {diagnosis.links.join(", ")}.</strong> {diagnosis.links.length > 1 && "These tie. Changing only one won’t raise the ceiling."}</p>}
      {diagnosis?.minimumPort != null && <p>Lowest listed port to reach the path and drive ceiling of {diagnosis.ceiling} MB/s: <strong>{diagnosis.minimumPort} Gb/s</strong>. {current >= diagnosis.minimumPort ? "Your current port already covers it." : "Check that both ends support this negotiated rate."}</p>}
        {!size.trim() && !disk.trim() && <p>Drive speed is unknown: only network limits are shown.</p>}
      </>}
    </div>
    <details>
      <summary>Which Ethernet port could meet a copy deadline?</summary>
      <p className="small" id="nic-goal-help">Use the data size, other link and optional drive rate above. Compare all listed port speeds, not just the selected pair. This is a theoretical minimum, not a guarantee.</p>
      <div className="field"><label htmlFor="nic-minutes">Copy deadline (whole minutes)</label>
        <input id="nic-minutes" type="text" inputMode="numeric" autoComplete="off" aria-describedby="nic-goal-help nic-goal-result"
          onChange={e => setMinutes(e.currentTarget.value)} /></div>
      <p className="small" id="nic-goal-result" role="status">{!goal ?
        "Enter a positive file size above, a valid drive rate if known and 1 to 99999 whole minutes." : <>
        Required average: <strong>{goal.required} MB/s</strong> (rounded up to 0.001 MB/s).{" "}
        {goal.port === null ? "Even 10 Gb/s is below the required rate. Allow more time or reduce the amount to copy." :
          goal.limits.length ? <>A port upgrade alone cannot meet this deadline. Below the required rate: <strong>{goal.limits.join(" and ")}</strong>.</> :
          <>Lowest listed port at line rate: <strong>{goal.port} Gb/s</strong>. {current >= goal.port ? "Your current port already reaches that rating." : "The current port is too slow."} {goal.tight && "At this minimum there is no margin for overhead."}</>}
        {goal.unknown && " Drive speed is unknown."} Allow time for overhead and check a real copy.
      </>}</p>
    </details>
    <p className="small muted">Use negotiated rates, not just the numbers on the boxes. Protocol overhead, CPU limits and small files are not modeled. For Windows shares, <a href="https://learn.microsoft.com/en-us/troubleshoot/windows-server/networking/slow-smb-file-transfer">Microsoft’s SMB guide</a> explains why sustained storage speed matters after caches fill.</p>
  </section>;
}
