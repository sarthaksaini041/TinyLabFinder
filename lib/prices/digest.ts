import { getModel } from "../../data/models";
import { query } from "../db";
import { absoluteUrl } from "../site";
import type { MarketplaceId } from "../listings";
import { PRICE_FRESH_HOURS } from "./config";

interface DropRow { model_slug: string; current_price: string; previous_price: string; currency: string }

export async function biggestWeeklyDrops(marketplace: MarketplaceId) {
  const { rows } = await query<DropRow>(
    `with current_prices as (
       select distinct on (model_slug) * from price_snapshots
       where marketplace = $1 and observed_at between now() - make_interval(hours => $2) and now()
       order by model_slug, observed_at desc, id desc
     )
     select current_prices.model_slug, current_prices.min_price as current_price,
            previous.min_price as previous_price, current_prices.currency
     from current_prices
     cross join lateral (
       select min_price from price_snapshots
       where model_slug = current_prices.model_slug and marketplace = $1 and currency = current_prices.currency
         and observed_at between current_prices.observed_at - interval '8 days' and current_prices.observed_at - interval '6 days'
       order by abs(extract(epoch from observed_at - (current_prices.observed_at - interval '7 days'))), observed_at desc, id desc
       limit 1
     ) previous
     where current_prices.min_price < previous.min_price
     order by (previous.min_price - current_prices.min_price) / previous.min_price desc, current_prices.model_slug
     limit 5`,
    [marketplace, PRICE_FRESH_HOURS],
  );
  return rows.flatMap((row) => {
    const model = getModel(row.model_slug);
    if (!model) return [];
    const format = new Intl.NumberFormat("en", { style: "currency", currency: row.currency });
    return [{
      name: model.name, url: absoluteUrl(`/models/${model.slug}`),
      current: format.format(Number(row.current_price)), previous: format.format(Number(row.previous_price)),
    }];
  });
}

export function digestWeekStart(date: Date): string {
  const monday = new Date(date);
  monday.setUTCDate(monday.getUTCDate() - ((monday.getUTCDay() + 6) % 7));
  monday.setUTCHours(0, 0, 0, 0);
  return monday.toISOString();
}
