// Mission E8.3: the detailed System Core, measured from the running renderer. No screenshots.
// - Rendering cost (draw calls, triangles, geometries, textures, shader programs) at five chapter positions,
//   wide and narrow, against budgets set from the pre-E8.3 baseline (docs/design/e8/core-baseline.json).
// - Scene build time (performance marks), on-demand script size, frame timing while scrolling the Core.
// - Model structure: five layers, the component inventory per layer, findings unchanged, every component
//   inside its plate and clear of the conduit columns, the central axis and the layer above.
// - Disposal: leaving and returning to the page several times does not grow resident GPU resources.
// Usage: node tests/e83-core.mjs [--baseline]   (--baseline only records, to core-baseline.json)
import assert from "node:assert/strict";
import { mkdirSync, writeFileSync, readFileSync, existsSync } from "node:fs";
import { chromium } from "playwright";

const origin = process.env.NUUVIXX_TEST_ORIGIN || "http://127.0.0.1:3002";
const baselineRun = process.argv.includes("--baseline");
const gpu = process.platform === "linux" ? ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"] : ["--use-angle=d3d11", "--enable-gpu", "--ignore-gpu-blocklist"];
const browser = await chromium.launch({ executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE, args: gpu });
const report = { measuredAt: new Date().toISOString() };

const toChapter = async (page, f) => {
  await page.evaluate(f => {
    const centres = [...document.querySelectorAll("[data-core-chapter]")].map(c => { const r = c.getBoundingClientRect(); return r.top + scrollY + r.height / 2; });
    const nav = parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--navigation-height"));
    const i = Math.min(centres.length - 2, Math.floor(f));
    scrollTo(0, centres[i] + (f - i) * (centres[i + 1] - centres[i]) - nav - (innerHeight - nav) / 2);
  }, f);
  await page.waitForTimeout(900);
};
const stats = page => page.evaluate(() => document.querySelector("#system canvas").coreStats?.());

async function measure(viewport, touch) {
  const context = await browser.newContext({ viewport, hasTouch: touch, isMobile: touch });
  const page = await context.newPage();
  const errors = [];
  page.on("pageerror", error => errors.push(error.message));
  page.on("console", message => { if (message.type() === "error") errors.push(message.text()); });
  await page.goto(origin + "/", { waitUntil: "networkidle" });
  const scriptsBefore = await page.evaluate(() => performance.getEntriesByType("resource").filter(r => r.initiatorType === "script" || r.name.endsWith(".js")).map(r => r.name));
  await page.evaluate(() => scrollTo(0, 40));
  await page.evaluate(() => document.querySelector("#system").scrollIntoView());
  await page.waitForFunction(() => document.querySelector("#system").dataset.engine === "ready", null, { timeout: 60000 });
  const load = await page.evaluate(before => {
    const mark = name => performance.getEntriesByName(name)[0]?.startTime ?? NaN;
    const added = performance.getEntriesByType("resource").filter(r => (r.initiatorType === "script" || r.name.endsWith(".js")) && !before.includes(r.name));
    return {
      importMs: Math.round(mark("core:imported") - mark("core:import")),
      buildMs: Math.round(mark("core:scene") - mark("core:create")),
      compileMs: Math.round(mark("core:compiled") - mark("core:scene")),
      firstFrameMs: Math.round(mark("core:first-frame") - mark("core:create")),
      scriptKB: Math.round(added.reduce((sum, r) => sum + (r.encodedBodySize || r.transferSize || 0), 0) / 1024),
    };
  }, scriptsBefore);
  const chapters = {};
  for (const f of [0, 1, 2.5, 4, 5]) {
    await toChapter(page, f);
    chapters[f] = { ...await stats(page), bounds: await page.evaluate(() => document.querySelector("#system canvas").coreBounds?.() ?? null) };
  }
  const model = await page.evaluate(() => document.querySelector("#system canvas").coreModel?.() ?? null);

  // Frame timing while wheel-scrolling through the whole walkthrough.
  await toChapter(page, 0);
  await page.mouse.move(viewport.width * .6, viewport.height * .5);
  await page.evaluate(() => {
    window.__f = []; window.__loaf = [];
    new PerformanceObserver(list => { for (const e of list.getEntries()) window.__loaf.push(Math.round(e.duration)); }).observe({ type: "long-animation-frame" });
    let last = performance.now();
    const loop = now => { window.__f.push(now - last); last = now; if (!window.__stop) requestAnimationFrame(loop); };
    requestAnimationFrame(loop);
  });
  const distance = await page.evaluate(() => document.querySelector("#system").offsetHeight);
  if (touch) {
    for (let y = 0; y < distance; y += 120) { await page.evaluate(dy => scrollBy(0, dy), 120); await page.waitForTimeout(32); }
  } else {
    for (let y = 0; y < distance; y += 240) { await page.mouse.wheel(0, 240); await page.waitForTimeout(90); }
  }
  await page.waitForTimeout(800);
  const frames = await page.evaluate(() => {
    window.__stop = true;
    const f = [...window.__f].sort((a, b) => a - b);
    const pick = q => +f[Math.floor((f.length - 1) * q)].toFixed(1);
    return { frames: f.length, p50: pick(.5), p95: pick(.95), p99: pick(.99), over33: f.filter(d => d > 33.4).length, longAnimationFrames: window.__loaf };
  });

  // Disposal: three round trips to another route and back.
  const resident = [];
  for (let i = 0; i < 3; i++) {
    await page.goto(origin + "/studio", { waitUntil: "networkidle" });
    await page.goBack({ waitUntil: "networkidle" });
    await page.evaluate(() => document.querySelector("#system").scrollIntoView());
    await page.waitForFunction(() => document.querySelector("#system").dataset.engine === "ready", null, { timeout: 60000 });
    // renderer.info counts what has been drawn, so read it after the same walk through every chapter.
    for (const f of [0, 1, 2.5, 4, 5]) await toChapter(page, f);
    const s = await stats(page);
    resident.push({ geometries: s.geometries, textures: s.textures });
  }
  await context.close();
  return { load, chapters, frames, resident, model, errors };
}

try {
  const wide = await measure({ width: 1440, height: 900 }, false);
  const narrow = await measure({ width: 390, height: 844 }, true);
  report.wide = wide;
  report.narrow = narrow;
  const summary = r => `calls ${Math.max(...Object.values(r.chapters).map(c => c.calls))}, triangles ${Math.max(...Object.values(r.chapters).map(c => c.triangles))}, geometries ${r.chapters[5].geometries}, textures ${r.chapters[5].textures}, programs ${r.chapters[5].programs}, build ${r.load.buildMs}ms, compile ${r.load.compileMs}ms, first frame ${r.load.firstFrameMs}ms, script ${r.load.scriptKB}KB, frames p50 ${r.frames.p50} p95 ${r.frames.p95} p99 ${r.frames.p99} (${r.frames.over33} > 33ms)`;
  console.log(`Wide:   ${summary(wide)}`);
  console.log(`Narrow: ${summary(narrow)}`);

  if (!baselineRun) {
    for (const [name, r] of Object.entries({ wide, narrow })) {
      assert.deepEqual(r.errors, [], `${name}: console errors`);
      assert.equal(r.model?.detail, name === "wide" ? "full" : "lite", `${name}: detail level`);
      // Disposal: nothing accumulates across visits.
      assert.ok(r.resident.every(v => v.geometries === r.resident[0].geometries && v.textures === r.resident[0].textures), `${name}: resident resources grow ${JSON.stringify(r.resident)}`);
      // Budgets, set from the baseline and the target hardware (RTX 3050 Ti laptop; phones get the lighter model).
      const calls = Math.max(...Object.values(r.chapters).map(c => c.calls));
      const triangles = Math.max(...Object.values(r.chapters).map(c => c.triangles));
      const budget = name === "wide" ? { calls: 140, triangles: 220000 } : { calls: 120, triangles: 120000 };
      assert.ok(calls <= budget.calls && triangles <= budget.triangles, `${name}: ${calls} calls, ${triangles} triangles over budget ${JSON.stringify(budget)}`);
      assert.ok(r.load.firstFrameMs < 2500, `${name}: scene ready in ${r.load.firstFrameMs}ms`);
      assert.ok(r.frames.p95 <= 20, `${name}: scrolling p95 ${r.frames.p95}ms`);
      // Framing (projected silhouettes): the assemblies never take the model out of the canvas. Where the camera
      // already crops the bare plates (the close handover framing crops the back corner of the top plate), they
      // may not reach any further than the plates do.
      for (const [f, c] of Object.entries(r.chapters)) {
        const b = c.bounds, p = b?.plates;
        // 1px allows for the plate-mounted edge band and fasteners (merged with other hardware, so not in `plates`).
        const ok = b && b.top >= Math.min(0, p.top - 1) && b.left >= Math.min(0, p.left - 1) && b.right <= Math.max(b.width, p.right + 1) && b.bottom <= Math.max(b.height, p.bottom + 1);
        assert.ok(ok, `${name} chapter ${f}: the assemblies take the model out of the canvas ${JSON.stringify(b)}`);
      }
      // Model structure.
      const m = r.model;
      assert.ok(m, "model inventory available");
      assert.deepEqual(m.layers.map(l => l.id), ["interface", "integrations", "access", "data", "delivery"]);
      assert.deepEqual(m.layers.map(l => l.findings), [1, 2, 0, 1, 1], "findings per layer unchanged");
      for (const layer of m.layers) {
        assert.ok(layer.components.length >= 4, `${layer.id}: at least four modelled components`);
        assert.ok(new Set(layer.components.map(c => c.kind)).size >= 3, `${layer.id}: distinct component kinds`);
        for (const c of layer.components) {
          assert.ok(c.inPlate, `${layer.id}/${c.kind} outside its plate`);
          assert.ok(c.clearOfColumns, `${layer.id}/${c.kind} blocks a conduit column`);
          // The handover signal drops straight down the axis: only the production bridge sits on it, around an open bore.
          assert.ok(c.clearOfAxis || (c.onAxis && c.axisClearance >= .05), `${layer.id}/${c.kind} blocks the central axis (${c.axisClearance})`);
          if (layer.id !== "interface") assert.ok(c.height <= .42, `${layer.id}/${c.kind} is ${c.height} tall and would hit the layer above`);
        }
      }
    }
  } else {
    mkdirSync("docs/design/e8", { recursive: true });
    writeFileSync("docs/design/e8/core-baseline.json", JSON.stringify(report, null, 2) + "\n");
  }
} finally {
  await browser.close();
  if (!baselineRun) {
    if (existsSync("docs/design/e8/core-baseline.json")) report.baseline = JSON.parse(readFileSync("docs/design/e8/core-baseline.json", "utf8"));
    mkdirSync("docs/design/e8", { recursive: true });
    writeFileSync("docs/design/e8/core.json", JSON.stringify(report, null, 2) + "\n");
  }
}
