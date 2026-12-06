"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { CATALOG, newestCpu } from "../lib/catalog";
import type { Price } from "../lib/finder";
import { MARKETPLACES, type MarketplaceId } from "../lib/listings";
import { DEFAULT_ANSWERS, recommend, type Answers } from "../lib/quiz";
import { absoluteUrl } from "../lib/site";
import { track } from "./analytics/track";
import { MarketSelector } from "./MarketSelector";
import { ShareLinks } from "./ShareLinks";
import { useMarketPrices } from "./useMarketPrices";

type Q<K extends keyof Answers> = { key: K; label: string; options: [Answers[K], string][] };
const QUESTIONS: [Q<"use">, Q<"ram">, Q<"drives">, Q<"network">, Q<"media">, Q<"priority">] = [
  { key: "use", label: "What is it mainly for?", options: [["general", "General home server (Docker, Home Assistant, Pi-hole)"], ["proxmox", "Proxmox / several VMs"], ["media", "Plex or Jellyfin"], ["router", "Router / firewall (OPNsense, pfSense)"], ["storage", "Small SSD NAS / backups"]] },
  { key: "ram", label: "How much RAM do you want to install?", options: [[16, "16 GB"], [32, "32 GB"], [64, "64 GB"]] },
  { key: "drives", label: "How many internal drives?", options: [[1, "One"], [2, "Two (mirror or boot + data)"], [3, "Three"]] },
  { key: "network", label: "What networking do you need?", options: [["1g", "One 1 GbE port is fine"], ["second-port", "A second port without USB"], ["2.5g", "2.5GbE or faster without USB"], ["10g", "10GbE"]] },
  { key: "media", label: "What hardware video decoding do you need?", options: [["none", "No codec preference / not sure"], ["hevc", "4K HEVC (most 4K HDR files)"], ["av1", "AV1"]] },
  { key: "priority", label: "What matters most to you?", options: [["cost", "Lowest observed asking price"], ["newest", "Newest CPU options"]] },
];

const RESULT_STEP = QUESTIONS.length;
function queryFor(answers: Answers) {
  return new URLSearchParams(Object.entries({ ...answers, results: "1" }).map(([key, value]) => [key, String(value)]).map(([key, value]) => [key, String(value)])).toString();
}

export function Quiz({ initialPrices, initialMarket }: { initialPrices: Record<string, Price>; initialMarket: MarketplaceId }) {
  const [answers, setAnswers] = useState<Answers>(DEFAULT_ANSWERS);
  const [step, setStep] = useState(0);
  const focus = useRef<HTMLHeadingElement>(null);
  const { prices, marketplace, setMarketplace } = useMarketPrices({ prices: initialPrices, images: {}, market: initialMarket });
  const results = useMemo(() => recommend(answers, CATALOG, prices), [answers, prices]);
  const picks = (results.matches.length ? results.matches : results.nearMisses).slice(0, 3);
  const pricedMatches = picks.some(({ model }) => Boolean(prices[model.slug]));
  const question = QUESTIONS[step];
  const shareUrl = absoluteUrl(`/which-mini-pc?${queryFor(answers)}`);

  useEffect(() => {
    const sync = () => {
      const params = new URLSearchParams(window.location.search);
      const input = Object.fromEntries(QUESTIONS.flatMap((q) => {
        const match = q.options.find(([value]) => String(value) === params.get(q.key));
        return match ? [[q.key, match[0]]] : [];
      }));
      setAnswers({ ...DEFAULT_ANSWERS, ...input });
      setStep(params.get("results") === "1" ? RESULT_STEP : 0);
    };
    sync();
    window.addEventListener("popstate", sync);
    return () => window.removeEventListener("popstate", sync);
  }, []);

  function move(next: number) {
    setStep(next);
    if (next === RESULT_STEP) window.history.replaceState(null, "", `/which-mini-pc?${queryFor(answers)}`);
    else if (window.location.search) window.history.replaceState(null, "", "/which-mini-pc");
    requestAnimationFrame(() => focus.current?.focus());
  }

  return (
    <div className="quiz-stepper">
      {question ? (
        <form className="panel quiz-stepper__form" onSubmit={(e) => { e.preventDefault(); move(step + 1); }}>
          <p className="small muted quiz-stepper__progress">Step {step + 1} of {RESULT_STEP}</p>
          <h2 tabIndex={-1} ref={focus} id="quiz-question">{question.label}</h2>
          <fieldset aria-labelledby="quiz-question">
            {question.options.map(([value, label]) => (
              <label key={String(value)} className="check">
                <input type="radio" name={question.key} checked={answers[question.key] === value} onChange={() => {
                  setAnswers((current) => ({ ...current, [question.key]: value }));
                  track("filter_change", { filter: `quiz_${question.key}` });
                }} />
                {label}
              </label>
            ))}
          </fieldset>
          <div className="btn-row">
            {step > 0 && <button className="btn" type="button" onClick={() => move(step - 1)}>Back</button>}
            <button className="btn btn--primary" type="submit">{step === RESULT_STEP - 1 ? "See my picks" : "Continue"}</button>
          </div>
        </form>
      ) : (
        <section aria-labelledby="quiz-results-title">
          <h2 ref={focus} tabIndex={-1} id="quiz-results-title">{results.matches.length ? "Your mini PC picks" : "No model meets every requirement"}</h2>
          <MarketSelector value={marketplace} onChange={setMarketplace} />
          {results.rules.length > 0 && <p className="small muted">Requirements: {results.rules.join(" · ")}</p>}
          {answers.priority === "cost" && <p className="small muted">{pricedMatches
            ? `Lowest current asking prices on ${MARKETPLACES[marketplace].label} first. Models without prices follow by age.`
            : "Recent prices are unavailable for these picks. Older models appear first."}</p>}
          {!results.matches.length && picks.length > 0 && <p>Each alternative misses one requirement, shown below.</p>}
          {!picks.length && <p>Change one or more requirements to find a match.</p>}
          <ul className="cards quiz-picks">
            {picks.map(({ model, met, missed }, index) => {
              const price = prices[model.slug];
              const formatted = price ? new Intl.NumberFormat("en", { style: "currency", currency: price.currency }).format(price.min) : null;
              return (
                <li key={model.slug} className="card">
                  <span className={`badge ${index === 0 && results.matches.length ? "badge--high" : ""}`}>{index === 0 && results.matches.length ? "Top pick" : "Alternative"}</span>
                  <h3 className="card__title"><Link href={`/models/${model.slug}`}>{model.name}</Link></h3>
                  <span className="small muted">{model.released} · {newestCpu(model).generation}</span>
                  {formatted
                    ? <p><strong>From {formatted}</strong> <span className="small muted">on {MARKETPLACES[marketplace].label}</span></p>
                    : <p className="small muted">No recent asking price</p>}
                  {met.length > 0 && <ul className="small ticks">{met.map((rule) => <li key={rule}>✓ {rule}</li>)}</ul>}
                  {missed.length > 0 && <p className="small"><strong>Unmet:</strong> {missed[0]}</p>}
                </li>
              );
            })}
          </ul>
          <div className="btn-row">
            {picks.length > 1 && <Link className="btn btn--primary" href={`/compare?m=${picks.map(({ model }) => model.slug).join(",")}`}>Compare these picks</Link>}
            <button className="btn" type="button" onClick={() => move(RESULT_STEP - 1)}>Edit answers</button>
            <button className="btn" type="button" onClick={() => { setAnswers(DEFAULT_ANSWERS); move(0); }}>Start over</button>
          </div>
          <ShareLinks url={shareUrl} title="My TinyLab Finder quiz results" label="Share quiz results" />
        </section>
      )}
    </div>
  );
}
