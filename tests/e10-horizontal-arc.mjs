// Runtime geometry checks for the homepage walkthrough. Run against a production build.
import assert from "node:assert/strict";
import { chromium } from "playwright";

const origin = process.env.NUUVIXX_TEST_ORIGIN || "http://127.0.0.1:3002";
const browser = await chromium.launch({ executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE });
const chapters = [
  ["interface", "Build the experience.", "A sample storefront built around the customer journey."],
  ["integrations", "Connect everything.", "Connect the services your business depends on."],
  ["access", "Establish trust.", "The right access. The right boundaries."],
  ["data", "Protect what matters.", "Reliable information, storage and recovery."],
  ["delivery", "Prove it works.", "Test, verify and prepare for production."],
  ["release", "Ready to ship.", "One connected software system."],
];
const hold = i => .07 + i * .172;
const frames = page => page.evaluate(() => new Promise(resolve =>
  requestAnimationFrame(() => requestAnimationFrame(() => requestAnimationFrame(resolve)))));
const scroll = async (page, y) => {
  await page.evaluate(y => scrollTo({ top: y, behavior: "instant" }), y);
  await frames(page);
};

function limits(page) {
  return page.evaluate(() => {
    const root = document.querySelector("#system").getBoundingClientRect();
    const stage = document.querySelector("[data-core-stage]");
    const inset = Number.parseFloat(getComputedStyle(stage).top);
    return { start: scrollY + root.top - inset, span: root.height - stage.offsetHeight, inset };
  });
}
function snapshot(page) {
  return page.evaluate(() => {
    const system = document.querySelector("#system");
    const rect = el => el.getBoundingClientRect().toJSON();
    const opacity = el => {
      let value = 1;
      for (let node = el; node; node = node.parentElement) {
        const style = getComputedStyle(node);
        if (style.display === "none" || style.visibility === "hidden") return 0;
        value *= Number(style.opacity);
      }
      return value;
    };
    const art = [...system.querySelectorAll("[data-arc-visual]")].map(el => ({
      ...rect(el), id: el.dataset.arcVisual, opacity: opacity(el), loaded: el.complete && el.naturalWidth > 0,
    }));
    const copy = [...system.querySelectorAll("[data-core-chapter]")].map(li => {
      const heading = li.querySelector("h2,h3");
      const body = li.querySelector("p");
      return { heading: heading.textContent, body: body.textContent, opacity: opacity(heading), box: rect(heading), descriptionBox: rect(body) };
    });
    const track = system.querySelector("[data-arc-track]");
    const platform = system.querySelector("[data-arc-platform]");
    const trackCentre = track.getPointAtLength(track.getTotalLength() / 2).matrixTransform(track.getScreenCTM());
    return {
      art, copy, current: system.dataset.chapter, stage: rect(system.querySelector("[data-core-stage]")),
      platform: rect(platform), rim: rect(platform.querySelector("ellipse:last-child")), trackCentreY: trackCentre.y, platformOpacity: opacity(platform),
      track: { length: track.getTotalLength(), opacity: opacity(track) * Number(getComputedStyle(track).strokeOpacity), stroke: getComputedStyle(track).stroke },
      overflow: document.documentElement.scrollWidth - innerWidth,
    };
  });
}
const inside = (r, s) => r.left >= s.left - 1 && r.right <= s.right + 1 && r.top >= s.top - 1 && r.bottom <= s.bottom + 1;
const overlaps = (r, s) => r.left < s.right && r.right > s.left && r.top < s.bottom && r.bottom > s.top;
const near = (a, b, label, tolerance = 1) => assert.ok(Math.abs(a - b) <= tolerance, `${label}: ${a} vs ${b}`);

function stable(s, i, inset) {
  const [id, heading, body] = chapters[i];
  assert.equal(s.current, id);
  assert.equal(s.copy[i].heading, heading);
  assert.equal(s.copy[i].body, body);
  assert.ok(s.copy[i].opacity > .95 && inside(s.copy[i].box, s.stage), id + " copy in view");
  assert.equal(s.art.length, 6);
  for (const [k, item] of s.art.entries()) {
    assert.equal(item.id, chapters[k][0]);
    if (k === i) {
      assert.ok(item.loaded && item.opacity > .98 && inside(item, s.stage), id + " visible and decoded");
      assert.ok(item.width > s.stage.width * .3 && item.height > 50, id + " dominant visual");
      assert.ok(!overlaps(item, s.copy[i].descriptionBox) && !overlaps(item, s.copy[i].box), id + " artwork clears text");
    } else {
      assert.ok(k < i ? item.right <= s.stage.left + 1 : item.left >= s.stage.right - 1, id + ": neighbouring " + item.id + " outside scene");
    }
  }
  near(s.stage.top, inset, "sticky inset");
  assert.equal(s.overflow, 0);
  assert.ok(s.track.length > s.stage.width * .65 && s.track.stroke !== "none" && s.track.opacity >= .45, "persistent gold path");
  if (s.stage.width >= 1200) {
    assert.equal(s.platformOpacity, 0, "desktop floor stays hidden");
    assert.ok(s.trackCentreY > s.art[i].bottom, "desktop signal sits below the artwork");
  } else {
    assert.ok(s.platformOpacity > .5 && s.platform.height > 5 && inside(s.platform, s.stage), "complete platform in view");
    assert.ok(inside(s.rim, s.platform) && s.trackCentreY < s.rim.top, "the arc passes above the complete illuminated rim");
  }
}

async function signal(page, pieceNames) {
  return page.evaluate(names => names.map(name => {
    const group = document.querySelector(`[data-piece="${name}"]`);
    const path = group.querySelector("path:last-child");
    const ends = [0, path.getTotalLength()].map(n => {
      const point = path.getPointAtLength(n).matrixTransform(path.getScreenCTM());
      return { x: point.x, y: point.y };
    });
    return { ends, progress: group.hasAttribute("data-drawn") ? 1 - parseFloat(getComputedStyle(path).strokeDashoffset) : 0 };
  }), pieceNames);
}
const joins = (a, b, label) => assert.ok(Math.hypot(a.x - b.x, a.y - b.y) < 3, label + " endpoints " + JSON.stringify([a, b]));

async function signalClearsCopy(page, index) {
  return page.evaluate(index => {
    const caption = document.querySelectorAll("[data-arc-copy]")[index];
    const lines = [...caption.children].flatMap(el => {
      const range = new Range();
      range.selectNodeContents(el);
      return [...range.getClientRects()];
    });
    const paths = document.querySelectorAll("[data-core-signal-path] [data-piece] path:last-child");
    for (const path of paths) {
      const length = path.getTotalLength(), matrix = path.getScreenCTM();
      for (let n = 0; n < length; n += 3) {
        const p = path.getPointAtLength(n).matrixTransform(matrix);
        if (lines.some(r => p.x > r.left - 1 && p.x < r.right + 1 && p.y > r.top - 1 && p.y < r.bottom + 1)) return false;
      }
    }
    return true;
  }, index);
}

async function measureFrames(page, range) {
  return page.evaluate(({ start, span }) => new Promise(resolve => {
    const intervals = [];
    const steps = 100;
    let frame = 0, previous = 0;
    function next(time) {
      if (frame > 0) intervals.push(time - previous);
      previous = time;
      scrollTo({ top: start + frame / steps * span, behavior: "instant" });
      if (++frame <= steps) requestAnimationFrame(next);
      else {
        intervals.sort((a, b) => a - b);
        const sources = new Set([...document.querySelectorAll("[data-arc-visual]")].map(image => image.currentSrc));
        const assets = performance.getEntriesByType("resource").filter(resource => sources.has(resource.name));
        resolve({ frames: intervals.length, p50ms: +intervals[49].toFixed(1), p95ms: +intervals[94].toFixed(1),
          assetCount: new Set(assets.map(resource => resource.name)).size,
          encodedBytes: assets.reduce((n, item) => n + item.encodedBodySize, 0) });
      }
    }
    requestAnimationFrame(next);
  }), range);
}

async function walkthrough(viewport, touch = false) {
  const page = await browser.newPage({ viewport, hasTouch: touch, isMobile: touch });
  const errors = [];
  page.on("pageerror", e => errors.push(e.message));
  await page.goto(origin, { waitUntil: "networkidle" });
  assert.equal(await page.locator("#system canvas").count(), 0, "homepage renderer removed");
  await page.waitForFunction(() => getComputedStyle(document.querySelector("[data-core-stage]")).position === "sticky");
  const range = await limits(page);
  const at = p => scroll(page, range.start + range.span * p);
  await scroll(page, range.start - viewport.height * .4);
  const [hero, entry] = await signal(page, ["hero", "core-in"]);
  joins(hero.ends[1], entry.ends[0], "hero to arc");
  if (entry.progress > 0) near(hero.progress, 1, "hero completed before entry", .001);

  await scroll(page, range.start + range.inset - viewport.height);
  const approach = await snapshot(page);
  assert.ok(approach.art[0].left >= approach.stage.right, "first artwork starts beyond the right boundary");
  await scroll(page, range.start - viewport.height * .25);
  const entering = await snapshot(page);
  assert.ok(entering.art[0].left < approach.art[0].left, "first artwork travels left during the approach");
  await at(0);
  const arrived = await snapshot(page);
  assert.ok(inside(arrived.art[0], arrived.stage), "first artwork is centered when the pin begins");
  let base, previousArc = -1;
  const samples = [];
  for (let i = 0; i < chapters.length; i++) {
    await at(hold(i));
    const s = await snapshot(page);
    stable(s, i, range.inset);
    assert.ok(await signalClearsCopy(page, i), "signal clears the chapter heading and description");
    const [inlet, arc, outlet] = await signal(page, ["core-in", "arc", "core-out"]);
    joins(inlet.ends[1], arc.ends[0], "inlet to permanent arc");
    joins(arc.ends[1], outlet.ends[0], "permanent arc to outlet");
    near(inlet.progress, 1, "entry complete while riding arc", .001);
    assert.ok(arc.progress >= previousArc, "signal travels forward");
    if (outlet.progress > 0) near(arc.progress, 1, "arc complete before exit", .001);
    previousArc = arc.progress;
    if (viewport.width < 1200) {
      base ??= s.platform;
      for (const key of ["left", "top", "width", "height"]) near(s.platform[key], base[key], "platform stays fixed");
    }
    for (const offset of [-.008, .008]) {
      await at(hold(i) + offset);
      const state = await snapshot(page);
      near(state.art[i].left, s.art[i].left, "stationary inspection interval");
    }
    if (i === chapters.length - 1) break;
    let previous = s.art;
    let moving = 0, arcDepth = 0;
    for (let step = 1; step <= 14; step++) {
      const p = hold(i) + .172 * step / 14;
      await at(p);
      const mid = await snapshot(page);
      for (const k of [i, i + 1]) {
        const delta = previous[k].left - mid.art[k].left;
        assert.ok(delta >= -1 && delta <= s.stage.width * .42, "continuous right-to-left translation");
        if (delta > 2) moving++;
        if (overlaps(mid.art[k], s.stage)) assert.ok(mid.art[k].opacity >= .98, "visible art retains opacity");
      }
      if (overlaps(mid.art[i], mid.stage)) arcDepth = Math.max(arcDepth, mid.art[i].top - s.art[i].top);
      assert.ok(!overlaps(mid.art[i], mid.art[i + 1]), "artwork does not overlap during handoff");
      assert.ok(mid.track.opacity >= .45, "arc survives transitions");
      if (viewport.width < 1200) assert.ok(mid.platformOpacity > .5, "narrow platform survives transitions");
      if (step === 7) samples.push({ p, x: mid.art[i].left, i });
      previous = mid.art;
    }
    assert.ok(moving >= 8, "multiple intermediate poses in each handoff");
    assert.ok(arcDepth >= 2 && arcDepth < s.stage.height * .2, "visible movement follows a shallow arc");
  }
  for (const sample of samples.reverse()) {
    await at(sample.p);
    near((await snapshot(page)).art[sample.i].left, sample.x, "reverse scrolling retraces the same curve");
  }
  await at(hold(2));
  const beforeKey = await page.evaluate(() => scrollY);
  await page.keyboard.press("PageDown");
  await page.waitForFunction(y => scrollY > y + 20, beforeKey);
  const afterKey = await page.evaluate(() => scrollY);
  await page.keyboard.press("PageUp");
  await page.waitForFunction(y => scrollY < y - 5, afterKey);
  await at(1);
  await scroll(page, range.start + range.span + viewport.height * .4);
  const released = await snapshot(page);
  assert.ok(released.stage.top < range.inset - 30, "sticky released into Studio");
  const [exit, studio] = await signal(page, ["core-out", "drop"]);
  joins(exit.ends[1], studio.ends[0], "arc to Studio");
  if (studio.progress > 0) near(exit.progress, 1, "arc finished before Studio", .001);
  await page.locator("footer").scrollIntoViewIfNeeded();
  await page.waitForFunction(() => document.querySelector("[data-signal]").dataset.segment === "settled");
  const [rim] = await signal(page, ["rim-left"]);
  near(rim.progress, 1, "portal lit", .001);
  await at(0);
  const metrics = await measureFrames(page, range);
  assert.equal(metrics.assetCount, 6, "all six distinct software illustrations loaded");
  console.log(viewport.width, metrics);

  await page.setViewportSize({ width: touch ? 430 : 1024, height: touch ? 860 : 768 });
  await frames(page);
  const resized = await limits(page);
  await scroll(page, resized.start + hold(2) * resized.span);
  stable(await snapshot(page), 2, resized.inset);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.waitForFunction(() => document.querySelector("#system").dataset.arcMode === "static");
  await checkStaticChapters(page);
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.waitForFunction(() => document.querySelector("#system").dataset.arcMode === "motion");
  const restored = await limits(page);
  await scroll(page, restored.start + hold(4) * restored.span);
  stable(await snapshot(page), 4, restored.inset);
  assert.deepEqual(errors, []);
  await page.close();
}

async function checkStaticChapters(page) {
  const list = page.locator("[data-core-chapter]");
  assert.equal(await list.count(), 6);
  let prev = -Infinity;
  for (const [i, [id, title]] of chapters.entries()) {
    const item = list.nth(i);
    assert.equal(await item.locator("h2,h3").textContent(), title);
    await item.scrollIntoViewIfNeeded();
    const position = await item.evaluate(el => el.getBoundingClientRect().top + scrollY);
    assert.ok(position > prev, "fallback chapters have distinct positions in document order");
    prev = position;
    const image = page.locator(`[data-arc-visual="${id}"]`);
    await image.scrollIntoViewIfNeeded();
    await image.evaluate(el => el.decode());
    assert.ok(await item.isVisible() && await image.isVisible());
    assert.ok(await item.evaluate(el => {
      const r = el.getBoundingClientRect();
      const a = el.querySelector("img").getBoundingClientRect();
      return a.left >= r.left - 1 && a.right <= r.right + 1 && a.top >= r.top - 1 && a.bottom <= r.bottom + 1
        && Number(getComputedStyle(el.querySelector("[data-arc-copy]")).opacity) > .95;
    }), "static copy and art fit their chapter");
  }
}
async function chapterLinks() {
  for (const [first, second] of [[3, 5], [5, 3]]) {
    const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
    const [id] = chapters[first];
    await page.goto(origin + "/#core-" + id, { waitUntil: "networkidle" });
    await page.waitForFunction(id => document.querySelector("#system").dataset.chapter === id, id, { timeout: 5000 });
    const range = await limits(page);
    stable(await snapshot(page), first, range.inset);
    await page.evaluate(id => { location.hash = "core-" + id; }, chapters[second][0]);
    await frames(page);
    stable(await snapshot(page), second, range.inset);
    await page.close();
  }
}
async function fallback(options) {
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, ...options });
  await page.goto(origin, { waitUntil: "networkidle" });
  await checkStaticChapters(page);
  if (options.reducedMotion && page.viewportSize().width >= 1200) {
    const marks = page.locator("[data-arc-milestone][data-lit]");
    assert.equal(await marks.count(), 6, "reduced motion shows the complete desktop journey");
    assert.ok(await marks.last().isVisible());
    assert.equal(await page.locator("[data-core-signal-path] [data-signal-head][data-on]").count(), 0);
    assert.equal(await page.locator("[data-arc-platform]").isVisible(), false);
  }
  await page.close();
}

try {
  await chapterLinks();
  await walkthrough({ width: 1440, height: 900 });
  await walkthrough({ width: 768, height: 1024 }, true);
  await walkthrough({ width: 390, height: 844 }, true);
  await fallback({ reducedMotion: "reduce" });
  await fallback({ viewport: { width: 1440, height: 900 }, reducedMotion: "reduce" });
  await fallback({ javaScriptEnabled: false });
  await fallback({ viewport: { width: 844, height: 390 } });
  console.log("Six chapters, intermediate and reverse motion, responsive geometry, signal handoffs, portal and static fallbacks passed.");
} finally {
  await browser.close();
}
