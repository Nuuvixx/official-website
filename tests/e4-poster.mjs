// Render the System Core still frames from the real scene (no overlays) for the poster fallback.
// One still per chapter, wide and mobile. Usage: node tests/e4-poster.mjs (server at NUUVIXX_TEST_ORIGIN)
// Then encode: magick scratch/core-<id>-<size>.png -quality 72 public/cinema/core-<id>-<size>.webp
import { chromium } from "playwright";

const origin = process.env.NUUVIXX_TEST_ORIGIN || "http://127.0.0.1:3002";
const browser = await chromium.launch({ args: ["--use-angle=d3d11", "--enable-gpu", "--ignore-gpu-blocklist"] });
for (const [name, viewport, scale] of [["wide", { width: 1600, height: 974 }, 1], ["mobile", { width: 390, height: 844 }, 2]]) {
  const page = await browser.newPage({ viewport, deviceScaleFactor: scale });
  await page.goto(origin + "/", { waitUntil: "load" });
  await page.addStyleTag({ content: "#system [data-core-label], #system nav, #system p, #system ol, #system::after, #system [data-core-stage]::after, #system [class*=hud] { visibility: hidden !important; } nextjs-portal { display: none !important; }" });
  const ids = ["interface", "integrations", "access", "data", "delivery", "release"];
  for (const [index, id] of ids.entries()) {
    await page.evaluate(index => {
      const centres = [...document.querySelectorAll("[data-core-chapter]")].map(c => { const r = c.getBoundingClientRect(); return r.top + scrollY + r.height / 2; });
      const nav = parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--navigation-height")) || 0;
      window.scrollTo(0, centres[index] - nav - (innerHeight - nav) / 2);
    }, index);
    await page.waitForFunction(() => document.querySelector("#system")?.dataset.engine === "ready", null, { timeout: 20000 });
    await page.waitForTimeout(1600);
    await page.locator("[data-core-stage]").screenshot({ path: `scratch/core-${id}-${name}.png` });
    console.log(`scratch/core-${id}-${name}.png`);
  }
  await page.close();
}
await browser.close();
