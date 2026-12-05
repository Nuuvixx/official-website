// Capture the System Core sequence at fixed progress points, forward then reverse.
// Usage: node tests/e4-scene.mjs <outDir> [width height] [--headed]
import { mkdirSync, writeFileSync } from "node:fs";
import { chromium } from "playwright";

const origin = process.env.NUUVIXX_TEST_ORIGIN || "http://127.0.0.1:3002";
const [out = "docs/design/screenshots/e4-scene", w = "1440", h = "900"] = process.argv.slice(2).filter(a => !a.startsWith("--"));
const headed = process.argv.includes("--headed");
const reduced = process.argv.includes("--reduced");
const noWebgl = process.argv.includes("--no-webgl");
mkdirSync(out, { recursive: true });

const args = noWebgl ? ["--disable-webgl", "--disable-webgl2"] : ["--use-angle=d3d11", "--enable-gpu", "--ignore-gpu-blocklist"];
const browser = await chromium.launch({ headless: !headed, args });
const page = await browser.newPage({ viewport: { width: +w, height: +h }, reducedMotion: reduced ? "reduce" : "no-preference" });
const errors = [];
page.on("pageerror", e => errors.push(e.message));
page.on("console", m => { if (m.type() === "error" || m.type() === "warning") errors.push(`${m.type()}: ${m.text()}`); });
await page.goto(origin + "/", { waitUntil: "load" });

const renderer = await page.evaluate(() => {
  const gl = document.createElement("canvas").getContext("webgl2");
  const info = gl?.getExtension("WEBGL_debug_renderer_info");
  return gl ? (info ? gl.getParameter(info.UNMASKED_RENDERER_WEBGL) : "webgl2 (masked)") : "no webgl";
});

async function scrollToProgress(f) {
  await page.evaluate(f => {
    const centres = [...document.querySelectorAll("[data-core-chapter]")].map(c => { const r = c.getBoundingClientRect(); return r.top + scrollY + r.height / 2; });
    const nav = parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--navigation-height")) || 0;
    const k = Math.min(centres.length - 2, Math.floor(f));
    const centre = f >= centres.length - 1 ? centres.at(-1) : centres[k] + (centres[k + 1] - centres[k]) * (f - k);
    window.scrollTo(0, centre - nav - (innerHeight - nav) / 2);
  }, f);
}

await scrollToProgress(0);
await page.waitForFunction(() => ["ready", "poster"].includes(document.querySelector("#system")?.dataset.engine), null, { timeout: 20000 });
const engine = await page.evaluate(() => document.querySelector("#system").dataset.engine);
const points = [[0, "000"], [1.25, "025"], [2.5, "050"], [3.75, "075"], [5, "100"]];
const sequence = [...points, ...points.slice(0, -1).reverse().map(([f, n]) => [f, `${n}-reverse`])];
const report = [];
for (const [f, name] of sequence) {
  await scrollToProgress(f);
  await page.waitForTimeout(1300);
  const chapter = await page.evaluate(() => document.querySelector("#system").dataset.chapter);
  await page.screenshot({ path: `${out}/core-${w}-${name}.png` });
  report.push({ f, name, chapter });
}
writeFileSync(`${out}/scene-${w}.json`, JSON.stringify({ renderer, engine, reduced, noWebgl, report, errors }, null, 2));
console.log(JSON.stringify({ renderer, engine, report, errors }));
await browser.close();
