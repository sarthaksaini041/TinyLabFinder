import assert from "node:assert/strict";
import { chromium } from "playwright-core";

const origin = process.env.AUDIT_ORIGIN || "http://localhost:3000";
const browser = await chromium.launch({
  executablePath: process.env.CHROME_PATH || undefined,
  args: ["--no-sandbox"],
});
const routes = ["/", "/models/lenovo-thinkcentre-m920q", "/best/best-mini-pc-for-proxmox", "/compare"];
const sizes = [[360, 740], [390, 844], [768, 1024], [1366, 768], [1920, 1080]];

try {
  for (const [width, height] of sizes) {
    for (const colorScheme of ["light", "dark"]) {
      const page = await browser.newPage({ viewport: { width, height }, colorScheme,
        extraHTTPHeaders: { "x-vercel-ip-country": "US" } });
      await page.addInitScript(() => {
        window.auditCLS = 0;
        let start = 0, last = 0, score = 0;
        new PerformanceObserver((list) => {
          for (const entry of list.getEntries()) {
            if (entry.hadRecentInput) continue;
            if (entry.startTime - last >= 1000 || entry.startTime - start >= 5000) {
              start = entry.startTime;
              score = 0;
            }
            last = entry.startTime;
            score += entry.value;
            window.auditCLS = Math.max(window.auditCLS, score);
          }
        }).observe({ type: "layout-shift", buffered: true });
      });
      for (const route of routes) {
        const response = await page.goto(origin + route, { waitUntil: "networkidle" });
        assert.equal(response.status(), 200, route);
        const result = await page.evaluate(async () => {
          await document.fonts.ready;
          const h1 = document.querySelector("h1");
          const rect = h1.getBoundingClientRect();
          const x = rect.left + rect.width / 2;
          const y = Math.min(innerHeight - 1, rect.top + rect.height / 2);
          return { visible: rect.top < innerHeight && h1.contains(document.elementFromPoint(x, y)),
            headings: document.querySelectorAll("h1").length, overflow: document.documentElement.scrollWidth - innerWidth,
            cls: window.auditCLS };
        });
        const label = JSON.stringify({ route, width, colorScheme, ...result });
        console.log(label);
        assert.equal(result.headings, 1, label);
        assert.equal(result.visible, true, label);
        assert.ok(result.overflow <= 1, label);
        assert.ok(result.cls < 0.1, label);
      }
      await page.close();
    }
  }
} finally {
  await browser.close();
}
