// Mission E8.2: the signal as one continuous journey, verified from runtime geometry and state.
// No screenshots are saved or inspected. The seam check reads pixel rows from an in-memory capture
// and reduces them to numbers.
//
// 1. Origin: the line starts on the tower in the hero artwork at every width, through scroll and pointer parallax.
// 2. Treatment: the stroke is the specified gold core and halo, with strong contrast on every background it crosses.
// 3. One journey: at every scroll position, forward and back, at most one piece is drawing, every earlier
//    piece is complete and every later one is empty. That includes the line inside the WebGL model.
// 4. Joins: neighbouring pieces meet at the same point at the moment the signal passes between them.
// 5. System Core: the in-scene signal follows the model's chapters (descends one panel per chapter to the
//    broken conduit, continues once the Data chapter repairs it, climbs through the layers, leaves at handover).
// 6. Landscape: the ring starts only when the signal lands, follows the ring and settles; reverse is identical.
// 7. Text: no part of the route crosses visible copy or a control.
// 8. Seams: no hard horizontal edge where one section's environment meets the next.
// 9. Resize, deep link, reload and return from another route keep the journey consistent.
// 10. Reduced motion and touch.
// Frame timing at the critical handoffs is in tests/e82-performance.mjs.
// Writes docs/design/e8/signal.json.
import assert from "node:assert/strict";
import { mkdirSync, writeFileSync } from "node:fs";
import { chromium } from "playwright";
import sharp from "sharp";

const origin = process.env.NUUVIXX_TEST_ORIGIN || "http://127.0.0.1:3002";
const executablePath = process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE;
const gpu = process.platform === "linux" ? ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"] : ["--enable-gpu", "--ignore-gpu-blocklist"];
const browser = await chromium.launch({ executablePath, args: gpu });
const report = {};
const ORDER = ["hero", "core-in", "core", "core-out", "drop", "rule", "spine", "labs-rule", "gutter", "sky", "rim-left"];

/** Wait until scrolling, the Core's eased position and the signal have stopped changing. */
const settle = page => page.evaluate(() => new Promise(resolve => {
  let last = "", still = 0;
  const step = () => {
    const key = `${scrollY}|${document.querySelector("#system")?.dataset.coreSignal}|${document.querySelector("[data-signal]")?.dataset.progress}`;
    if (key === last && !document.documentElement.hasAttribute("data-scrolling")) still++; else { still = 0; last = key; }
    if (still > 8) resolve(); else requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}));
const go = async (page, y) => { await page.evaluate(y => scrollTo(0, y), y); await settle(page); };

/** Drawn fraction and screen endpoints of every piece, plus the Core's in-scene progress. */
const snapshot = page => page.evaluate(() => {
  const pieces = {};
  for (const g of document.querySelectorAll("[data-piece]")) {
    const path = g.children[1];
    const u = g.hasAttribute("data-drawn") ? +(1 - parseFloat(getComputedStyle(path).strokeDashoffset)).toFixed(4) : 0;
    let a = null, b = null;
    if (path.getAttribute("d")) {
      const m = path.getScreenCTM(), length = path.getTotalLength();
      const p = path.getPointAtLength(0).matrixTransform(m), q = path.getPointAtLength(length).matrixTransform(m);
      a = [p.x, p.y]; b = [q.x, q.y];
    }
    pieces[g.dataset.piece] = { u, a, b };
  }
  const core = document.querySelector("#system").dataset;
  const closing = document.querySelector("[aria-labelledby=closing-heading]");
  const gate = closing.querySelector("[data-closing-gate]");
  return {
    scrollY,
    pieces,
    core: { ready: core.engine === "ready", progress: Number(core.coreSignal ?? 0), layer: core.signalLayer, chapter: core.chapter },
    segment: document.querySelector("[data-signal]").dataset.segment,
    progress: Number(document.querySelector("[data-signal]").dataset.progress),
    state: closing.dataset.state,
    p: Number(getComputedStyle(closing).getPropertyValue("--p")),
    glow: Number(getComputedStyle(gate).getPropertyValue("--glow")),
    heads: [...document.querySelectorAll("[data-signal-head][data-on]")].map(h => h.closest("svg").dataset.signalHero !== undefined ? "hero" : h.dataset.signalHead),
  };
});

/** The single-journey invariant on one snapshot. Returns the active piece. */
function journey(snap, label) {
  const u = ORDER.map(name => name === "core" ? (snap.core.ready ? snap.core.progress : null) : snap.pieces[name].u);
  const active = [];
  u.forEach((value, i) => {
    if (value === null) return;
    if (value > .001) for (let j = 0; j < i; j++) if (u[j] !== null) assert.ok(u[j] > .999, `${label}: ${ORDER[i]} (${value}) started before ${ORDER[j]} finished (${u[j]})`);
    if (value > .001 && value < .999) active.push(ORDER[i]);
  });
  assert.ok(active.length <= 1, `${label}: more than one piece drawing at once: ${active}`);
  assert.equal(snap.pieces["rim-left"].u, snap.pieces["rim-right"].u, `${label}: both sides of the ring light together`);
  assert.ok(snap.heads.filter(h => !/^rim/.test(h)).length <= 1, `${label}: more than one leading point: ${snap.heads}`);
  return active[0] ?? null;
}

/** Visible copy and filled controls, as screen rectangles. */
const textRects = (page, exempt) => page.evaluate(exempt => {
  const rects = [];
  const opacity = element => { let value = 1; for (let e = element; e; e = e.parentElement) value *= Number(getComputedStyle(e).opacity); return value; };
  const skip = element => element.closest("[data-core-rail]:not(:focus-within), [class*=skip], [class*=srOnly]") || (exempt && element.closest(exempt));
  const walker = document.createTreeWalker(document.querySelector("main"), NodeFilter.SHOW_TEXT);
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    const element = node.parentElement;
    if (!node.textContent.trim() || skip(element) || getComputedStyle(element).visibility === "hidden" || opacity(element) < .05) continue;
    const range = document.createRange();
    range.selectNodeContents(node);
    for (const r of range.getClientRects()) if (r.width > 1 && r.height > 1) rects.push([r.left, r.top, r.right, r.bottom, node.textContent.trim().slice(0, 28)]);
  }
  for (const element of document.querySelectorAll("main a, main button")) {
    const style = getComputedStyle(element);
    const filled = style.backgroundColor !== "rgba(0, 0, 0, 0)" || parseFloat(style.borderTopWidth) > 0;
    const r = element.getBoundingClientRect();
    if (filled && r.width && !skip(element) && opacity(element) > .05) rects.push([r.left, r.top, r.right, r.bottom, `[${element.textContent.trim().slice(0, 20)}]`]);
  }
  return rects;
}, exempt);

/** Points of drawn pieces that fall inside visible copy (2px margin). The tower's mast is artwork and exempt. */
async function crossings(page, names, exempt) {
  const rects = await textRects(page, exempt);
  return page.evaluate(({ names, rects }) => {
    const hits = [];
    for (const name of names) {
      const g = document.querySelector(`[data-piece='${name}']`);
      const path = g?.children[1];
      if (!path?.getAttribute("d") || !g.hasAttribute("data-drawn")) continue;
      const drawn = 1 - parseFloat(getComputedStyle(path).strokeDashoffset);
      const length = path.getTotalLength(), m = path.getScreenCTM();
      let from = 0;
      if (name === "hero") { const n = path.getAttribute("d").match(/-?[\d.]+/g).map(Number); from = Math.hypot(n[2] - n[0], n[3] - n[1]); }
      for (let s = from; s <= length * drawn; s += 3) {
        const q = path.getPointAtLength(s).matrixTransform(m);
        if (q.y < 0 || q.y > innerHeight) continue;
        const hit = rects.find(([l, t, r, b]) => q.x > l - 2 && q.x < r + 2 && q.y > t - 2 && q.y < b + 2);
        if (hit) { hits.push(`${name} × "${hit[4]}" at ${Math.round(q.x)},${Math.round(q.y + scrollY)}`); break; }
      }
    }
    return hits;
  }, { names, rects });
}

/** Largest jump in mean row luminance across a horizontal boundary (signal layers hidden). */
async function seam(page, selector, edge = "top") {
  const y = await page.evaluate(({ selector, edge }) => {
    const r = document.querySelector(selector).getBoundingClientRect();
    return Math.round((edge === "top" ? r.top : r.bottom) + scrollY);
  }, { selector, edge });
  const height = await page.evaluate(() => innerHeight);
  await go(page, y - Math.round(height / 2));
  const style = await page.addStyleTag({ content: "[data-signal], [data-signal-sky], [data-signal-hero], [data-core-signal-path], [data-closing-gate] { visibility: hidden !important }" });
  await page.waitForTimeout(120);
  const boundary = await page.evaluate(({ selector, edge }) => { const r = document.querySelector(selector).getBoundingClientRect(); return Math.round(edge === "top" ? r.top : r.bottom); }, { selector, edge });
  const width = await page.evaluate(() => innerWidth);
  const clip = { x: 0, y: Math.max(0, boundary - 90), width, height: 180 };
  const png = await page.screenshot({ clip });
  await style.evaluate(node => node.remove());
  // Decoded in memory and reduced to row means; the capture is never written or inspected.
  const { data, info } = await sharp(png).raw().toBuffer({ resolveWithObject: true });
  const rows = [];
  for (let y = 0; y < info.height; y++) {
    let sum = 0;
    for (let x = 0; x < info.width; x++) { const i = (y * info.width + x) * info.channels; sum += .2126 * data[i] + .7152 * data[i + 1] + .0722 * data[i + 2]; }
    rows.push(sum / info.width);
  }
  const scale = info.height / 180;
  const at = Math.round((boundary - clip.y) * scale);
  let jump = 0;
  for (let y = Math.max(1, at - 12 * scale); y < Math.min(info.height, at + 12 * scale); y++) jump = Math.max(jump, Math.abs(rows[y] - rows[y - 1]));
  return { jump: +jump.toFixed(2), above: +rows[Math.max(0, at - 40 * scale)].toFixed(1), below: +rows[Math.min(info.height - 1, at + 40 * scale)].toFixed(1) };
}

const contrast = (a, b) => {
  const lum = hex => { const c = hex.match(/\w\w/g).map(v => parseInt(v, 16) / 255).map(v => v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4); return .2126 * c[0] + .7152 * c[1] + .0722 * c[2]; };
  const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p);
  return (x + .05) / (y + .05);
};

const towerError = page => page.evaluate(() => {
  const image = document.querySelector("[data-hero-scene] img");
  const mark = document.querySelector("[data-signal-origin]");
  const point = image.currentSrc.includes("mobile") ? [133, 374] : [874, 489];
  const centre = new DOMPoint(+mark.getAttribute("cx"), +mark.getAttribute("cy")).matrixTransform(mark.getScreenCTM());
  const rect = image.getBoundingClientRect();
  const [fx, fy] = getComputedStyle(image).objectPosition.split(" ").map(v => parseFloat(v) / 100);
  const scale = Math.max(rect.width / image.naturalWidth, rect.height / image.naturalHeight);
  const x = rect.left + (rect.width - image.naturalWidth * scale) * fx + point[0] * scale;
  const y = rect.top + (rect.height - image.naturalHeight * scale) * fy + point[1] * scale;
  const hero = document.querySelector("[data-piece='hero'] path:last-child");
  const start = hero.getPointAtLength(0).matrixTransform(hero.getScreenCTM());
  return { error: +Math.hypot(centre.x - x, centre.y - y).toFixed(2), startError: +Math.hypot(start.x - centre.x, start.y - centre.y).toFixed(2), x: Math.round(x), y: Math.round(y) };
});

/** Sweep the whole page, checking the invariant (and optionally text crossings) at every step. */
async function sweep(page, step, label, options = {}) {
  const height = await page.evaluate(() => document.documentElement.scrollHeight - innerHeight);
  const trail = [];
  const hits = new Set();
  const positions = [];
  for (let y = 0; y <= height; y += step) positions.push(y);
  positions.push(height);
  for (const y of options.reverse ? positions.reverse() : positions) {
    await go(page, y);
    const snap = await snapshot(page);
    trail.push({ y: Math.round(snap.scrollY), active: journey(snap, `${label} @${Math.round(snap.scrollY)}`), segment: snap.segment, progress: snap.progress, core: snap.core.progress, state: snap.state });
    if (options.text) for (const hit of await crossings(page, options.text, options.exempt?.(snap))) hits.add(hit);
  }
  return { trail, hits: [...hits] };
}

try {
  // ---------- Desktop ----------
  {
    const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
    const errors = [];
    page.on("pageerror", error => errors.push(error.message));
    page.on("console", message => { if (message.type() === "error") errors.push(message.text()); });
    await page.goto(origin + "/", { waitUntil: "networkidle" });
    await page.waitForSelector("[data-signal][data-ready]");
    await page.locator("[data-hero-scene] img").evaluate(img => img.decode());

    // 1. Origin, through pointer parallax and the hero's scroll movement.
    const atRest = await towerError(page);
    await page.mouse.move(1300, 600);
    await page.waitForTimeout(700);
    await go(page, 240);
    const moved = await towerError(page);
    assert.ok(atRest.error < 1.5 && moved.error < 1.5, `beacon on the tower: ${atRest.error}px, ${moved.error}px`);
    assert.ok(atRest.startError < .5 && moved.startError < .5, "the line starts at the beacon");
    assert.ok(Math.abs(moved.y - atRest.y) > 20 || Math.abs(moved.x - atRest.x) > 5, "the origin moved with the artwork and stayed on it");
    report.origin = { atRest, moved };

    // 2. Treatment.
    const stroke = await page.evaluate(() => {
      const [halo, core] = document.querySelector("[data-piece='drop']").children;
      const read = el => { const s = getComputedStyle(el); return { width: s.strokeWidth, color: s.stroke, opacity: s.strokeOpacity, effect: s.vectorEffect }; };
      return { core: read(core), halo: read(halo) };
    });
    assert.deepEqual(stroke.core, { width: "2px", color: "rgb(255, 196, 126)", opacity: "1", effect: "non-scaling-stroke" });
    assert.deepEqual(stroke.halo, { width: "7px", color: "rgb(255, 157, 85)", opacity: "0.2", effect: "non-scaling-stroke" });
    const backgrounds = { page: "13151d", surface: "17171e", seam: "1e1c22", sky: "2d2b30", workbench: "1d1b23" };
    const ratios = Object.fromEntries(Object.entries(backgrounds).map(([name, hex]) => [name, +contrast("ffc47e", hex).toFixed(1)]));
    assert.ok(Object.values(ratios).every(r => r >= 7), `contrast ${JSON.stringify(ratios)}`);
    report.treatment = { stroke, contrast: ratios };

    // 3 + 7. One journey forward and back, and no route over copy.
    const forward = await sweep(page, 160, "forward", { text: ["hero", "core-in", "core-out", "drop", "rule", "spine", "labs-rule", "gutter", "sky", "rim-left", "rim-right"] });
    const order = forward.trail.map(t => t.active).filter(Boolean).filter((name, i, all) => name !== all[i - 1]);
    assert.deepEqual(order.filter(name => ORDER.includes(name)), ORDER.filter(name => order.includes(name)), "pieces draw in route order");
    for (const name of ["hero", "core-in", "core", "core-out", "drop", "rule", "spine", "labs-rule", "gutter", "sky", "rim-left"]) assert.ok(order.includes(name), `the signal is seen drawing ${name}`);
    for (let i = 1; i < forward.trail.length; i++) assert.ok(forward.trail[i].progress >= forward.trail[i - 1].progress, "journey progress never goes back while scrolling down");
    assert.deepEqual(forward.hits, [], "the route stays clear of copy and controls");
    const back = await sweep(page, 230, "reverse", { reverse: true });
    for (let i = 1; i < back.trail.length; i++) assert.ok(back.trail[i].progress <= back.trail[i - 1].progress, "journey retracts while scrolling up");
    report.journey = { order, samples: forward.trail.length + back.trail.length, textCrossings: forward.hits.length };

    // 4. Joins, each measured when the signal passes it.
    const joins = {};
    const gap = (a, b) => +Math.hypot(a[0] - b[0], a[1] - b[1]).toFixed(2);
    await go(page, 0);
    let s = await snapshot(page);
    joins.heroToCore = gap(s.pieces.hero.b, s.pieces["core-in"].a);
    for (const [a, b] of [["drop", "rule"], ["rule", "spine"], ["spine", "labs-rule"], ["labs-rule", "gutter"]]) joins[`${a}→${b}`] = gap(s.pieces[a].b, s.pieces[b].a);
    const marks = await page.evaluate(() => {
      const nav = parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--navigation-height"));
      const core = document.querySelector("#system").getBoundingClientRect();
      const closing = document.querySelector("[aria-labelledby=closing-heading]").getBoundingClientRect();
      return { release: core.bottom + scrollY - innerHeight + 60, closing: closing.top + scrollY - innerHeight * .6, nav };
    });
    await go(page, marks.release);
    s = await snapshot(page);
    joins.coreToStudio = gap(s.pieces["core-out"].b, s.pieces.drop.a);
    await go(page, marks.closing);
    s = await snapshot(page);
    joins.gutterToSky = gap(s.pieces.gutter.b, s.pieces.sky.a);
    const landings = [];
    for (const p of [.3, .5, .64, .7, .8, .95]) {
      await page.evaluate(p => { const c = document.querySelector("[aria-labelledby=closing-heading]"); scrollTo(0, c.getBoundingClientRect().top + scrollY - innerHeight + c.offsetHeight * p); }, p);
      await settle(page);
      s = await snapshot(page);
      landings.push(gap(s.pieces.sky.b, s.pieces["rim-left"].a), gap(s.pieces["rim-left"].a, s.pieces["rim-right"].a));
    }
    joins.skyToRing = Math.max(...landings);
    assert.ok(joins.heroToCore < 3 && joins.coreToStudio < 3 && joins.gutterToSky < 5 && joins.skyToRing < 1.5, `joins ${JSON.stringify(joins)}`);
    for (const key of ["drop→rule", "rule→spine", "spine→labs-rule", "labs-rule→gutter"]) assert.ok(joins[key] < .5, `${key} ${joins[key]}`);
    report.joins = joins;

    // 5. The System Core's own stretch follows the model's chapters.
    const chapter = async f => {
      await page.evaluate(f => {
        const centres = [...document.querySelectorAll("[data-core-chapter]")].map(c => { const r = c.getBoundingClientRect(); return r.top + scrollY + r.height / 2; });
        const nav = parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--navigation-height"));
        const i = Math.min(centres.length - 2, Math.floor(f));
        scrollTo(0, centres[i] + (f - i) * (centres[i + 1] - centres[i]) - nav - (innerHeight - nav) / 2);
      }, f);
      await settle(page);
      const snap = await snapshot(page);
      const entry = await page.evaluate(() => { const p = document.querySelector("[data-piece='core-in'] path:last-child"); const e = p.getPointAtLength(p.getTotalLength()).matrixTransform(p.getScreenCTM()); return [Math.round(e.x), Math.round(e.y)]; });
      return { f, progress: snap.core.progress, layer: snap.core.layer, chapter: snap.core.chapter, entry };
    };
    const core = [];
    for (const f of [0, .5, 1, 1.5, 2, 2.6, 3, 3.3, 3.6, 4.4, 5]) core.push(await chapter(f));
    const at = f => core.find(c => c.f === f);
    assert.ok(at(0).progress < .05, "the signal reaches the model as the walkthrough begins");
    for (const [a, b] of [[0, .5], [.5, 1], [1, 1.5], [1.5, 2], [2, 2.6], [2.6, 3]]) assert.ok(at(b).progress > at(a).progress, `it descends through the panels (${a} to ${b})`);
    assert.ok(at(3).progress < .4, "it reaches the broken conduit at the Data chapter");
    assert.ok(at(3.3).progress > at(3).progress, "it continues once the conduit is repaired");
    assert.ok(at(5).progress === 1 && at(4.4).progress < 1, "it leaves through the release ring at handover");
    const layers = new Set(core.map(c => c.layer).filter(layer => layer !== "none"));
    assert.ok(layers.size >= 2, `layers respond as the signal passes: ${[...layers]}`);
    assert.ok(new Set(core.map(c => c.entry.join())).size > 3, "the stage line follows the scene's projected entry point");
    report.systemCore = core;

    // 6. The ring responds to the signal's arrival and nothing else.
    const ring = [];
    for (let p = .2; p <= 1.0001; p += .02) {
      await page.evaluate(p => { const c = document.querySelector("[aria-labelledby=closing-heading]"); scrollTo(0, c.getBoundingClientRect().top + scrollY - innerHeight + c.offsetHeight * p); }, p);
      await settle(page);
      const snap = await snapshot(page);
      ring.push({ p: +snap.p.toFixed(3), sky: snap.pieces.sky.u, rim: snap.pieces["rim-left"].u, glow: snap.glow, state: snap.state });
    }
    for (const r of ring) {
      if (r.sky < 1) assert.ok(r.rim === 0 && r.glow === 0, `ring lit before the signal landed: ${JSON.stringify(r)}`);
      if (r.rim < 1) assert.ok(r.glow === 0 || r.rim > 0, "warmth follows the rim light");
    }
    const landed = ring.find(r => r.sky === 1);
    assert.ok(landed && ring.some(r => r.rim > 0 && r.rim < 1) && ring.at(-1).rim === 1 && ring.at(-1).glow === 1 && ring.at(-1).state === "settled");
    const settledAt = ring.find(r => r.state === "settled").p;
    assert.ok(settledAt <= .92, `settled while still pinned (p=${settledAt})`);
    const ringBack = [];
    for (const r of [...ring].reverse().filter((_, i) => i % 3 === 0)) {
      await page.evaluate(p => { const c = document.querySelector("[aria-labelledby=closing-heading]"); scrollTo(0, c.getBoundingClientRect().top + scrollY - innerHeight + c.offsetHeight * p); }, r.p);
      await settle(page);
      const snap = await snapshot(page);
      assert.deepEqual({ sky: snap.pieces.sky.u, rim: snap.pieces["rim-left"].u, glow: snap.glow, state: snap.state }, { sky: r.sky, rim: r.rim, glow: r.glow, state: r.state }, `reverse at p=${r.p}`);
      ringBack.push(r.p);
    }
    await page.evaluate(() => document.querySelector("footer").scrollIntoView());
    await settle(page);
    const running = await page.evaluate(() => document.getAnimations().filter(a => a.playState === "running").length);
    assert.equal(running, 0, "nothing keeps animating once the scene has settled");
    report.ring = { states: ring.map(r => `${r.p}:${r.state}`), settledAt, reverseChecked: ringBack.length };

    // 8. Seams between environments.
    const seams = {
      heroToCore: await seam(page, "#system"),
      coreToStudio: await seam(page, "#system", "bottom"),
      labsToWorkbench: await seam(page, "[aria-labelledby=evidence-heading]"),
      workbenchToLandscape: await seam(page, "[aria-labelledby=closing-heading]"),
      landscapeToFooter: await seam(page, "footer"),
    };
    for (const [name, value] of Object.entries(seams)) assert.ok(value.jump < 2, `hard edge at ${name}: ${JSON.stringify(value)}`);
    const tokens = await page.evaluate(() => {
      const closing = document.querySelector("[aria-labelledby=closing-heading]");
      const evidence = getComputedStyle(document.querySelector("[aria-labelledby=evidence-heading]"), "::after").backgroundImage;
      const atmosphere = getComputedStyle(closing.querySelector("[data-closing-scene] > div:nth-child(3)")).backgroundImage;
      return { evidenceEnds: evidence.trim().slice(-30), atmosphereStarts: atmosphere.slice(0, 60), veil: getComputedStyle(closing.querySelector("[data-closing-scene] > div:nth-child(2)")).backgroundColor };
    });
    assert.ok(tokens.evidenceEnds.includes("rgb(30, 28, 34)") && tokens.atmosphereStarts.includes("rgb(30, 28, 34)") && tokens.veil === "rgb(30, 28, 34)", `shared seam colour ${JSON.stringify(tokens)}`);
    report.seams = { ...seams, tokens };

    // 9. Resize mid-journey, deep link, return from another route.
    await page.evaluate(() => document.querySelector("#studio-labs").scrollIntoView());
    await settle(page);
    await page.setViewportSize({ width: 1100, height: 860 });
    await page.waitForTimeout(300);
    await settle(page);
    journey(await snapshot(page), "after resize");
    s = await snapshot(page);
    for (const [a, b] of [["drop", "rule"], ["rule", "spine"], ["spine", "labs-rule"], ["labs-rule", "gutter"]]) assert.ok(gap(s.pieces[a].b, s.pieces[b].a) < .5, `join ${a}→${b} after resize`);
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto(origin + "/#studio-labs", { waitUntil: "networkidle" });
    await page.waitForSelector("[data-signal][data-ready]");
    await settle(page);
    const deep = await snapshot(page);
    journey(deep, "deep link");
    assert.ok(deep.pieces["core-out"].u === 1 && deep.pieces.hero.u === 1 && deep.progress > .3, "a deep link shows the journey already travelled");
    await page.reload({ waitUntil: "networkidle" });
    await page.waitForSelector("[data-signal][data-ready]");
    await settle(page);
    journey(await snapshot(page), "reload");
    await page.getByRole("link", { name: /Nuuvixx Secure/ }).first().click();
    await page.waitForURL("**/studio/secure", { waitUntil: "commit" });
    await page.goBack();
    await page.waitForURL(url => url.pathname === "/", { waitUntil: "commit" });
    await page.waitForSelector("[data-signal][data-ready]");
    await settle(page);
    const returned = await snapshot(page);
    journey(returned, "return from another route");
    assert.deepEqual(errors, []);
    report.navigation = { deepLink: { segment: deep.segment, progress: deep.progress }, returned: { segment: returned.segment, progress: returned.progress } };
    console.log(`Desktop: tower ${atRest.error}px, one journey over ${report.journey.samples} samples (${order.join(" → ")}), joins ≤ ${Math.max(...Object.values(joins))}px, no copy crossed, ring follows the landing (settled at p=${settledAt}), largest seam jump ${Math.max(...Object.values(seams).map(v => v.jump))}`);
    await page.close();
  }

  // ---------- Other widths: origin, journey, joins, copy ----------
  report.widths = {};
  for (const viewport of [{ width: 390, height: 844, touch: true }, { width: 768, height: 1024 }, { width: 1920, height: 1080 }]) {
    const context = await browser.newContext({ viewport: { width: viewport.width, height: viewport.height }, hasTouch: Boolean(viewport.touch), isMobile: Boolean(viewport.touch) });
    const page = await context.newPage();
    await page.goto(origin + "/", { waitUntil: "networkidle" });
    await page.waitForSelector("[data-signal][data-ready]");
    await page.locator("[data-hero-scene] img").evaluate(img => img.decode());
    const tower = await towerError(page);
    assert.ok(tower.error < 1.5 && tower.startError < .5 && tower.x >= 0 && tower.x <= viewport.width, `tower at ${viewport.width}: ${JSON.stringify(tower)}`);
    const narrow = viewport.width <= 730;
    // Narrow screens stack copy over the scene: chapter cards scroll over the Core's stage, and the closing
    // copy arrives over the settled landscape. Those layers lie beneath the copy by design.
    const result = await sweep(page, Math.round(viewport.height * .3), `${viewport.width}px`, {
      text: ["hero", "core-in", "core-out", "drop", "rule", "spine", "labs-rule", "gutter", "sky", "rim-left", "rim-right"],
      exempt: () => narrow ? "[data-core-chapter], [aria-labelledby=closing-heading] h2, [aria-labelledby=closing-heading] h2 ~ *" : null,
    });
    assert.deepEqual(result.hits, [], `copy crossed at ${viewport.width}px`);
    await page.evaluate(() => scrollTo(0, 0));
    await settle(page);
    const s = await snapshot(page);
    for (const [a, b] of [["drop", "rule"], ["rule", "spine"], ["spine", "labs-rule"], ["labs-rule", "gutter"]]) assert.ok(Math.hypot(s.pieces[a].b[0] - s.pieces[b].a[0], s.pieces[a].b[1] - s.pieces[b].a[1]) < .5);
    assert.ok(Math.hypot(s.pieces.hero.b[0] - s.pieces["core-in"].a[0], s.pieces.hero.b[1] - s.pieces["core-in"].a[1]) < 3, "hero meets the Core stage");
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), viewport.width, "no horizontal overflow");
    report.widths[viewport.width] = { tower, samples: result.trail.length, order: [...new Set(result.trail.map(t => t.active).filter(Boolean))] };
    await context.close();
  }
  console.log("390 (touch) / 768 / 1920: tower registered, one journey, joins hold, no copy crossed, no overflow");

  // ---------- Reduced motion ----------
  {
    const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, reducedMotion: "reduce" });
    await page.goto(origin + "/", { waitUntil: "networkidle" });
    await page.waitForSelector("[data-signal][data-ready]");
    await page.evaluate(() => document.querySelector("#system").scrollIntoView());
    await page.waitForFunction(() => document.querySelector("#system").dataset.engine !== "loading" && document.querySelector("#system").dataset.engine !== "idle");
    await settle(page);
    const snap = await snapshot(page);
    const pieces = Object.entries(snap.pieces).filter(([, v]) => v.a);
    assert.ok(pieces.every(([, v]) => v.u === 1), `every piece drawn: ${pieces.filter(([, v]) => v.u !== 1).map(([k]) => k)}`);
    assert.deepEqual(snap.heads, [], "no travelling point");
    assert.ok(snap.state === "settled" && snap.glow === 1);
    if (snap.core.ready) assert.equal(snap.core.progress, 1, "the model shows the whole route");
    assert.equal(await page.evaluate(() => document.getAnimations().filter(a => a.playState === "running").length), 0);
    report.reducedMotion = { pieces: pieces.length, core: snap.core };
    console.log("Reduced motion: the whole route drawn and still, ring settled, no travelling point, nothing animating");
    await page.close();
  }

  // ---------- Without JavaScript: the settled ring ----------
  {
    const page = await browser.newPage({ javaScriptEnabled: false, viewport: { width: 1440, height: 900 } });
    await page.goto(origin + "/");
    const rim = await page.evaluate(() => {
      const g = document.querySelector("[data-piece='rim-left']");
      return { drawn: g.hasAttribute("data-drawn"), offset: getComputedStyle(g.children[1]).strokeDashoffset, state: document.querySelector("[aria-labelledby=closing-heading]").dataset.state };
    });
    assert.deepEqual(rim, { drawn: true, offset: "0px", state: "settled" });
    await page.close();
  }
} finally {
  await browser.close();
  mkdirSync("docs/design/e8", { recursive: true });
  writeFileSync("docs/design/e8/signal.json", JSON.stringify(report, null, 2) + "\n");
}
