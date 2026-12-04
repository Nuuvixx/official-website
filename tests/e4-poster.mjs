// Render the System Core still frames from the real scene (no overlays) for the poster fallback.
// Usage: node tests/e4-poster.mjs  (server at NUUVIXX_TEST_ORIGIN, default http://127.0.0.1:3002)
import { chromium } from "playwright";

const origin = process.env.NUUVIXX_TEST_ORIGIN || "http://127.0.0.1:3002";
const browser = await chromium.launch({ args: ["--use-angle=d3d11", "--enable-gpu", "--ignore-gpu-blocklist"] });
for (const [name, viewport, scale] of [["wide", { width: 1600, height: 974 }, 1], ["mobile", { width: 390, height: 844 }, 2]]) {
  const page = await browser.newPage({ viewport, deviceScaleFactor: scale });
  await page.goto(origin + "/", { waitUntil: "load" });
  await page.addStyleTag({ content: "#system [data-core-label], #system nav, #system p, #system ol, #system::after, #system [data-core-stage]::after { visibility: hidden !important; } nextjs-portal { display: none !important; }" });
  await page.evaluate(() => {
    const centres = [...document.querySelectorAll("[data-core-chapter]")].map(c => { const r = c.getBoundingClientRect(); return r.top + scrollY + r.height / 2; });
    const nav = parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--navigation-height")) || 0;
    window.scrollTo(0, centres[4] - nav - (innerHeight - nav) / 2);
  });
  await page.waitForFunction(() => document.querySelector("#system")?.dataset.engine === "ready", null, { timeout: 20000 });
  await page.waitForTimeout(1800);
  await page.locator("[data-core-stage]").screenshot({ path: `scratch/core-poster-${name}.png` });
  console.log(`scratch/core-poster-${name}.png`);
  await page.close();
}
await browser.close();
