// Mission E4 capture + lab metrics. Usage: node tests/e4-capture.mjs <outDir> [routes...]
// Requires a running server (default http://127.0.0.1:3002, override with NUUVIXX_TEST_ORIGIN).
import { mkdirSync, writeFileSync } from "node:fs";
import { chromium } from "playwright";

const origin = process.env.NUUVIXX_TEST_ORIGIN || "http://127.0.0.1:3002";
const out = process.argv[2] || "docs/design/screenshots/e4-baseline";
const routes = process.argv.slice(3).length ? process.argv.slice(3) : ["/"];
mkdirSync(out, { recursive: true });

const browser = await chromium.launch({ args: ["--enable-gpu", "--ignore-gpu-blocklist"] });
const results = [];

async function vitals(page) {
  await page.addInitScript(() => {
    window.__v = { lcp: 0, cls: 0, el: null, long: 0, longMax: 0 };
    new PerformanceObserver(l => { for (const e of l.getEntries()) { window.__v.lcp = e.startTime; window.__v.el = e.element?.tagName || null; } }).observe({ type: "largest-contentful-paint", buffered: true });
    new PerformanceObserver(l => { for (const e of l.getEntries()) if (!e.hadRecentInput) window.__v.cls += e.value; }).observe({ type: "layout-shift", buffered: true });
    new PerformanceObserver(l => { for (const e of l.getEntries()) { window.__v.long++; window.__v.longMax = Math.max(window.__v.longMax, e.duration); } }).observe({ type: "longtask", buffered: true });
  });
}

for (const [label, viewport, slow] of [["1440", { width: 1440, height: 900 }, false], ["390", { width: 390, height: 844 }, true]]) {
  for (const route of routes) {
    const context = await browser.newContext({ viewport, deviceScaleFactor: 1 });
    const page = await context.newPage();
    const errors = [];
    page.on("pageerror", e => errors.push(e.message));
    page.on("console", m => { if (m.type() === "error") errors.push(m.text()); });
    if (slow) {
      const s = await context.newCDPSession(page);
      await s.send("Network.enable");
      await s.send("Network.emulateNetworkConditions", { offline: false, latency: 150, downloadThroughput: 1.6e6 / 8, uploadThroughput: 7.5e5 / 8 });
      await s.send("Emulation.setCPUThrottlingRate", { rate: 4 });
    }
    await vitals(page);
    await page.goto(origin + route, { waitUntil: "load" });
    await page.waitForTimeout(2500);
    const m = await page.evaluate(() => ({
      fcp: Math.round(performance.getEntriesByName("first-contentful-paint")[0]?.startTime || 0),
      lcp: Math.round(window.__v.lcp), lcpEl: window.__v.el, cls: +window.__v.cls.toFixed(4),
      longTasks: window.__v.long, longMax: Math.round(window.__v.longMax),
      transferKB: Math.round(performance.getEntriesByType("resource").reduce((a, x) => a + (x.transferSize || 0), 0) / 1024),
      jsKB: Math.round(performance.getEntriesByType("resource").filter(x => x.name.endsWith(".js")).reduce((a, x) => a + (x.transferSize || 0), 0) / 1024),
      scrollHeight: document.documentElement.scrollHeight,
      overflow: document.documentElement.scrollWidth > innerWidth,
    }));
    const name = (route === "/" ? "home" : route.slice(1).replaceAll("/", "-")) + "-" + label;
    await page.screenshot({ path: `${out}/${name}.png`, fullPage: true });
    results.push({ route, viewport: label, profile: slow ? "4x CPU, 150ms RTT, 1.6Mbps" : "unthrottled", ...m, errors });
    console.log(JSON.stringify(results.at(-1)));
    await context.close();
  }
}
writeFileSync(`${out}/metrics.json`, JSON.stringify(results, null, 2));
await browser.close();
