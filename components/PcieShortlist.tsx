"use client";

import Link from "next/link";
import { useId, useLayoutEffect, useRef, useState } from "react";
import { comparisonHref, PCIE_SHORTLIST_MAX, toggleShortlist } from "../lib/shortlist";

type Option = { slug: string; name: string };

export function PcieShortlist({ options }: { options: Option[] }) {
  const id = useId();
  const [selected, setSelected] = useState<string[]>([]);
  const fieldset = useRef<HTMLFieldSetElement>(null);
  const firstChoiceRef = useRef<HTMLInputElement>(null);
  const returnFocus = useRef(false);
  const overLimit = selected.length > PCIE_SHORTLIST_MAX;
  const href = overLimit ? null : comparisonHref(selected);
  useLayoutEffect(() => {
    // Native checkboxes can change before hydration. Never pick a subset
    // on the buyer’s behalf if they already checked more than three.
    const checked = fieldset.current?.querySelectorAll<HTMLInputElement>("input:checked");
    if (checked?.length) setSelected(Array.from(checked, input => input.value));
  }, []);
  useLayoutEffect(() => {
    if (selected.length !== 0 || !returnFocus.current) return;
    returnFocus.current = false;
    firstChoiceRef.current?.focus();
  }, [selected.length]);
  return (
    <section aria-labelledby={`${id}-title`}>
      <h2 id={`${id}-title`}>Compare your PCIe shortlist</h2>
      <fieldset ref={fieldset} className="shortlist-options" aria-describedby={`${id}-status`}>
        <legend className="small">Choose two or three models from this list.</legend>
        <div className="shortlist-options__grid">
          {options.map(({ slug, name }, index) => {
            const checked = selected.includes(slug);
            return (
              <label className="check" key={slug}>
                <input
                  type="checkbox"
                  value={slug}
                  ref={index === 0 ? firstChoiceRef : undefined}
                  checked={checked}
                  disabled={!checked && selected.length >= PCIE_SHORTLIST_MAX}
                  onChange={() => setSelected((current) => toggleShortlist(current, slug))}
                />
                {name}
              </label>
            );
          })}
        </div>
      </fieldset>
      <div className="btn-row shortlist-actions">
        {href ? <Link className="btn btn--primary" href={href}>Compare selected models</Link>
          : <button className="btn btn--primary" type="button" disabled>Compare selected models</button>}
        <span id={`${id}-status`} className="small muted" aria-live="polite">
          {overLimit ? `${selected.length} selected · Reduce to ${PCIE_SHORTLIST_MAX} or fewer to compare` :
            `${selected.length} of ${PCIE_SHORTLIST_MAX} selected`}
          {selected.length === 1 ? " · Select one more to compare" :
            selected.length === PCIE_SHORTLIST_MAX ? " · Remove one to choose another" : ""}
        </span>
        {selected.length > 0 && <button className="btn" type="button" onClick={(event) => {
          returnFocus.current = event.detail === 0;
          setSelected([]);
        }}>Clear selection</button>}
      </div>
    </section>
  );
}
