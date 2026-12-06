import lighthouse from "lighthouse";
import { launch } from "chrome-launcher";
const origin = process.env.AUDIT_ORIGIN || "http://localhost:3000";
const chrome = await launch({ chromePath: process.env.CHROME_PATH, chromeFlags: ["--headless", "--no-sandbox", "--disable-dev-shm-usage"] });
let pass = true;
try {
  for (const path of ["/", "/models/lenovo-thinkcentre-m920q", "/best/best-mini-pc-for-proxmox", "/compare"]) {
    const { lhr } = await lighthouse(origin + path, { port: chrome.port, logLevel: "error", onlyCategories: ["performance", "accessibility", "seo"] });
    if (lhr.runtimeError) throw Error(JSON.stringify(lhr.runtimeError));
    const { performance, accessibility, seo } = lhr.categories;
    const lcp = lhr.audits["largest-contentful-paint"].numericValue;
    const cls = lhr.audits["cumulative-layout-shift"].numericValue;
    console.log(JSON.stringify({ path, performance: performance.score, accessibility: accessibility.score, seo: seo.score, lcp, cls, tbt: lhr.audits["total-blocking-time"].numericValue,
      issues: [...accessibility.auditRefs, ...seo.auditRefs].filter(({id, weight}) => weight > 0 && lhr.audits[id].score === 0).map(({ id }) => ({ id, failures: lhr.audits[id].details?.items?.map((item) => item.node?.selector) })) }));
    pass &&= performance.score >= .9 && accessibility.score === 1 && seo.score === 1 && lcp < 2500 && cls < .1;
  }
} finally {
  await chrome.kill();
}
if (!pass) process.exitCode = 1;
