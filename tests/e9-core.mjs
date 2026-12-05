// Mission E9: the System Core walkthrough brings each software panel out for inspection in turn, then
// closes the five into the finished system. Structured runtime checks from the live renderer (no images):
// - per stage: the right panel is out, held still, facing the camera, inside the canvas, large enough,
//   clear of the stack, with its label status and chapter copy; nothing else is out;
// - between stages: every panel is home before the next leaves;
// - the signal advances monotonically and leaves through the ring; the base ring stays in frame;
// - the final state: all five panels aligned in one stack and the application revealed;
// - reverse scrolling reproduces the forward states exactly. Desktop and phone (touch).
import assert from "node:assert/strict";
import { chromium } from "playwright";

const origin = process.env.NUUVIXX_TEST_ORIGIN || "http://127.0.0.1:3002";
const gpu = process.platform === "linux" ? ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"] : ["--use-angle=d3d11", "--enable-gpu", "--ignore-gpu-blocklist"];
const browser = await chromium.launch({ executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE, args: gpu });

const STAGES = [
  { id: "interface", title: "Build the experience.", status: "1 finding" },
  { id: "integrations", title: "Connect everything.", status: "2 findings" },
  { id: "access", title: "Establish trust.", status: "No findings" },
  { id: "data", title: "Protect the data.", status: /Repaired|Risk logged|known risk|In scope|finding/ },
  { id: "delivery", title: "Prove it works.", status: /Verified|Repaired/ },
];

/** Scroll so chapter position f is centred (f may be negative: the lead-in), and wait for the scene to settle there. */
async function at(page, f) {
  await page.evaluate(f => {
    const centres = [...document.querySelectorAll("[data-core-chapter]")].map(c => { const r = c.getBoundingClientRect(); return r.top + scrollY + r.height / 2; });
    const nav = parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--navigation-height")) || 0;
    const i = Math.max(0, Math.min(centres.length - 2, Math.floor(f)));
    scrollTo(0, centres[i] + (f - i) * (centres[i + 1] - centres[i]) - nav - (innerHeight - nav) / 2);
  }, f);
  await page.waitForFunction(f => {
    const stats = document.querySelector("#system canvas").coreStats?.();
    return stats && Math.abs(stats.chapter - f) < 2e-3;
  }, f, { timeout: 15000 });
  await page.waitForTimeout(60);
  return page.evaluate(() => {
    const system = document.querySelector("#system");
    const canvas = system.querySelector("canvas");
    return { stats: canvas.coreStats(), panels: canvas.corePanels(), bounds: canvas.coreBounds(), signal: Number(system.dataset.coreSignal), chapter: system.dataset.chapter };
  });
}

const intersects = (a, b) => a.min.every((v, k) => v < b.max[k]) && b.min.every((v, k) => v < a.max[k]);

async function run(name, viewport, touch) {
  const context = await browser.newContext({ viewport, hasTouch: touch, isMobile: touch });
  const page = await context.newPage();
  const errors = [];
  page.on("pageerror", error => errors.push(error.message));
  page.on("console", message => { if (message.type() === "error") errors.push(message.text()); });
  await page.goto(origin + "/", { waitUntil: "networkidle" });
  await page.evaluate(() => scrollTo(0, 40));
  await page.evaluate(() => document.querySelector("#system").scrollIntoView());
  await page.waitForFunction(() => document.querySelector("#system").dataset.engine === "ready", null, { timeout: 60000 });
  assert.equal((await page.evaluate(() => document.querySelector("#system canvas").coreStats().story)), "inspect");
  const minWidth = name === "wide" ? .3 : .6;

  // Lead-in: the stack, nothing out yet.
  const lead = await at(page, -.6);
  assert.ok(lead.panels.every(p => p.focus < .01), `${name}: no panel is out before the walkthrough`);

  const forward = {};
  let previousSignal = -1;
  for (const [i, stage] of STAGES.entries()) {
    const early = await at(page, i - .12);
    const held = await at(page, i);
    const late = await at(page, i + .12);
    forward[i] = held;
    // The page line arrives as the stage pins (the Interface chapter centre); the signal then enters on the panel.
    if (i === 0) assert.ok(late.signal > 0, `${name}: the signal enters during the Interface chapter`);
    const p = held.panels;
    assert.equal(held.chapter, stage.id, `${name}: chapter ${stage.id}`);
    // Exactly one panel out: this stage's.
    // Scroll lands on whole pixels, so weights are compared within 0.01.
    p.forEach((panel, k) => assert.ok(Math.abs(panel.focus - (k === i ? 1 : 0)) < .01, `${name} ${stage.id}: ${panel.id} focus ${panel.focus}`));
    const active = p[i];
    // Stable inspection interval: the panel does not move while its chapter is read.
    for (const other of [early.panels[i], late.panels[i]]) {
      for (const edge of ["left", "right", "top", "bottom"]) assert.ok(Math.abs(other.screen[edge] - active.screen[edge]) < 1, `${name} ${stage.id}: panel moves during its chapter (${edge})`);
    }
    // Oriented toward the visitor, inside the canvas, and large enough to read.
    assert.ok(active.facing > .9, `${name} ${stage.id}: facing ${active.facing}`);
    const s = active.screen;
    assert.ok(s.left >= 0 && s.right <= active.width && s.top >= 0 && s.bottom <= active.height, `${name} ${stage.id}: panel leaves the canvas ${JSON.stringify(s)}`);
    assert.ok((s.right - s.left) / active.width >= minWidth, `${name} ${stage.id}: panel is ${(s.right - s.left) / active.width} of the width`);
    // Separated from the stack: its bounds overlap no other panel's.
    p.forEach((panel, k) => { if (k !== i) assert.ok(!intersects(active.box, panel.box), `${name} ${stage.id}: overlaps ${panel.id}`); });
    // Its findings are shown while it is out.
    const expected = stage.status;
    assert.ok(typeof expected === "string" ? active.status === expected : expected.test(active.status ?? ""), `${name} ${stage.id}: status ${active.status}`);
    // The chapter's explanation is the one in view.
    const title = await page.evaluate(id => document.getElementById(`core-${id}-title`).textContent, stage.id);
    assert.equal(title, stage.title);
    // The base ring stays in frame.
    const ring = held.bounds.ring;
    assert.ok(ring.left >= 0 && ring.right <= held.bounds.width && ring.top >= 0 && ring.bottom <= held.bounds.height, `${name} ${stage.id}: base ring cropped ${JSON.stringify(ring)}`);
    // The signal only moves forward.
    assert.ok(held.signal >= previousSignal, `${name} ${stage.id}: signal went back`);
    previousSignal = held.signal;
    // Handoff: the panel is home before the next one leaves.
    if (i < STAGES.length - 1) {
      const between = await at(page, i + .5);
      assert.ok(between.panels.every(panel => panel.focus < .01), `${name}: every panel home between ${stage.id} and the next`);
    }
  }

  // The finished system: five aligned panels, the application revealed, the signal out through the ring.
  const final = await at(page, 5);
  assert.equal(final.chapter, "release");
  assert.ok(final.panels.every(p => p.focus < .01), `${name}: all panels home`);
  assert.equal(final.stats.application, true, `${name}: application revealed`);
  assert.ok(final.signal > .995, `${name}: signal left through the ring`);
  const centres = final.panels.map(p => p.box.min.map((v, k) => (v + p.box.max[k]) / 2));
  for (const c of centres) assert.ok(Math.abs(c[0] - centres[0][0]) < .02 && Math.abs(c[2] - centres[0][2]) < .02, `${name}: panels aligned`);
  const ys = centres.map(c => c[1]);
  for (let k = 1; k < ys.length; k++) assert.ok(ys[k] < ys[k - 1], `${name}: panels stacked in order`);
  const ring = final.bounds.ring;
  assert.ok(ring.left >= 0 && ring.right <= final.bounds.width && ring.top >= 0 && ring.bottom <= final.bounds.height, `${name}: handover ring in frame`);

  // Reverse: the same chapter positions give the same states.
  for (const i of [3, 1, 0]) {
    const back = await at(page, i);
    back.panels.forEach((panel, k) => {
      assert.ok(Math.abs(panel.focus - forward[i].panels[k].focus) < .01, `${name}: reverse focus at ${i}`);
      for (const edge of ["left", "right", "top", "bottom"]) assert.ok(Math.abs(panel.screen[edge] - forward[i].panels[k].screen[edge]) < 1, `${name}: reverse pose at ${i}`);
    });
    assert.ok(Math.abs(back.signal - forward[i].signal) < .005, `${name}: reverse signal at ${i}`);
  }
  assert.deepEqual(errors, [], `${name}: console errors`);
  await context.close();
  const s0 = forward[0].panels[0].screen;
  console.log(`${name}: five inspection stages, handoffs, final assembly and reverse verified (inspected panel ${Math.round(s0.right - s0.left)}px wide, facing ${forward[0].panels[0].facing.toFixed(2)})`);
}

try {
  await run("wide", { width: 1440, height: 900 }, false);
  await run("narrow", { width: 390, height: 844 }, true);
} finally {
  await browser.close();
}
