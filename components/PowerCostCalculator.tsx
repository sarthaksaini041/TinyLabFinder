"use client";

import { useState } from "react";
import { POWER_INPUT_LIMITS, powerCost, readPowerInput } from "../lib/power-cost";

type Schedule = { watts: string; hours: string };
const initial: Schedule = { watts: "", hours: "24" };
const energy = new Intl.NumberFormat("en", { maximumFractionDigits: 2 });
const money = new Intl.NumberFormat("en", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const amount = (v: number, f: Intl.NumberFormat) => v > 0 && v < 0.01 ? "<0.01" : f.format(v);

function readSchedule(schedule: Schedule, tariff: number | null) {
  const watts = readPowerInput(schedule.watts, POWER_INPUT_LIMITS.watts);
  const hours = readPowerInput(schedule.hours, POWER_INPUT_LIMITS.hours);
  return watts !== null && hours !== null ? powerCost(watts, hours, tariff) : null;
}

export function PowerCostCalculator() {
  const [a, setA] = useState(initial);
  const [b, setB] = useState(initial);
  const [rate, setRate] = useState("");
  const tariff = readPowerInput(rate, POWER_INPUT_LIMITS.tariff);
  const results = [readSchedule(a, tariff), readSchedule(b, tariff)];
  const invalidRate = rate.trim() !== "" && tariff === null;
  const annualDifference = results[0] && results[1] ? results[0].yearlyKwh - results[1].yearlyKwh : null;

  return (
    <section className="panel" id="power-cost" aria-labelledby="power-cost-title">
      <h2 id="power-cost-title" style={{ marginTop: 0 }}>Mini PC electricity cost calculator</h2>
      <p className="small">Enter measured average wall watts while the setup runs. Compare two PCs, or one PC on two schedules. For an always-on server, leave hours at 24.</p>
      <div className="two-col">
        {([{ name: "A", state: a, set: setA }, { name: "B", state: b, set: setB }] as const).map(({ name, state, set }) => (
          <fieldset className="field" key={name}>
            <legend>Setup {name}{name === "B" ? " (optional)" : ""}</legend>
            {(["watts", "hours"] as const).map((key) => {
              const id = `power-${name}-${key}`;
              const invalid = state[key].trim() !== "" && readPowerInput(state[key], POWER_INPUT_LIMITS[key]) === null;
              return (
                <div className="field" key={key}>
                  <label htmlFor={id}>{key === "watts" ? "Average wall power (W)" : "Hours running per day"}</label>
                  <input id={id} type="text" inputMode="decimal" maxLength={32} value={state[key]}
                    aria-invalid={invalid} aria-describedby={invalid ? `${id}-error` : undefined}
                    onChange={(e) => { const value = e.currentTarget.value; set((prev) => ({ ...prev, [key]: value })); }} />
                  {invalid && <span className="small" id={`${id}-error`}>Enter a number from 0 to {POWER_INPUT_LIMITS[key].toLocaleString("en")}.</span>}
                </div>
              );
            })}
          </fieldset>
        ))}
      </div>
      <div className="field">
        <label htmlFor="power-tariff">Electricity rate per kWh (optional)</label>
        <input id="power-tariff" type="text" inputMode="decimal" maxLength={32} value={rate}
          aria-invalid={invalidRate} aria-describedby="power-tariff-note"
          onChange={(e) => setRate(e.currentTarget.value)} />
        <span className="small muted" id="power-tariff-note">{invalidRate ? "Enter a rate from 0 to 10,000." : "Use your bill’s per-kWh rate in your own currency. Leave blank for energy only."}</span>
      </div>
      <div className="small" role="status">
        {!results.some(Boolean) ? <p>Add the measured watts and hours for at least one setup.</p> : (
          <>
            {results.map((result, i) => result && <p key={i}>
              <strong>Setup {i === 0 ? "A" : "B"}:</strong>{" "}
              {amount(result.yearlyKwh, energy)} kWh/year · {amount(result.monthlyKwh, energy)} kWh/month
              {result.yearlyCost !== null && result.monthlyCost !== null && (
                <> · {amount(result.yearlyCost, money)}/year · {amount(result.monthlyCost, money)}/month in your currency</>
              )}
            </p>)}
            {annualDifference !== null && (Math.abs(annualDifference) < 1e-9 ? <p>Both setups use the same energy on this schedule.</p> : (
              <p><strong>Setup {annualDifference < 0 ? "A" : "B"} uses {amount(Math.abs(annualDifference), energy)} kWh/year less</strong>
                {tariff !== null && <> ({amount(Math.abs(annualDifference * tariff), money)}/year less in your currency)</>}.</p>
            ))}
          </>
        )}
      </div>
      <p className="small muted">Monthly numbers average the yearly estimate. This excludes fixed charges and any power drawn during hours counted as off. For a full-day kWh meter reading, use that reading × 1000 ÷ 24 as average watts and enter 24 hours to include standby.</p>
    </section>
  );
}
