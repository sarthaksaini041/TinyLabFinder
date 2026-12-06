import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { chromium } from "playwright-core";

const origin = process.env.AUDIT_ORIGIN || "http://localhost:3000";
const priceFixture = process.env.AUDIT_PRICES_FILE
  ? JSON.parse(await readFile(process.env.AUDIT_PRICES_FILE, "utf8"))
  : null;
const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || undefined, args: ["--no-sandbox"] });
const models = ["lenovo-thinkcentre-m920q", "lenovo-thinkcentre-m720q", "hp-elitedesk-800-g4-mini"];
const accountlessRequests = [];

async function openPage(country, width = 390) {
  const page = await browser.newPage({ viewport: { width, height: 844 }, extraHTTPHeaders: { "x-vercel-ip-country": country } });
  page.setDefaultTimeout(12_000);
  await page.route("**/_next/image?**", (route) => route.fulfill({ status: 204 }));
  if (priceFixture) await page.route("**/api/prices?market=EBAY_US", (route) => route.fulfill({ json: priceFixture }));
  await page.route("**/api/email-subscriptions", async (route) => {
    accountlessRequests.push(route.request().postDataJSON());
    await route.fulfill({ status: 202, json: { ok: true } });
  });
  return page;
}

try {
  const page = await openPage("GB");
  await page.goto(origin, { waitUntil: "networkidle" });
  const notice = page.getByRole("region", { name: "Cookie notice" });
  await notice.waitFor();
  assert.equal(await notice.evaluate((element) => getComputedStyle(element).position), "fixed");
  const nav = page.getByRole("navigation", { name: "Main", exact: true });
  for (const label of ["Finder", "Compare", "Best for", "Guides"]) {
    assert.ok(await nav.getByRole("link", { name: label, exact: true }).isVisible(), label);
  }

  const card = page.locator(".finder-cards > li").first();
  assert.equal(await card.locator(".subscription-form").count(), 0, "Alert form is lazy");
  await card.getByRole("button", { name: "Add to compare" }).click();
  const tray = page.getByRole("region", { name: "Compare selection" });
  assert.equal(await tray.evaluate((element) => getComputedStyle(element).position), "static");
  await notice.getByRole("button", { name: "Necessary only" }).click();
  await notice.waitFor({ state: "hidden" });
  assert.equal(await tray.evaluate((element) => getComputedStyle(element).position), "sticky");
  await nav.getByRole("link", { name: /Compare.*1 selected/ }).waitFor();
  await page.getByRole("button", { name: "Cookie settings", exact: true }).click();
  await page.getByRole("dialog", { name: "Cookie settings" }).waitFor();
  await page.keyboard.press("Escape");

  await page.locator("h1").click();
  await page.keyboard.press("/");
  const search = page.getByRole("dialog", { name: "Search TinyLab Finder" });
  await search.getByRole("searchbox").fill("Plex");
  await search.getByRole("heading", { name: "Guides", exact: true }).waitFor();
  await search.getByRole("heading", { name: "Best for", exact: true }).waitFor();
  await search.getByRole("searchbox").fill("M920q");
  await search.getByRole("heading", { name: "Models", exact: true }).waitFor();
  await page.keyboard.press("Escape");
  await search.waitFor({ state: "hidden" });

  await page.getByRole("button", { name: "Home Assistant", exact: true }).click();
  assert.equal(await page.locator(".finder-cards > li").count(), 3);
  await page.getByRole("button", { name: "Remove Home Assistant filter" }).click();
  await page.getByRole("button", { name: "NAS", exact: true }).click();
  await page.getByRole("button", { name: "Remove NAS filter" }).click();
  await page.getByRole("button", { name: /^Filters/ }).click();
  const sheet = page.getByRole("dialog", { name: "Filters" });
  await sheet.waitFor();
  assert.equal(await sheet.evaluate((element) => Math.round(element.getBoundingClientRect().height)), 844);
  const hasPrices = await sheet.getByRole("slider", { name: "Maximum slider" }).count();
  if (hasPrices) {
    const maximum = sheet.getByRole("spinbutton", { name: "Maximum price" });
    const lowest = await sheet.getByRole("slider", { name: "Minimum slider" }).getAttribute("min");
    assert.ok(lowest);
    await maximum.fill(lowest);
  }
  await sheet.getByRole("checkbox", { name: "Lenovo", exact: true }).check();
  await sheet.getByRole("button", { name: /^Show \d+ models?$/ }).click();
  await sheet.waitFor({ state: "hidden" });
  assert.match(page.url(), /brand=Lenovo/);
  if (hasPrices) await page.getByRole("button", { name: /^Remove Max/ }).click();
  await page.getByRole("button", { name: "Remove Lenovo filter" }).click();

  await card.locator(".inline-alert > summary").click();
  const form = card.getByRole("form", { name: "Email price alert" });
  await form.getByRole("spinbutton", { name: /^Price at or below/ }).fill("120");
  await form.getByRole("textbox", { name: "Email address" }).fill("browser-test@example.com");
  await form.getByRole("button", { name: "Send confirmation email" }).click();
  await card.getByRole("status").filter({ hasText: "Check your email" }).waitFor();
  assert.equal(accountlessRequests.at(-1).type, "alert");

  await page.goto(`${origin}/compare?m=${models.join(",")}`, { waitUntil: "networkidle" });
  await page.getByRole("heading", { name: "Biggest differences" }).waitFor();
  const table = page.getByRole("region", { name: "Model specifications comparison" });
  assert.ok(await table.evaluate((element) => element.scrollWidth > element.clientWidth));
  assert.equal(await table.locator("tbody th").first().evaluate((element) => getComputedStyle(element).position), "sticky");
  await table.getByRole("button", { name: "Remove Lenovo ThinkCentre M920q Tiny from comparison" }).click();
  assert.equal(await table.getByRole("button", { name: /^Remove/ }).count(), 2);
  assert.ok(!page.url().includes(models[0]));
  assert.ok(await page.getByRole("button", { name: "Share / copy link" }).isVisible());

  await page.goto(`${origin}/which-mini-pc`);
  for (let step = 1; step < 6; step++) {
    await page.getByText(`Step ${step} of 6`, { exact: true }).waitFor();
    await page.getByRole("button", { name: "Continue" }).click();
  }
  await page.getByRole("button", { name: "See my picks" }).click();
  await page.getByText("Top pick", { exact: true }).waitFor();
  assert.equal(await page.locator(".quiz-picks > li").count(), 3);
  const sharedQuiz = page.url();
  assert.match(sharedQuiz, /results=1/);
  await page.goto(sharedQuiz, { waitUntil: "networkidle" });
  await page.getByText("Top pick", { exact: true }).waitFor();
  await page.close();

  const desktop = await openPage("US", 1366);
  await desktop.goto(origin, { waitUntil: "networkidle" });
  assert.equal(await desktop.getByRole("region", { name: "Cookie notice" }).count(), 0);
  const columns = await desktop.locator(".finder-cards").evaluate((element) => getComputedStyle(element).gridTemplateColumns.split(" "));
  assert.equal(columns.length, 3);
  if (hasPrices) {
    await desktop.getByRole("button", { name: "Sort", exact: true }).click();
    await desktop.getByRole("option", { name: "Lowest asking price" }).click();
    assert.match(desktop.url(), /sort=price/);
  }
  await desktop.close();
  console.log(`Passed phone navigation, consent, search, filters, compare, quiz sharing, guest alert UI, desktop columns${hasPrices ? ", and price controls" : ""}.`);
} finally {
  await browser.close();
}
