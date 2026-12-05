// Mission E7.1: System Core presentation and the closing scene, verified without screenshots.
// - The closing light layers stay registered to the painted portal at every width (cover-crop maths).
// - The artwork for those layers is requested only once the section is reached.
// - The ring waits for the signal to land, then light runs round the rim and the ring warms; it is fully
//   settled before the pin releases, and replays identically in reverse.
// - Crossing into the footer: frame timing and long animation frames on a weak-device profile
//   (no GPU, 4x CPU throttle), and nothing left animating once the footer is reached.
// - System Core: no visible chapter rail or progress line; the chapter navigation is still there for
//   keyboard and screen-reader users and appears when focused.
// Writes docs/design/e7/motion-e71.json.
import assert from "node:assert/strict";
import { mkdirSync, writeFileSync } from "node:fs";
import { chromium } from "playwright";

const origin = process.env.NUUVIXX_TEST_ORIGIN || "http://127.0.0.1:3002";
const report = {};
const closingSelector = "section[aria-labelledby='closing-heading']";

const atProgress = async (page, fraction) => {
  const target = { progress: fraction, selector: closingSelector };
  await page.evaluate(({ progress, selector }) => {
    const section = document.querySelector(selector);
    window.scrollTo(0, section.getBoundingClientRect().top + scrollY - innerHeight + section.offsetHeight * progress);
  }, target);
  await page.waitForFunction(({ progress, selector }) => {
    const section = document.querySelector(selector);
    const actual = Number(getComputedStyle(section).getPropertyValue("--p"));
    return Math.abs(actual - progress) < .003;
  }, target);
  return page.evaluate(selector => {
    const section = document.querySelector(selector);
    const opacity = el => +Number(getComputedStyle(el).opacity).toFixed(3);
    const draw = name => { const g = section.querySelector(`[data-piece='${name}']`); return g.hasAttribute("data-drawn") ? +(1 - parseFloat(getComputedStyle(g.children[1]).strokeDashoffset)).toFixed(4) : 0; };
    const stage = section.firstElementChild.getBoundingClientRect();
    return {
      p: Number(getComputedStyle(section).getPropertyValue("--p")),
      state: section.dataset.state,
      approach: draw("sky"),
      rim: draw("rim-left"),
      glow: Number(getComputedStyle(section.querySelector("[data-closing-gate]")).getPropertyValue("--glow")),
      reflection: opacity(section.querySelector("[data-portal-reflection]")),
      plate: getComputedStyle(section.querySelector("[data-closing-scene] > div")).transform,
      pinned: Math.abs(stage.top - parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--navigation-height"))) < 2,
    };
  }, closingSelector);
};

const executablePath = process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE;
const gpu = process.platform === "linux"
  ? ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"]
  : ["--enable-gpu", "--ignore-gpu-blocklist"];
const browser = await chromium.launch({ executablePath, args: gpu });
try {
  // 1. Registration at four widths, and deferred artwork.
  report.registration = [];
  for (const viewport of [{ width: 390, height: 844 }, { width: 768, height: 1024 }, { width: 1440, height: 900 }, { width: 1920, height: 1080 }]) {
    const page = await browser.newPage({ viewport, reducedMotion: "reduce" });
    await page.goto(origin + "/", { waitUntil: "networkidle" });
    const before = await page.evaluate(() => performance.getEntriesByType("resource").some(entry => entry.name.includes("/cinema/horizon-wide.webp")));
    assert.equal(before, false, "the closing artwork is not requested before the section is reached");
    await page.evaluate(sel => document.querySelector(sel).scrollIntoView(), closingSelector);
    await page.locator(`${closingSelector} img`).evaluate(img => img.decode());
    const result = await page.evaluate(sel => {
      const section = document.querySelector(sel);
      const img = section.querySelector("[data-closing-scene] img");
      const gate = section.querySelector("[data-closing-gate]").getBoundingClientRect();
      const box = img.getBoundingClientRect();
      // Rendered artwork rectangle for object-fit: cover with the computed object-position.
      const scale = Math.max(box.width / img.naturalWidth, box.height / img.naturalHeight);
      const w = img.naturalWidth * scale, h = img.naturalHeight * scale;
      const [ox, oy] = getComputedStyle(img).objectPosition.split(" ").map(v => parseFloat(v) / 100);
      const art = { left: box.left + (box.width - w) * ox, top: box.top + (box.height - h) * oy, width: w, height: h };
      const rim = section.querySelector("[data-piece='rim-left'] path:last-child");
      const from = rim.getPointAtLength(0).matrixTransform(rim.getScreenCTM());
      // The ring's apex, measured from the artwork's pixels: where the signal lands.
      const foot = { x: art.left + art.width * 894 / 1536, y: art.top + art.height * 487 / 1024 };
      return {
        gateError: Math.max(Math.abs(gate.left - art.left), Math.abs(gate.top - art.top), Math.abs(gate.width - art.width), Math.abs(gate.height - art.height)),
        ringOffset: Math.hypot(from.x - foot.x, from.y - foot.y),
        portalInView: foot.x > 0 && foot.x < innerWidth,
        loaded: img.complete && img.naturalWidth > 0,
      };
    }, closingSelector);
    assert.ok(result.gateError < 1.5, `gate box off the artwork by ${result.gateError}px at ${viewport.width}`);
    assert.ok(result.ringOffset < 1.5, `ring layer off the painted portal by ${result.ringOffset}px at ${viewport.width}`);
    assert.ok(result.portalInView, `portal cropped out at ${viewport.width}`);
    assert.ok(result.loaded, "the artwork loads once the section is reached");
    report.registration.push({ width: viewport.width, ...result });
    await page.close();
  }
  console.log(`Closing light registered to the painted portal at 390/768/1440/1920 (max error ${Math.max(...report.registration.map(r => Math.max(r.gateError, r.ringOffset))).toFixed(2)}px); artwork deferred until reached`);

  // 2. Choreography forward and in reverse; settled before the pin releases.
  {
    const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
    await page.goto(origin + "/", { waitUntil: "networkidle" });
    const fractions = [.10, .60, .70, .79, .86, .92, .97];
    const forward = [];
    for (const f of fractions) forward.push(await atProgress(page, f));
    assert.deepEqual(forward.map(s => s.state), ["emerging", "arriving", "igniting", "lit", "lit", "settled", "settled"]);
    assert.ok(forward[0].approach === 0 && forward[0].rim === 0, "nothing is lit before the signal arrives");
    assert.ok(forward[1].approach > 0 && forward[1].approach < 1 && forward[1].rim === 0 && forward[1].glow === 0, "the ring waits for the signal");
    assert.ok(forward[2].approach === 1 && forward[2].rim > 0 && forward[2].rim < 1, "light runs round the rim once the signal lands");
    assert.ok(forward[3].rim === 1 && forward[3].glow > 0 && forward[4].reflection > forward[3].reflection, "the ring and the ground warm after the rim is lit");
    assert.ok(forward[5].rim === 1 && forward[5].glow === 1);
    assert.equal(forward[5].plate, forward[6].plate, "the camera is still once settled");
    assert.ok(forward[5].pinned, "still pinned when settled");
    const reverse = [];
    for (const f of [...fractions].reverse()) reverse.push(await atProgress(page, f));
    reverse.reverse();
    const signature = s => [s.state, s.approach, s.rim, s.glow, s.reflection, s.plate];
    assert.deepEqual(reverse.map(signature), forward.map(signature), "reverse scrolling replays the same physical ignition states");
    report.choreography = forward;
    console.log(`Closing: approach → landing → rim → warmth, settled at p=${forward[5].p} while pinned, identical in reverse`);
    await page.close();
  }

  // 3. System Core: rail and progress line are gone from view; chapter navigation remains for keyboard use.
  {
    const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
    await page.goto(origin + "/", { waitUntil: "networkidle" });
    const rail = page.getByRole("navigation", { name: "System walkthrough chapters" });
    assert.equal(await rail.getByRole("link").count(), 6);
    const hidden = await rail.evaluate(el => { const r = el.getBoundingClientRect(); return { w: r.width, h: r.height, meter: document.querySelectorAll("#system [data-core-meter]").length }; });
    assert.ok(hidden.w <= 1 && hidden.h <= 1 && hidden.meter === 0, "no visible rail or progress line");
    await rail.getByRole("link", { name: "Scope" }).focus();
    const shown = await rail.evaluate(el => el.getBoundingClientRect().width);
    assert.ok(shown > 200, "chapter navigation appears when focused");
    await page.keyboard.press("Enter");
    await page.waitForFunction(() => document.querySelector("#system").dataset.chapter === "scope");
    assert.equal(await page.evaluate(() => document.querySelector("#system").dataset.chapter), "scope");
    const caption = await page.locator("#system").getByText(/This walkthrough follows a sample system/).count();
    assert.equal(caption, 1, "the walkthrough still discloses its synthetic example in the chapter copy");
    assert.equal(await page.locator("#system").getByText("Illustrative model · not a client system").count(), 0);
    report.systemCore = { hidden, focusedWidth: shown, caption };
    console.log("System Core: no visible rail or progress line; keyboard chapter navigation appears on focus and jumps; disclosure visible");
    await page.close();
  }
} finally {
  await browser.close();
}

// 4. Crossing into the footer on a weak-device profile.
{
  const weak = await chromium.launch({ executablePath, args: ["--disable-gpu"] });
  const page = await weak.newPage({ viewport: { width: 1440, height: 900 } });
  await page.goto(origin + "/", { waitUntil: "networkidle" });
  await page.waitForFunction(() => document.documentElement.dataset.smoothScroll === "on");
  const cdp = await page.context().newCDPSession(page);
  await cdp.send("Emulation.setCPUThrottlingRate", { rate: 4 });
  await page.evaluate(sel => { const s = document.querySelector(sel); scrollTo(0, s.getBoundingClientRect().top + scrollY - innerHeight * 1.2); }, closingSelector);
  await page.waitForTimeout(2500);
  await page.mouse.move(700, 450);
  await page.evaluate(() => {
    window.__f = []; window.__loaf = [];
    new PerformanceObserver(list => { for (const e of list.getEntries()) window.__loaf.push(Math.round(e.duration)); }).observe({ type: "long-animation-frame" });
    let last = performance.now();
    const loop = now => { window.__f.push(now - last); last = now; if (!window.__stop) requestAnimationFrame(loop); };
    requestAnimationFrame(loop);
  });
  for (let i = 0; i < 14; i++) { await page.mouse.wheel(0, 260); await page.waitForTimeout(110); }
  await page.waitForTimeout(2500);
  const boundary = await page.evaluate(() => {
    window.__stop = true;
    const f = [...window.__f].sort((a, b) => a - b);
    const pick = q => Math.round(f[Math.floor((f.length - 1) * q)]);
    return {
      frames: f.length, p50: pick(.5), p95: pick(.95), p99: pick(.99), over33: f.filter(d => d > 33).length,
      longAnimationFrames: window.__loaf,
      atFooter: Math.round(scrollY + innerHeight) >= document.documentElement.scrollHeight - 2,
      running: document.getAnimations().filter(a => a.playState === "running").map(a => a.animationName || "transition"),
    };
  });
  assert.ok(boundary.atFooter, "reached the footer");
  assert.deepEqual(boundary.running, [], "nothing keeps animating once the footer is reached");
  report.footerBoundary = boundary;
  console.log(`Footer boundary (no GPU, 4x CPU): p50 ${boundary.p50}ms, p95 ${boundary.p95}ms, p99 ${boundary.p99}ms, ${boundary.over33} frames over 33ms, long animation frames [${boundary.longAnimationFrames.join(", ")}], nothing running at the footer`);
  await weak.close();
}

mkdirSync("docs/design/e7", { recursive: true });
writeFileSync("docs/design/e7/motion-e71.json", JSON.stringify(report, null, 2) + "\n");
