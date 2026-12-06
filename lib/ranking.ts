import type { ModelView } from "./catalog";
import type { Criterion } from "../data/usecase-editorial";

/** Each criterion contributes its fraction of the published weight. Ties use the list's declared ordering. */
export function scoreModel(model: ModelView, criteria: Criterion[]): number {
  return criteria.reduce((score, criterion) => score + criterion.fraction(model) * criterion.weight, 0);
}
