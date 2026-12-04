// Motion benchmark for the System Core sequence (production build).
// Usage: node tests/e4-motion.mjs [gpu|software] [width height] [--video dir]
import { mkdirSync, writeFileSync } from "node:fs";
import { chromium } from "playwright";

const origin = process.env.NUUVIXX_TEST_ORIGIN || "http://127.0.0.1:3002";
const positional = process.argv.slice(2).filter(a => !a.startsWith("--"));
const [profile = "gpu", w = "1440", h = "900"] = positional;
const videoIndex = process.argv.indexOf("--video");
const videoDir = videoIndex > 0 ? process.argv[videoIndex + 1] : null;
const args = profile === "gpu"
  ? ["--use-angle=d3d11", "--enable-gpu", "--ignore-gpu-blocklist"]
  : ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"];

const browser = await chromium.launch({ args });
const context = await browser.newContext({
  viewport: { width: +w, height: +h },
  ...(videoDir ? { recordVideo: { dir: videoDir, size: { width: +w, height: +h } } } : {}),
});
const page = await context.newPage();
const cdp = await context.newCDPSession(page);
if (profile !== "gpu") await cdp.send("Emulation.setCPUThrottlingRate", { rate: 4 });
const errors = [];
page.on("pageerror", e => errors.push(e.message));

await page.addInitScript(() => {
  window.__long = [];
  new PerformanceObserver(l => { for (const e of l.getEntries()) window.__long.push({ t: Math.round(e.startTime), d: Math.round(e.duration) }); }).observe({ type: "longtask", buffered: true });
});
await page.goto(origin + "/", { waitUntil: "load" });
await page.waitForTimeout(1500);
const loadPhase = await page.evaluate(() => ({ jsKB: Math.round(performance.getEntriesByType("resource").filter(r => r.name.endsWith(".js")).reduce((a, r) => a + r.transferSize, 0) / 1024), engine: document.querySelector("#system").dataset.engine, long: window.__long.slice() }));

const renderer = await page.evaluate(() => {
  const gl = document.createElement("canvas").getContext("webgl2");
  const info = gl?.getExtension("WEBGL_debug_renderer_info");
  return info ? gl.getParameter(info.UNMASKED_RENDERER_WEBGL) : "unknown";
});

// Scroll to the section, wait for the engine, then measure engine-load long tasks.
await page.mouse.move(w / 2, h / 2);
const sectionTop = await page.evaluate(() => document.querySelector("#system").getBoundingClientRect().top + scrollY);
const marker = await page.evaluate(() => performance.now());
await page.mouse.wheel(0, sectionTop - 200);
await page.waitForFunction(() => ["ready", "poster"].includes(document.querySelector("#system").dataset.engine), null, { timeout: 30000 });
await page.waitForTimeout(800);
const engineLoad = await page.evaluate(m => ({ engine: document.querySelector("#system").dataset.engine, jsKB: Math.round(performance.getEntriesByType("resource").filter(r => r.name.endsWith(".js")).reduce((a, r) => a + r.transferSize, 0) / 1024), long: window.__long.filter(x => x.t >= m) }), marker);

async function measureScroll(direction) {
  await page.evaluate(() => {
    window.__frames = [];
    let last = performance.now();
    window.__stopFrames = false;
    const loop = now => { window.__frames.push(now - last); last = now; if (!window.__stopFrames) requestAnimationFrame(loop); };
    requestAnimationFrame(loop);
    window.__longStart = performance.now();
  });
  const sectionHeight = await page.evaluate(() => document.querySelector("#system").offsetHeight);
  const steps = Math.ceil(sectionHeight / 100);
  for (let i = 0; i < steps; i++) { await page.mouse.wheel(0, direction * 100); await page.waitForTimeout(16); }
  await page.waitForTimeout(600);
  return page.evaluate(() => {
    window.__stopFrames = true;
    const f = window.__frames.slice(2).sort((a, b) => a - b);
    const q = p => +f[Math.min(f.length - 1, Math.floor(f.length * p))].toFixed(1);
    return { frames: f.length, p50: q(.5), p95: q(.95), p99: q(.99), over20ms: +(f.filter(x => x > 20).length / f.length * 100).toFixed(1), approxFps: +(1000 / q(.5)).toFixed(0), longTasks: window.__long.filter(x => x.t >= window.__longStart) };
  });
}
const forward = await measureScroll(1);
const chapterAtEnd = await page.evaluate(() => document.querySelector("#system").dataset.chapter);
const reverse = await measureScroll(-1);
const chapterAtStart = await page.evaluate(() => document.querySelector("#system").dataset.chapter);

// Fast fling + interruption: large wheel jumps in both directions, then settle.
for (const d of [2400, -1800, 3000, -900]) { await page.mouse.wheel(0, d); await page.waitForTimeout(90); }
await page.waitForTimeout(900);
const afterFling = await page.evaluate(() => ({ chapter: document.querySelector("#system").dataset.chapter, engine: document.querySelector("#system").dataset.engine }));

// Resize mid-sequence, then verify the scene still tracks progress.
await page.setViewportSize({ width: Math.round(+w * .7), height: +h });
await page.waitForTimeout(700);
await page.setViewportSize({ width: +w, height: +h });
await page.waitForTimeout(700);
const afterResize = await page.evaluate(() => ({ chapter: document.querySelector("#system").dataset.chapter, overflow: document.documentElement.scrollWidth > innerWidth }));

// Route churn: home -> studio -> back, five times. Heap after forced GC should stay flat.
async function heapMB() {
  await cdp.send("HeapProfiler.enable");
  await cdp.send("HeapProfiler.collectGarbage");
  const { usedSize } = await cdp.send("Runtime.getHeapUsage");
  return +(usedSize / 1048576).toFixed(1);
}
const heap = [await heapMB()];
for (let i = 0; i < 5; i++) {
  await page.getByRole("navigation").first().getByRole("link", { name: "Studio", exact: true }).first().click();
  await page.waitForURL("**/studio");
  await page.goBack();
  await page.waitForURL(origin + "/");
  await page.evaluate(() => window.scrollTo(0, document.querySelector("#system").getBoundingClientRect().top + scrollY + 200));
  await page.waitForFunction(() => ["ready", "poster"].includes(document.querySelector("#system")?.dataset.engine), null, { timeout: 30000 });
  await page.waitForTimeout(400);
  heap.push(await heapMB());
}

const result = { profile, viewport: `${w}x${h}`, renderer, loadPhase, engineLoad, forward, chapterAtEnd, reverse, chapterAtStart, afterFling, afterResize, heapMB: heap, errors };
mkdirSync("docs/design/e4", { recursive: true });
writeFileSync(`docs/design/e4/motion-${profile}-${w}.json`, JSON.stringify(result, null, 2));
console.log(JSON.stringify(result));
await context.close();
await browser.close();
