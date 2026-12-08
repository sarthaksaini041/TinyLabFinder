import assert from "node:assert/strict";
import { chromium } from "playwright-core";

const base = process.env.AUDIT_ORIGIN || "http://localhost:3000";
const initialResults = 12;
const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH, args: ["--no-sandbox"] });
try {
  for (const width of [390, 1366]) {
    const page = await browser.newPage({ viewport: { width, height: width === 390 ? 844 : 768 },
      extraHTTPHeaders: { "x-vercel-ip-country": "US" } });
    await page.goto(base, { waitUntil: "networkidle" });
    assert.equal(await page.getByRole("region", { name: "Cookie notice" }).count(), 0);
    const cards = page.locator(".finder-cards > li");
    const count = page.locator(".results-count");
    const total = Number((await count.innerText()).split(" ")[0]);
    assert(total > initialResults, "The catalog has more models than the initial Finder list");
    assert.equal(await cards.count(), initialResults);
    const showMore = page.getByRole("button", { name: /^Show \d+ more models?$/ });
    const expandResults = async () => {
      const url = page.url();
      await showMore.press("Enter");
      await page.waitForFunction((index) =>
        document.activeElement === document.querySelectorAll(".finder-cards .card__title a")[index], initialResults);
      assert.equal(page.url(), url, "Expanding the Finder preserves the URL");
    };
    const prices = await page.evaluate(async () => (await (await fetch("/api/prices?market=EBAY_US")).json()).prices);
    const lows = Object.values(prices).map(({ min }) => min).sort((a, b) => a - b);
    assert(lows.length > 0, "Buyer-flow test requires a database with fresh US price observations");
    const cap = lows[Math.floor(lows.length / 2)];
    if (width === 390) await page.getByRole("button", { name: /^Filters/ }).click();
    const fields = width === 390 ? page.getByRole("dialog", { name: "Filters" }) : page.locator(".finder-sidebar");
    await fields.getByRole("spinbutton", { name: "Maximum price" }).fill(String(cap));
    if (width === 390) await fields.getByRole("button", { name: /^Show .*model/ }).click();
    const expected = lows.filter((price) => price <= cap).length;
    assert.equal(await count.innerText(), `${expected} of ${total} models`);
    assert.equal(await cards.count(), Math.min(expected, initialResults));
    if (expected > initialResults) await expandResults();
    await page.waitForFunction((n) => document.querySelectorAll(".finder-cards > li").length === n, expected);
    await page.getByRole("button", { name: /Remove Max/ }).click();
    await cards.first().getByRole("button", { name: "Add to compare" }).click();
    if (expected <= initialResults) await expandResults();
    assert.equal(await cards.count(), total);
    assert.equal(await cards.first().getByRole("button", { name: "In compare" }).getAttribute("aria-pressed"), "true");
    await cards.nth(1).getByRole("button", { name: "Add to compare" }).click();
    await cards.last().getByRole("button", { name: "Add to compare" }).click();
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
    console.log(`Passed budget, Finder expansion, chips, tray and three-model comparison at ${width}px`);

    await page.goto(base + "/compare/3080-micro-vs-7080-micro", { waitUntil: "domcontentloaded" });
    const specRow = page.getByRole("row").filter({ has: page.getByRole("rowheader", { name: "M.2 NVMe slots" }) });
    const cells = specRow.getByRole("cell");
    assert.equal(await cells.count(), 2);
    assert.match(await cells.nth(0).innerText(), /^1$/);
    assert.match(await cells.nth(1).innerText(), /^2\s+Leads this row$/);
    const medianRow = page.getByRole("row").filter({ has: page.getByRole("rowheader", { name: "eBay US median" }) });
    const [a, b] = ["dell-optiplex-3080-micro", "dell-optiplex-7080-micro"].map((slug) => prices[slug]);
    if (a && b && a.median !== b.median) {
      assert.match(await medianRow.getByRole("cell").nth(a.median < b.median ? 0 : 1).innerText(), /Leads this row$/);
    }
    const sticky = await page.getByRole("columnheader", { name: "OptiPlex 7080 Micro" }).evaluate((header) => {
      const tableScroll = header.closest(".table-scroll");
      tableScroll.scrollTop = 100;
      return tableScroll.scrollTop > 0 && Math.abs(header.getBoundingClientRect().top - tableScroll.getBoundingClientRect().top) < 3;
    });
    assert.equal(sticky, true, "Head-to-head model names stay at the top of the scrolling table");
    console.log(`Passed head-to-head price and spec rows at ${width}px`);
    await page.close();
  }
} finally {
  await browser.close();
}
