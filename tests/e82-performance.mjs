// Mission E8.2: frame timing where the signal hands over between layers, on a weak-device profile
// (no GPU, 4x CPU throttle), with wheel input through Lenis. Per stretch: frame-interval percentiles,
// frames over 33/50 ms and long animation frames. The landscape, ring and footer stretches must stay clean,
// and nothing may still be animating at the footer.
// Usage: node tests/e82-performance.mjs [origin]. Writes docs/design/e8/performance.json for the local build.
import assert from "node:assert/strict";
import { mkdirSync, writeFileSync } from "node:fs";
import { chromium } from "playwright";

const origin = process.argv[2] || process.env.NUUVIXX_TEST_ORIGIN || "http://127.0.0.1:3002";
const local = !process.argv[2];
const browser = await chromium.launch({ executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE, args: ["--disable-gpu"] });
const report = {};

try {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  await page.goto(origin + "/", { waitUntil: "networkidle" });
  await page.waitForFunction(() => document.documentElement.dataset.smoothScroll === "on");
  const cdp = await page.context().newCDPSession(page);
  await cdp.send("Emulation.setCPUThrottlingRate", { rate: 4 });
  await page.mouse.move(700, 450);

  const stretches = {
    heroExit: () => 0,
    coreEntry: () => document.querySelector("#system").getBoundingClientRect().top + scrollY - innerHeight * .8,
    coreExit: () => document.querySelector("#system").getBoundingClientRect().bottom + scrollY - innerHeight * 1.6,
    workbenchToLandscape: () => document.querySelector("[aria-labelledby=closing-heading]").getBoundingClientRect().top + scrollY - innerHeight * 1.1,
    ringActivation: () => { const c = document.querySelector("[aria-labelledby=closing-heading]"); return c.getBoundingClientRect().top + scrollY - innerHeight + c.offsetHeight * .5; },
    landscapeToFooter: () => { const c = document.querySelector("[aria-labelledby=closing-heading]"); return c.getBoundingClientRect().bottom + scrollY - innerHeight * 1.5; },
  };

  for (const [name, start] of Object.entries(stretches)) {
    await page.evaluate(`scrollTo(0, (${start.toString()})())`);
    await page.waitForTimeout(1800);
    await page.evaluate(() => {
      window.__frames = []; window.__loaf = []; window.__stop = false;
      window.__observer?.disconnect();
      window.__observer = new PerformanceObserver(list => { for (const entry of list.getEntries()) window.__loaf.push(Math.round(entry.duration)); });
      window.__observer.observe({ type: "long-animation-frame" });
      let last = performance.now();
      const loop = now => { window.__frames.push(now - last); last = now; if (!window.__stop) requestAnimationFrame(loop); };
      requestAnimationFrame(loop);
    });
    for (let i = 0; i < 10; i++) { await page.mouse.wheel(0, 240); await page.waitForTimeout(110); }
    await page.waitForTimeout(1800);
    report[name] = await page.evaluate(() => {
      window.__stop = true;
      const f = [...window.__frames].sort((a, b) => a - b);
      const pick = q => Math.round(f[Math.floor((f.length - 1) * q)]);
      return {
        frames: f.length, p50: pick(.5), p95: pick(.95), p99: pick(.99),
        over33: f.filter(d => d > 33.4).length, over50: f.filter(d => d > 50).length,
        longAnimationFrames: window.__loaf,
        running: document.getAnimations().filter(a => a.playState === "running").map(a => a.animationName || "transition"),
        atFooter: Math.round(scrollY + innerHeight) >= document.documentElement.scrollHeight - 2,
      };
    });
  }
  for (const [name, r] of Object.entries(report)) console.log(`${name}: p50 ${r.p50}ms, p95 ${r.p95}ms, p99 ${r.p99}ms, ${r.over33} > 33ms, ${r.over50} > 50ms, LoAF [${r.longAnimationFrames.join(", ")}]`);
  const footer = report.landscapeToFooter;
  if (local) {
    assert.ok(footer.atFooter, "reached the footer");
    assert.deepEqual(footer.running, [], "nothing keeps animating once the footer is reached");
    // The landscape, the ring and the footer are this work's responsibility and must stay smooth. The hero
    // and Core stretches include loading and compiling the WebGL scene, which predates this work; they are
    // recorded for comparison with the live site (same long frames there under this profile).
    for (const name of ["workbenchToLandscape", "ringActivation", "landscapeToFooter"]) {
      const r = report[name];
      assert.ok(r.over50 === 0 && r.longAnimationFrames.length === 0 && r.p95 <= 34, `${name}: ${JSON.stringify(r)}`);
    }
  }
} finally {
  await browser.close();
  if (local) {
    mkdirSync("docs/design/e8", { recursive: true });
    writeFileSync("docs/design/e8/performance.json", JSON.stringify(report, null, 2) + "\n");
  }
}
