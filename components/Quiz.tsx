"use client";
import Link from "next/link";
import { useLayoutEffect, useMemo, useRef, useState } from "react";
import { newestCpu } from "../lib/catalog";
import { DEFAULT_ANSWERS, needsCombinedDriveCheck, recommend, type Answers } from "../lib/quiz";
import { track } from "./analytics/track";

type Q<K extends keyof Answers> = { key: K; label: string; options: [Answers[K], string][] };
const QUESTIONS: [Q<"use">, Q<"ram">, Q<"drives">, Q<"network">, Q<"media">, Q<"priority">] = [
  { key: "use", label: "What is it mainly for?", options: [["general", "General home server (Docker, Home Assistant, Pi-hole)"], ["proxmox", "Proxmox / several VMs"], ["media", "Plex or Jellyfin"], ["router", "Router / firewall (OPNsense, pfSense)"], ["storage", "Small SSD NAS / backups"]] },
  { key: "ram", label: "How much RAM do you want to be able to install?", options: [[16, "16 GB is plenty"], [32, "32 GB"], [64, "64 GB"]] },
  { key: "drives", label: "How many internal drives?", options: [[1, "One is fine"], [2, "Two (mirror or boot + data)"], [3, "Three"]] },
  { key: "network", label: "Networking?", options: [["1g", "One 1 GbE port is fine"], ["second-port", "A second port without USB"], ["2.5g", "2.5GbE or faster"], ["10g", "10GbE"]] },
  { key: "media", label: "Hardware video transcoding?", options: [["none", "Not needed / not sure"], ["hevc", "4K HEVC (most 4K HDR files)"], ["av1", "AV1 too"]] },
  { key: "priority", label: "Sort results by", options: [["cost", "Older models first (not ranked by price)"], ["newest", "Newest first"]] },
];

// Native radios work before hydration. Read back the option's original type
// (numeric RAM/drive counts, strings elsewhere), not an unchecked DOM cast.
function readQuizAnswers(form: HTMLFormElement): Answers {
  const fields = new FormData(form);
  const answers = { ...DEFAULT_ANSWERS };
  function read<K extends keyof Answers>(q: Q<K>) {
    const selected = q.options.find(([v]) => String(v) === fields.get(q.key));
    if (selected) answers[q.key] = selected[0];
  }
  for (const q of QUESTIONS) read(q);
  return answers;
}

export function Quiz() {
  const [a, setA] = useState<Answers>(DEFAULT_ANSWERS);
  const form = useRef<HTMLFormElement>(null);
  const [ready, setReady] = useState(false);
  useLayoutEffect(() => {
    if (form.current) setA(readQuizAnswers(form.current));
    setReady(true);
  }, []);
  const r = useMemo(() => recommend(a), [a]);
  const set = <K extends keyof Answers>(k: K, v: Answers[K]) => { setA((p) => ({ ...p, [k]: v })); track("filter_change", { filter: `quiz_${k}` }); };
  return (
    <div className="quiz">
      <p className="quiz__jump small"><a href="#quiz-results">{r.matches.length} matching {r.matches.length === 1 ? "model" : "models"}: see results ↓</a></p>
      <form ref={form} onReset={() => setA(DEFAULT_ANSWERS)} className="panel quiz__form" onSubmit={(e) => e.preventDefault()}>
        {QUESTIONS.map((q) => (
          <fieldset key={q.key}>
            <legend>{q.label}</legend>
            {q.options.map(([v, label]) => (
              <label key={String(v)} className="check">
                <input type="radio" name={q.key} value={String(v)} defaultChecked={DEFAULT_ANSWERS[q.key] === v} onInput={() => set(q.key, v as never)} /> {label}
              </label>
            ))}
          </fieldset>
        ))}
        <div className="btn-row"><button className="btn" type="reset">Reset answers</button></div>
      </form>
      <section id="quiz-results" aria-live="polite" aria-label="Results">
        <h2 style={{ marginTop: 0 }}>{r.matches.length ? `${r.matches.length} ${r.matches.length === 1 ? "model fits" : "models fit"}` : "No model meets every requirement"}</h2>
        {!ready && <p className="small muted">Showing the starting list. Your choices update the results once the quiz loads.</p>}
        {r.rules.length > 0 && <p className="small muted">Requirements: {r.rules.join(" · ")}</p>}
        {needsCombinedDriveCheck(a) &&
          <p className="small muted">A network card can take the space of a 2.5-inch drive. Where that conflict is documented, only the remaining drives count.</p>}
        {a.drives === 3 &&
          <p className="small muted">The OptiPlex 7080 Micro is not counted as a three-drive match. Dell lists two M.2 SSDs, but not both together with a 2.5-inch drive. <Link href="/guides/mini-pc-nvme-ssd-upgrade#three-drive-configurations">Check the documented storage configurations</Link>. The <Link href="/models/hp-elitedesk-800-g6-mini">HP EliteDesk 800 G6 Mini</Link> is also excluded: HP documents two M.2 SSDs or use of the 2.5-inch bay, not all three drives together on the listed configurations.</p>}
        <ul className="cards">
          {r.matches.map(({ model: m, met }) => (
            <li key={m.slug} className="card">
              <Link className="card__title" href={`/models/${m.slug}`}>{m.name}</Link>
              <span className="small muted">{m.released} · {newestCpu(m).generation}</span>
              {met.length > 0 && <ul className="small ticks">{met.map((x) => <li key={x}>✓ {x}</li>)}</ul>}
            </li>
          ))}
        </ul>
        {!r.matches.length && r.nearMisses.length > 0 && (
          <>
            <h3>Closest: each misses one requirement</h3>
            <ul className="cards">
              {r.nearMisses.map(({ model: m, missed }) => (
                <li key={m.slug} className="card">
                  <Link className="card__title" href={`/models/${m.slug}`}>{m.name}</Link>
                  <span className="small">✗ {missed[0]}</span>
                </li>
              ))}
            </ul>
          </>
        )}
        {r.matches.length > 1 && (
          <p><Link className="btn btn--primary" href={`/compare?m=${r.matches.slice(0, 3).map((x) => x.model.slug).join(",")}`}>Compare the top {Math.min(3, r.matches.length)} →</Link></p>
        )}
      </section>
    </div>
  );
}
