import assert from "node:assert/strict";
import { chromium } from "playwright-core";

const base = process.env.AUDIT_ORIGIN || "http://localhost:3000";
const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH, args: ["--no-sandbox"] });
try {
  for (const width of [390, 1366]) {
    const page = await browser.newPage({ viewport: { width, height: width === 390 ? 844 : 768 },
      extraHTTPHeaders: { "x-vercel-ip-country": "US" } });
    await page.goto(base, { waitUntil: "networkidle" });
    assert.equal(await page.getByRole("region", { name: "Cookie notice" }).count(), 0);
    const prices = await page.evaluate(async () => (await (await fetch("/api/prices?market=EBAY_US")).json()).prices);
    const lows = Object.values(prices).map(({ min }) => min).sort((a, b) => a - b);
    assert(lows.length > 0, "Buyer-flow test requires a database with fresh US price observations");
    const cap = lows[Math.floor(lows.length / 2)];
    if (width === 390) await page.getByRole("button", { name: /^Filters/ }).click();
    const fields = width === 390 ? page.getByRole("dialog", { name: "Filters" }) : page.locator(".finder-sidebar");
    await fields.getByRole("spinbutton", { name: "Maximum price" }).fill(String(cap));
    if (width === 390) await fields.getByRole("button", { name: /^Show .*model/ }).click();
    const cards = page.locator(".finder-cards > li");
    const expected = lows.filter((price) => price <= cap).length;
    await page.waitForFunction((n) => document.querySelectorAll(".finder-cards > li").length === n, expected);
    await page.getByRole("button", { name: /Remove Max/ }).click();
    for (let i = 0; i < 3; i++) await cards.nth(i).getByRole("button", { name: "Add to compare" }).click();
    await cards.last().scrollIntoViewIfNeeded();
    const action = cards.last().getByRole("link", { name: "View specs" });
    await action.scrollIntoViewIfNeeded();
    await action.click({ trial: true });
    await page.getByRole("link", { name: "Compare now" }).click();
    await page.getByRole("heading", { name: "Biggest differences" }).waitFor();
    assert.equal(new URL(page.url()).searchParams.get("m").split(",").length, 3);
    const remove = page.getByRole("button", { name: /Remove / });
    assert.equal(await remove.count(), 3);
    await remove.last().click();
    assert.equal(new URL(page.url()).searchParams.get("m").split(",").length, 2);
    console.log(`Passed budget, chips, tray and three-model comparison at ${width}px`);
    await page.close();
  }
} finally {
  await browser.close();
}
