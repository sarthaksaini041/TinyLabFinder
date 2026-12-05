"use client";

import { useState } from "react";
import { COST_FIELDS, EMPTY_COSTS, readCost, summarizeListing, type ListingCosts } from "../lib/listing-cost";

const label = {
  price: "Listing price",
  shipping: "Shipping",
  parts: "Parts you still need",
  fees: "Taxes, duties and other fees",
};
const format = new Intl.NumberFormat("en", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const amount = (hundredths: number) => format.format(hundredths / 100);

export function ListingCostCalculator() {
  const [a, setA] = useState(EMPTY_COSTS);
  const [b, setB] = useState(EMPTY_COSTS);
  const first = summarizeListing(a);
  const second = summarizeListing(b);
  const difference = first.total === null || second.total === null ? null : first.total - second.total;
  const anyInput = [a, b].some((listing) => COST_FIELDS.some((key) => listing[key] !== ""));

  return (
    <section className="panel" id="listing-cost" aria-labelledby="listing-cost-title">
      <h2 id="listing-cost-title" style={{ marginTop: 0 }}>Compare what two listings will actually cost</h2>
      <p className="small" id="listing-cost-help">Use the same currency for both listings. Enter 0 for a cost you know doesn’t apply and leave unknown costs blank. Add the price of any RAM, SSD, power adapter or caddy you still need to buy.</p>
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
                  <input id={id} type="text" inputMode="decimal" autoComplete="off" maxLength={12} value={values[key]}
                    aria-invalid={invalid} aria-describedby={invalid ? `${id}-error` : undefined}
                    onChange={(e) => {
                      const value = e.currentTarget.value;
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
          </fieldset>
        ))}
      </div>
      <p className="small" role="status">{difference === null ? "Fill all costs for both listings to compare the totals." :
        difference === 0 ? <strong>Both listings have the same total.</strong> :
        <strong>Listing {difference < 0 ? "A" : "B"} costs {amount(Math.abs(difference))} less.</strong>}</p>
      <p className="small muted">Use charges from the listing or checkout and check any duties that may be due on delivery. Don’t enter shipping or fees twice if already included. This tool doesn’t check compatibility, calculate taxes, or convert currencies. Your amounts aren’t sent or saved by this calculator.</p>
      <button className="btn" type="button" disabled={!anyInput} onClick={() => { setA(EMPTY_COSTS); setB(EMPTY_COSTS); }}>Clear amounts</button>
    </section>
  );
}
