"use client";

import { useEffect, useRef, useState } from "react";
import { COST_FIELDS, EMPTY_COSTS, boundedCostInput, budgetDelta, listingPriceCap, partsBudget, partsBreakEven, readCost, summarizeListing, type ListingCosts } from "../lib/listing-cost";

const label = {
  price: "Listing price",
  shipping: "Shipping",
  parts: "Parts you still need",
  fees: "Taxes, duties and other fees",
};
const format = new Intl.NumberFormat("en", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const amount = (hundredths: number) => format.format(hundredths / 100);

function BudgetResult({ budget, listing }: { budget: string; listing: ListingCosts }) {
  const cap = listingPriceCap(budget, listing);
  if (cap.kind === "blank" || cap.kind === "invalid") return null;
  const allowance = partsBudget(budget, listing);
  if (allowance !== null) return <div className="small" role="status">
    <p><strong>Maximum for all missing parts: {amount(allowance)}.</strong>{" "}
      {allowance === 0 ? "Any extra cost puts this PC over budget." :
        "Include delivery and any extra taxes on the parts. Spending exactly this amount uses the full budget."}</p>
  </div>;
  const delta = budgetDelta(budget, listing);
  const verdict = delta === null ? null :
    delta.incomplete ? `Known costs are already at least ${amount(-delta.remaining)} over budget.` :
    delta.remaining === 0 ? "Exactly on budget." :
    delta.remaining > 0 ? `${amount(delta.remaining)} left in your budget.` : `${amount(-delta.remaining)} over budget.`;
  return <div className="small" role="status">{verdict && <p><strong>{verdict}</strong></p>}{(!verdict || cap.kind === "ready") && <p>{cap.kind === "ready" ? <strong>Maximum listing price within budget: {amount(cap.maxPrice)}</strong> :
    cap.kind === "over" ? <strong>Extras alone exceed the budget by at least {amount(cap.minimumOver)}.</strong> :
    cap.kind === "invalidExtra" ? "Correct the marked extra costs to see a maximum listing price." :
    "Enter shipping, parts and fees to see a maximum listing price. Use 0 only for a known zero."}</p>}</div>;
}

export function ListingCostCalculator() {
  const [a, setA] = useState(EMPTY_COSTS);
  const [b, setB] = useState(EMPTY_COSTS);
  const [budget, setBudget] = useState("");
  const inputs = useRef<Record<string, HTMLInputElement | null>>({});
  useEffect(() => {
    // React can preserve text typed into the server-rendered fields while our
    // initial state is still empty. Reconcile all nine before calculating.
    const read = (key: string) => boundedCostInput(inputs.current[key]?.value ?? "");
    const listing = (name: string): ListingCosts => ({
      price: read(name + "-price"), shipping: read(name + "-shipping"),
      parts: read(name + "-parts"), fees: read(name + "-fees"),
    });
    setA(listing("A")); setB(listing("B")); setBudget(read("budget"));
  }, []);
  const budgetInvalid = readCost(budget).status === "invalid";
  const first = summarizeListing(a);
  const second = summarizeListing(b);
  const parts = partsBreakEven(first, second);
  const difference = first.total === null || second.total === null ? null : first.total - second.total;
  const anyInput = budget !== "" || [a, b].some((listing) => COST_FIELDS.some((key) => listing[key] !== ""));

  return (
    <section className="panel" id="listing-cost" aria-labelledby="listing-cost-title">
      <h2 id="listing-cost-title" style={{ marginTop: 0 }}>Compare what two listings will actually cost</h2>
      <p className="small" id="listing-cost-help">Use the same currency for both listings. Enter 0 for a cost you know doesn’t apply and leave unknown costs blank. Comparing a barebones PC with a complete one? Leave just the missing parts cost blank to see how much you can spend on RAM, an SSD, an adapter or a caddy before the totals tie.</p>
      <details style={{ marginBottom: "1rem" }}>
        <summary>{budgetInvalid ? "Total budget: correct the invalid amount" :
          budget.trim() ? `Total budget: ${budget.trim()} (edit)` : "Set a total budget (optional)"}</summary>
        <div className="field">
          <label htmlFor="listing-budget">Total budget for one ready-to-use PC</label>
          <input id="listing-budget" type="text" inputMode="decimal" autoComplete="off" value={budget} ref={input => { inputs.current.budget = input; }}
            aria-invalid={budgetInvalid} aria-describedby={budgetInvalid ? "listing-budget-help listing-budget-error" : "listing-budget-help"}
            onChange={(e) => setBudget(boundedCostInput(e.currentTarget.value))} />
          <p className="small muted" id="listing-budget-help">For one listing, enter shipping and fees, then leave either the item price or the parts cost blank to find its limit. If fees change, update them before buying.</p>
          {budgetInvalid && <p className="field-error" id="listing-budget-error">Enter a nonnegative amount with up to 7 whole digits and 2 decimal places.</p>}
        </div>
      </details>
      <div className="two-col">
        {([{ name: "A", values: a, set: setA, result: first }, { name: "B", values: b, set: setB, result: second }] as const).map(({ name, values, set, result }) => (
          <fieldset key={name} aria-describedby="listing-cost-help" style={{ minWidth: 0, margin: 0 }}>
            <legend>Listing {name}</legend>
            {COST_FIELDS.map((key) => {
              const id = `listing-cost-${name}-${key}`;
              const invalid = readCost(values[key]).status === "invalid";
              return (
                <div className="field" key={key}>
                  <label htmlFor={id}>{label[key]}</label>
                  <input id={id} type="text" inputMode="decimal" autoComplete="off" value={values[key]} ref={input => { inputs.current[name + "-" + key] = input; }}
                    aria-invalid={invalid} aria-describedby={invalid ? `${id}-error` : undefined}
                    onChange={(e) => {
                      const value = boundedCostInput(e.currentTarget.value);
                      set((prev: ListingCosts) => ({ ...prev, [key]: value }));
                    }} />
                  {invalid && <div className="field-error" id={`${id}-error`}>Use a nonnegative amount with up to 7 whole digits and 2 decimal places, without thousands separators.</div>}
                </div>
              );
            })}
            <div className="small" role="status">
              {result.total !== null ? <p><strong>Ready-to-use total: {amount(result.total)}</strong></p> :
                result.subtotal !== null ? <p>Known subtotal: <strong>{amount(result.subtotal)}</strong><br />Still unknown: {result.unknown.map((key) => label[key].toLowerCase()).join(", ")}.</p> :
                result.invalid.length > 0 ? <p>Correct the marked amounts to see a subtotal.</p> : <p>Enter the listing price to start.</p>}
            </div>
            <BudgetResult budget={budget} listing={values} />
          </fieldset>
        ))}
      </div>
      <p className="small" role="status">{parts ? (
        parts.difference < 0 ? <strong>Listing {parts.name} already costs {amount(-parts.difference)} more before missing parts.</strong> :
        parts.difference === 0 ? <strong>Listing {parts.name} ties only if the missing parts cost zero. Any extra cost makes it more expensive.</strong> :
        <><strong>Listing {parts.name} is cheaper if its missing parts cost less than {amount(parts.difference)}.</strong> At that amount the totals tie. This assumes shipping and fees stay the same.</>
      ) : difference === null ? "Fill all costs for both listings to compare the totals." :
        difference === 0 ? <strong>Both listings have the same total.</strong> :
        <strong>Listing {difference < 0 ? "A" : "B"} costs {amount(Math.abs(difference))} less.</strong>}</p>
      <p className="small muted">Use charges from the listing or checkout and check any duties that may be due on delivery. Don’t enter shipping or fees twice if already included. This tool doesn’t check compatibility, calculate taxes, or convert currencies. Your amounts aren’t sent or saved by this calculator.</p>
      <button className="btn" type="button" disabled={!anyInput} onClick={event => {
        if (event.detail === 0 && document.activeElement === event.currentTarget) inputs.current["A-price"]?.focus();
        setA(EMPTY_COSTS); setB(EMPTY_COSTS); setBudget("");
      }}>Clear amounts</button>
    </section>
  );
}
