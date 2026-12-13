"use client";

import { useEffect, useRef, useState } from "react";
import { boundedCostInput, readCost } from "../lib/listing-cost";
import { alwaysOnBudget, dailyModeCost, electricityPayback, ownershipEstimate, POWER_INPUT_LIMITS, powerCost, readPowerInput, readPowerMeter } from "../lib/power-cost";

type Schedule = { mode: "watts" | "meter" | "split"; activeHours: string; activeWatts: string; standbyWatts: string; watts: string; hours: string; meterKwh: string; measuredHours: string };
const initial: Schedule = { mode: "watts", activeHours: "24", activeWatts: "", standbyWatts: "", watts: "", hours: "24", meterKwh: "", measuredHours: "" };
const labels = { activeWatts: "Active wall power (W)", standbyWatts: "Standby wall power (W)", watts: "Average wall power (W)", hours: "Hours running per day", meterKwh: "Energy used during measurement (kWh)", measuredHours: "Measurement duration (hours)" } as const;
const energy = new Intl.NumberFormat("en", { maximumFractionDigits: 2 });
const money = new Intl.NumberFormat("en", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const amount = (v: number, f: Intl.NumberFormat) => v > 0 && v < 0.01 ? "<0.01" : f.format(v);

function readMeter(schedule: Schedule) {
  return readPowerMeter(schedule.meterKwh, schedule.measuredHours);
}

function readSchedule(schedule: Schedule, tariff: number | null) {
  if (schedule.mode === "split") return dailyModeCost(schedule.activeWatts, schedule.standbyWatts, schedule.activeHours, tariff);
  const watts = schedule.mode === "meter" ? readMeter(schedule).watts : readPowerInput(schedule.watts, POWER_INPUT_LIMITS.watts);
  const hours = readPowerInput(schedule.hours, POWER_INPUT_LIMITS.hours);
  return watts !== null && hours !== null ? powerCost(watts, hours, tariff) : null;
}

export function PowerCostCalculator() {
  const panel = useRef<HTMLElement>(null);
  const [a, setA] = useState(initial);
  const [b, setB] = useState(initial);
  const [rate, setRate] = useState("");
  const [monthly, setMonthly] = useState("");
  const budget = alwaysOnBudget(monthly, rate);
  const [years, setYears] = useState("");
  const [prices, setPrices] = useState(["", ""]);
  // Native controls can be edited before the calculator becomes interactive.
  // Read the prerendered fields once, instead of discarding a visible choice.
  useEffect(() => {
    const root = panel.current;
    if (!root) return;
    for (const [name, set] of [["A", setA], ["B", setB]] as const) {
      const selected = root.querySelector<HTMLSelectElement>(`#power-${name}-mode`)?.value;
      const mode = selected === "meter" || selected === "split" ? selected : "watts";
      const watts = root.querySelector<HTMLInputElement>(`#power-${name}-watts`)?.value ?? "";
      const hours = root.querySelector<HTMLInputElement>(`#power-${name}-hours`)?.value ?? "24";
      if (mode !== initial.mode || watts !== initial.watts || hours !== initial.hours) {
        set((current) => ({ ...current, mode, watts, hours }));
      }
    }
    setMonthly(boundedCostInput(root.querySelector<HTMLInputElement>("#power-budget-value")?.value ?? ""));
    setYears(root.querySelector<HTMLInputElement>("#power-years")?.value ?? "");
    const rawRate = root.querySelector<HTMLInputElement>("#power-tariff")?.value;
    if (rawRate) setRate(rawRate);
    setPrices(["A", "B"].map(name => boundedCostInput(root.querySelector<HTMLInputElement>(`#power-price-${name}`)?.value ?? "")));
  }, []);
  const tariff = readPowerInput(rate, POWER_INPUT_LIMITS.tariff);
  const results = [readSchedule(a, tariff), readSchedule(b, tariff)];
  const invalidRate = rate.trim() !== "" && tariff === null;
  const annualDifference = results[0] && results[1] ? results[0].yearlyKwh - results[1].yearlyKwh : null;

  const estimate = ownershipEstimate(years, prices[0], prices[1], results[0]?.yearlyCost ?? null, results[1]?.yearlyCost ?? null);
  const payback = electricityPayback(prices[0], prices[1], annualDifference, tariff);

  return (
    <section ref={panel} className="panel" id="power-cost" aria-labelledby="power-cost-title">
      <h2 id="power-cost-title" style={{ marginTop: 0 }}>Mini PC electricity cost calculator</h2>
      <p className="small">Compare two PCs or two schedules. Enter average wall watts directly or use the energy recorded by a plug-in meter. For an always-on server, leave hours at 24. Write 1000 for one thousand and 1.000 for one. Don’t use thousands separators.</p>
      <div className="two-col">
        {([{ name: "A", state: a, set: setA }, { name: "B", state: b, set: setB }] as const).map(({ name, state, set }) => (
          <fieldset className="field" key={name}>
            <legend>Setup {name}{name === "B" ? " (optional)" : ""}</legend>
            <div className="field">
              <label htmlFor={`power-${name}-mode`}>Measurement type</label>
              <select id={`power-${name}-mode`} defaultValue={state.mode} onChange={(e) => {
                const value = e.currentTarget.value;
                const mode = value === "meter" || value === "split" ? value : "watts";
                set((prev) => ({ ...prev, mode }));
              }}>
                <option value="watts">Average wall watts</option>
                <option value="meter">Meter energy and duration</option>
                <option value="split">Active and standby watts</option>
              </select>
            </div>
            {(state.mode === "meter" ? (["meterKwh", "measuredHours", "hours"] as const) : state.mode === "split" ? (["activeWatts", "standbyWatts", "hours"] as const) : (["watts", "hours"] as const)).map((key) => {
              const id = `power-${name}-${key}`;
              // Active time in a full-day split is not the running time in the other modes.
              const field = key === "hours" && state.mode === "split" ? "activeHours" : key;
              const limit = key === "activeWatts" || key === "standbyWatts" ? POWER_INPUT_LIMITS.watts : POWER_INPUT_LIMITS[key];
              const input = readPowerInput(state[field], limit);
              const invalid = state[field].trim() !== "" && (input === null || (key === "measuredHours" && input === 0));
              return (
                <div className="field" key={field}>
                  <label htmlFor={id}>{state.mode === "split" && key === "hours" ? "Active hours per day" : labels[key]}</label>
                  <input id={id} type="text" inputMode="decimal" defaultValue={state[field]}
                    aria-invalid={invalid} aria-describedby={invalid ? `${id}-error` : undefined}
                    onChange={(e) => { const value = e.currentTarget.value; set((prev) => ({ ...prev, [field]: value })); }} />
                  {invalid && <span className="small" id={`${id}-error`}>{key === "measuredHours" ? "Enter hours greater than 0, up to 8760, without thousands separators (32 characters max)." : `Enter a number from 0 to ${limit}, without thousands separators (32 characters max).`}</span>}
                </div>
              );
            })}
            {state.mode === "split" && <p className="small muted">The rest of the 24-hour day is in standby. Use separate wall measurements for each mode, not a meter average that already includes both. An unused mode can be left blank.</p>}
            {state.mode === "meter" && (() => {
              const meter = readMeter(state);
              if (meter.watts !== null) return <p className="small" role="status">Meter average: <strong>{amount(meter.watts, energy)} W</strong></p>;
              if (meter.kwh !== null && meter.duration !== null && meter.duration > 0) {
                return <p className="small" role="status">These readings imply more than 10,000 W. Check the units and duration.</p>;
              }
              return <p className="small muted">Enter kWh used during the interval, not the meter’s lifetime total.</p>;
            })()}
          </fieldset>
        ))}
      </div>
      <div className="field">
        <label htmlFor="power-tariff">Electricity rate per kWh (optional)</label>
        <input id="power-tariff" type="text" inputMode="decimal" defaultValue={rate}
          aria-invalid={invalidRate} aria-describedby="power-tariff-note"
          onChange={(e) => setRate(e.currentTarget.value)} />
        <span className="small muted" id="power-tariff-note">{invalidRate ? "Enter a rate from 0 to 10000, without thousands separators (32 characters max)." : "Use your bill’s per-kWh rate in your own currency. Leave blank for energy only."}</span>
      </div>
      <div className="small" role="status">
        {!results.some(Boolean) ? <p>Enter a power measurement and daily hours for at least one setup.</p> : (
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
                {tariff === 0 ? <> (same electricity cost at a zero rate)</> : tariff !== null && <> ({amount(Math.abs(annualDifference * tariff), money)}/year less in your currency)</>}.</p>
            ))}
          </>
        )}
      </div>
      <details id="power-budget">
        <summary>How many watts fit my monthly budget for a 24/7 server?</summary>
        <div className="field">
          <label htmlFor="power-budget-value">Monthly electricity budget for this PC</label>
          <input id="power-budget-value" type="text" inputMode="decimal" autoComplete="off"
            value={monthly} onChange={e => setMonthly(boundedCostInput(e.currentTarget.value))}
            aria-invalid={budget.kind === "invalid"} aria-describedby="power-budget-result power-budget-note" />
        </div>
        <p className="small" role="status" id="power-budget-result">
          {budget.kind === "blank" ? "Enter your budget in the same currency as the rate above." :
            budget.kind === "invalid" ? "Use up to 7 whole digits and 2 decimal places, without thousands separators." :
            budget.kind === "rate" ? "Enter a valid electricity rate above." :
            budget.kind === "free" ? "At a zero rate there is no finite watt limit from energy charges." :
            budget.kind === "above" ? "The budget allows more than this calculator’s 10,000 W range." :
            <><strong>{energy.format(budget.watts)} W</strong> is the highest whole-watt average within budget.</>}
        </p>
        <p className="small muted" id="power-budget-note">Compare with average wall power, not the adapter rating. This uses the rate above and 730 hours per month (365 days ÷ 12 × 24 hours), independent of setups A and B. Longer months can cost more. Fixed charges are excluded.</p>
      </details>
      <details id="power-payback">
        <summary>Compare upfront and electricity costs over time</summary>
        <p className="small" id="power-price-help">Use the same currency as your electricity rate. Include shipping, taxes and missing parts in each price. Enter 0 only for a known zero, or leave unknown prices blank.</p>
        <div className="two-col">
          {["A", "B"].map((name, i) => {
            const invalid = readCost(prices[i]).status === "invalid";
            const id = `power-price-${name}`;
            return <div className="field" key={name}>
              <label htmlFor={id}>Setup {name} upfront price</label>
              <input type="text" inputMode="decimal" autoComplete="off" id={id} value={prices[i]}
                aria-invalid={invalid} aria-describedby={invalid ? id + "-error" : "power-price-help"}
                onChange={e => { const value = boundedCostInput(e.currentTarget.value); setPrices(old => old.map((n, j) => i === j ? value : n)); }} />
              {invalid && <p className="field-error" id={id + "-error"}>Use up to 7 whole digits and 2 decimal places, without thousands separators.</p>}
            </div>;
          })}
        </div>
        <p role="status" className="small">{payback.kind === "invalid" ? "Correct the marked prices." :
          payback.kind === "missing" ? "Enter both upfront prices to compare payback." :
          payback.kind === "schedule" ? "Enter both power schedules and a valid electricity rate above." :
          payback.kind === "samePrice" ? "No extra upfront cost: the two prices match." :
          payback.kind === "noSavings" ? `Setup ${payback.pricier} costs more upfront and has no electricity savings to recover the difference.` :
          <>Setup {payback.pricier} costs {money.format(payback.premium)} more upfront and saves {amount(payback.savings, money)} per year in electricity. <strong>Simple payback: about {amount(payback.years, energy)} {energy.format(payback.years) === "1" ? "year" : "years"}.</strong></>}</p>
        <p className="small muted">Divide the extra price by annual electricity savings. This assumes the schedules and rate stay constant. It ignores repairs, financing and resale value. Compare the result with how long you expect to use the PC. <a href="https://www.energy.gov/sites/default/files/2023-03/PH_FR_TSD_2023-03-31.pdf#page=144">DOE simple payback method (PDF)</a>.</p>
        <div className="field">
          <label htmlFor="power-years">How many years will you keep the PC?</label>
          <input id="power-years" type="text" inputMode="numeric" autoComplete="off" defaultValue={years}
            aria-invalid={estimate.kind === "invalid"} aria-describedby="power-total"
            onChange={e => setYears(e.currentTarget.value)} />
        </div>
        <p role="status" className="small" id="power-total">
          {estimate.kind === "ready" ? <>
            Upfront plus electricity over {estimate.years} {estimate.years === 1 ? "year" : "years"} in your currency:
            {" "}A: {money.format(estimate.totalA / 100)} · B: {money.format(estimate.totalB / 100)}.{" "}
            <strong>{estimate.totalA === estimate.totalB ? "Same estimated total to two decimal places." :
              <>Setup {estimate.totalA < estimate.totalB ? "A" : "B"} costs {money.format(Math.abs(estimate.totalA - estimate.totalB) / 100)} less.</>}</strong>
          </> : estimate.kind === "incomplete" ? "Enter both schedules, electricity rate and both prices to see totals." :
          "Enter a whole number from 1 to 20 for a cost comparison."}
        </p>
        <p className="small muted">Each total adds the upfront price to annual electricity cost multiplied by years. Electricity is rounded once at the end. The same assumptions as payback apply, with no discounting. <a href="https://www1.eere.energy.gov/education/pdfs/lesson301.pdf#page=14">DOE energy calculation (PDF)</a>.</p>
      </details>
      <p className="small muted">Monthly numbers average the yearly estimate. Fixed charges are excluded. The average-watts and meter modes exclude power during hours counted as off. If a full-day meter reading includes standby, enter its duration and use 24 daily hours so standby stays in the estimate.</p>
    </section>
  );
}
