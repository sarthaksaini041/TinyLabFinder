import assert from "node:assert/strict";
import { test } from "node:test";
import { COMPARISONS } from "../data/comparisons";
import { COMPARISON_VERDICTS } from "../data/comparison-verdicts";
import { USE_CASE_EDITORIAL } from "../data/usecase-editorial";
import { BUDGET_USE_CASES, PUBLISHED_USE_CASES, budgetIndexable, budgetMatches, hasUniqueUseCaseEditorial, matches, scoreModel } from "../data/usecases";
import { CATALOG, getView } from "../lib/catalog";
import { comparisonIndexable, comparisonPriceDelta, meaningfulDifferences } from "../lib/comparison-evidence";
import { aggregateOffer, authorLd, editorialAuthor, itemListLd, serializeJsonLd } from "../lib/editorial-seo";
import type { MarketSummary } from "../lib/prices/evidence";

const now = Date.parse("2026-12-05T12:00:00Z");
const snapshot = (overrides: Partial<MarketSummary> = {}): MarketSummary => ({
  marketplace: "EBAY_US", currency: "USD", min: 80, median: 105, max: 120, n: 5, at: "2026-12-05T06:00:00Z", ...overrides,
});

test("ranked pages have 100-point weights, three ranked picks and unique buying copy", () => {
  const seen = new Set<string>();
  for (const useCase of PUBLISHED_USE_CASES) {
    assert.ok(hasUniqueUseCaseEditorial(useCase.slug));
    const editorial = USE_CASE_EDITORIAL[useCase.slug];
    assert.equal(editorial.criteria.reduce((sum, criterion) => sum + criterion.weight, 0), 100);
    const models = matches(useCase);
    assert.ok(models.length >= 3);
    const scores = models.map((model) => scoreModel(model, editorial.criteria));
    assert.deepEqual(scores, [...scores].sort((a, b) => b - a));
    assert.ok(scores.every((score) => score >= 0 && score <= 100));
    for (const text of [useCase.context, editorial.costs, editorial.risk, editorial.n100]) {
      assert.ok(!seen.has(text), useCase.slug);
      seen.add(text);
    }
  }
  for (const budget of BUDGET_USE_CASES) {
    for (const text of [budget.context, budget.costs, budget.risk]) {
      assert.ok(!seen.has(text), budget.slug);
      seen.add(text);
    }
  }
  assert.ok(PUBLISHED_USE_CASES.some((useCase) => useCase.slug === "mini-pcs-with-av1-decode"));
});

test("budget pages require three fresh, qualifying US medians below the cap", () => {
  const [a, b, c] = CATALOG;
  const budget = BUDGET_USE_CASES.find(({ cap }) => cap === 150)!;
  const prices = { [a.slug]: snapshot(), [b.slug]: snapshot() };
  assert.equal(budgetIndexable(budget, prices, now), false);
  assert.equal(budgetIndexable(budget, { ...prices, [c.slug]: snapshot({ median: 150 }) }, now), false);
  assert.equal(budgetIndexable(budget, { ...prices, [c.slug]: snapshot({ at: "2026-12-02T00:00:00Z" }) }, now), false);
  assert.equal(budgetIndexable(budget, { ...prices, [c.slug]: snapshot({ marketplace: "EBAY_GB" }) }, now), false);
  assert.equal(budgetIndexable(budget, { ...prices, [c.slug]: snapshot({ currency: "EUR" }) }, now), false);
  assert.equal(budgetIndexable(budget, { ...prices, [c.slug]: snapshot({ n: 2 }) }, now), false);
  prices[c.slug] = snapshot({ median: 149.99, max: 170 });
  assert.deepEqual(new Set(budgetMatches(150, prices, now).map(({ slug }) => slug)), new Set([a.slug, b.slug, c.slug]));
  assert.equal(budgetIndexable(budget, prices, now), true);
});

test("comparison indexing needs a handwritten verdict or sufficient spec and price differences", () => {
  const a = getView("lenovo-thinkcentre-m920q")!;
  const b = getView("hp-elite-mini-800-g9")!;
  const prices = { [a.slug]: snapshot(), [b.slug]: snapshot({ median: 170, max: 200 }) };
  assert.ok(meaningfulDifferences(a, b).length >= 3);
  assert.equal(comparisonPriceDelta(prices[a.slug], prices[b.slug], now), 65);
  assert.equal(comparisonIndexable(undefined, a, b, {}, now), false);
  assert.equal(comparisonIndexable(undefined, a, b, { ...prices, [b.slug]: snapshot({ median: 110 }) }, now), false);
  assert.equal(comparisonIndexable(undefined, a, b, prices, now), true);
  assert.equal(comparisonIndexable(undefined, a, { ...a, slug: b.slug }, prices, now), false);
  assert.equal(comparisonIndexable(COMPARISON_VERDICTS["m720q-vs-m920q"], a, b, {}, now), true);
  assert.equal(new Set(Object.values(COMPARISON_VERDICTS)).size, Object.keys(COMPARISON_VERDICTS).length);
  for (const slug of Object.keys(COMPARISON_VERDICTS)) assert.ok(COMPARISONS.some((comparison) => comparison.slug === slug), slug);
});

test("structured data matches visible ordered picks and only offers fresh US prices", () => {
  const picks = CATALOG.slice(0, 3);
  const list = itemListLd("/best/example", "Example", "Example picks", picks);
  assert.equal(list.numberOfItems, picks.length);
  assert.deepEqual(list.itemListElement.map((item) => [item.position, item.name]), picks.map((pick, index) => [index + 1, pick.name]));
  assert.deepEqual(JSON.parse(serializeJsonLd(list)), list);
  assert.ok(!serializeJsonLd({ name: "</script>" }).includes("<"));
  assert.equal(aggregateOffer(snapshot({ at: "2026-12-01T00:00:00Z" }), now), undefined);
  assert.equal(aggregateOffer(snapshot({ currency: "GBP" }), now), undefined);
  assert.equal(aggregateOffer(snapshot({ marketplace: "EBAY_DE" }), now), undefined);
  assert.equal(aggregateOffer(snapshot(), now)?.highPrice, 120);
  assert.equal(aggregateOffer(snapshot({ max: undefined }), now)?.highPrice, undefined);
  assert.equal(aggregateOffer(snapshot(), now)?.offerCount, 5);
  assert.equal(authorLd(editorialAuthor)["@type"], "Organization");
});

test("buying guidance contains wording specific to each sibling page", () => {
  const workloads = PUBLISHED_USE_CASES.map((page) => {
    const editorial = USE_CASE_EDITORIAL[page.slug];
    return [page.slug, [page.context, editorial.costs, editorial.risk, editorial.n100].join(" ")] as const;
  });
  const budgets = BUDGET_USE_CASES.map((page) => [page.slug, [page.context, page.costs, page.risk].join(" ")] as const);
  for (const family of [[...workloads, ...budgets], Object.entries(COMPARISON_VERDICTS)]) {
    const pages = family.map(([slug, copy]) => {
      const words = copy.toLowerCase().match(/[a-z0-9]+/g) ?? [];
      const phrases = new Set(words.slice(2).map((_, i) => words.slice(i, i + 3).join(" ")));
      return { slug, phrases };
    });
    for (const page of pages) {
      const siblings = new Set(pages.filter((other) => other !== page).flatMap((other) => [...other.phrases]));
      const distinctive = [...page.phrases].filter((phrase) => !siblings.has(phrase));
      assert.ok(distinctive.length >= 12, page.slug + " needs more distinctive buying guidance");
    }
  }
});
