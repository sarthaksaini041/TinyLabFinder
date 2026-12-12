"use client";
import { useEffect, useRef, useState } from "react";
import { diagnoseNic, duration, planNic } from "../lib/nic-plan";

export function NicUpgradePlanner() {
  const [size, setSize] = useState("100"), [disk, setDisk] = useState("");
  const [current, setCurrent] = useState(1), [next, setNext] = useState(2.5), [path, setPath] = useState(1);
  const section = useRef<HTMLElement>(null);
  // Hydrate from the native controls: slow connections can leave them editable
  // before React takes over. Do not substitute the example for the user's rates.
  useEffect(() => {
    const root = section.current;
    if (!root) return;
    const read = (id: string) => root.querySelector<HTMLInputElement | HTMLSelectElement>(id)?.value;
    setSize(read("#nic-size") ?? "100");
    setDisk(read("#nic-disk") ?? "");
    setCurrent(Number(read("#nic-port-0") ?? 1));
    setNext(Number(read("#nic-port-1") ?? 2.5));
    setPath(Number(read("#nic-port-2") ?? 1));
  }, []);
  const plan = planNic(size, current, next, path, disk);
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
      {diagnosis && <p><strong>Proposed limits: {diagnosis.links.join(", ")}.</strong> {diagnosis.links.length > 1 && "These tie. Changing only one won’t raise the ceiling."}</p>}
      {diagnosis?.minimumPort != null && <p>Lowest listed port to reach the path and drive ceiling of {diagnosis.ceiling} MB/s: <strong>{diagnosis.minimumPort} Gb/s</strong>. {current >= diagnosis.minimumPort ? "Your current port already covers it." : "Check that both ends support this negotiated rate."}</p>}
      {!plan.storageKnown && <p>Drive speed is unknown: this comparison includes network limits only.</p>}
    </> : <p>Enter a positive size and, if supplied, a positive drive rate (up to 100000 each, with at most three decimal places). For example, type 1000 for one thousand or 1.000 for one; do not use thousands separators.</p>}</div>
    <p className="small muted">Use negotiated rates, not just the numbers on the boxes. Protocol overhead, CPU limits and small files are not modeled. For Windows shares, <a href="https://learn.microsoft.com/en-us/troubleshoot/windows-server/networking/slow-smb-file-transfer">Microsoft’s SMB guide</a> explains why sustained storage speed matters after caches fill.</p>
  </section>;
}
