"use client";

import Link from "next/link";
import { useId, type ReactNode } from "react";
import { glossaryEntry, type GlossaryId } from "../data/glossary";

export function GlossaryTerm({ term, children }: { term: GlossaryId; children?: ReactNode }) {
  const id = useId();
  const [, name, definition] = glossaryEntry(term);
  return (
    <>
      <button className="glossary-term" type="button" popoverTarget={id} aria-label={`Define ${name}`}>
        {children ?? name}
      </button>
      <span className="glossary-definition" id={id} popover="auto">
        <strong>{name}</strong>
        <span>{definition}</span>
        <Link href={`/glossary#${term}`}>{name} in the glossary</Link>
      </span>
    </>
  );
}
