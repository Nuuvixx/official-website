// Mission E7: structured checks for the continuous homepage experience. No screenshots or video.
// Covers the shared motion clock (Lenis), the signal, the closing scene's states in both directions,
// frame timing, anchors, back navigation, reduced motion, touch and no-JavaScript rendering.
// Writes docs/design/e7/experience.json.
import assert from "node:assert/strict";
import { mkdirSync, writeFileSync } from "node:fs";
import { chromium } from "playwright";

const origin = process.env.NUUVIXX_TEST_ORIGIN || "http://127.0.0.1:3002";
const executablePath = process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE;
const gpu = process.platform === "linux" ? ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"] : ["--enable-gpu", "--ignore-gpu-blocklist"];
const browser = await chromium.launch({ executablePath, args: gpu });
const report = {};
const settle = page => page.evaluate(() => new Promise(resolve => {
  // Wait until the conductor has gone quiet (no scroll change for 6 frames).
  let last = -1, still = 0;
  const step = () => { if (scrollY === last && !document.documentElement.hasAttribute("data-scrolling")) still++; else { still = 0; last = scrollY; } if (still > 6) resolve(); else requestAnimationFrame(step); };
  requestAnimationFrame(step);
}));
const closingAt = async (page, fraction) => {
  await page.evaluate(progress => {
    const section = document.querySelector("section[aria-labelledby='closing-heading']");
    const top = section.getBoundingClientRect().top + scrollY;
    // p = (scrollY + innerHeight - top) / height
    window.scrollTo(0, top - innerHeight + section.offsetHeight * progress);
  }, fraction);
  await page.waitForFunction(progress => {
    const section = document.querySelector("[aria-labelledby=closing-heading]");
    return Math.abs(Number(getComputedStyle(section).getPropertyValue("--p")) - progress) < .003;
  }, fraction);
  return page.evaluate(() => {
    const section = document.querySelector("[aria-labelledby=closing-heading]");
    const plate = section.querySelector("[data-closing-scene] > div");
    const drawn = name => { const g = section.querySelector(`[data-piece='${name}']`); return g.hasAttribute("data-drawn") ? 1 - parseFloat(getComputedStyle(g.children[1]).strokeDashoffset) : 0; };
    const inquiry = section.querySelector('a[href="/studio/contact"]').getBoundingClientRect();
    return {
      p: Number(getComputedStyle(section).getPropertyValue("--p")),
      state: section.dataset.state,
      plate: getComputedStyle(plate).transform,
      approach: drawn("sky"),
      ring: drawn("rim-left"),
      inquiryInView: inquiry.top >= 0 && inquiry.bottom <= innerHeight,
    };
  });
};

try {
  // 1. Desktop, motion allowed.
  {
    const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
    const errors = [];
    page.on("pageerror", error => errors.push(error.message));
    page.on("console", message => { if (message.type() === "error") errors.push(message.text()); });
    await page.goto(origin + "/", { waitUntil: "networkidle" });
    await page.waitForFunction(() => document.documentElement.dataset.smoothScroll === "on" && document.querySelector("[data-signal][data-ready]"));
    const thread = page.locator("[data-signal]");
    const strands = await page.locator("[data-signal] [data-piece]").count();
    assert.equal(strands, 5, "Studio, Labs and the workbench carry the signal on registered page pieces");
    const progress = async () => Number(await thread.getAttribute("data-progress"));
    const lit = () => page.locator("[data-thread-node][data-lit]").count();

    // Wheel input goes through Lenis; sample thread progress and lit nodes on the way down and up.
    await page.mouse.move(700, 450);
    const down = [];
    const timing = await page.evaluate(() => {
      window.__frames = [];
      window.__long = 0;
      new PerformanceObserver(list => { window.__long += list.getEntries().length; }).observe({ type: "longtask", buffered: false });
      let last = performance.now();
      const loop = now => { window.__frames.push(now - last); last = now; if (window.__frames.length < 100000) requestAnimationFrame(loop); };
      requestAnimationFrame(loop);
      return true;
    });
    assert.ok(timing);
    for (let i = 0; i < 9; i++) {
      await page.mouse.wheel(0, 900);
      await settle(page);
      down.push({ y: await page.evaluate(() => scrollY), progress: await progress(), lit: await lit() });
    }
    const frames = await page.evaluate(() => {
      const sorted = [...window.__frames].sort((a, b) => a - b);
      const pick = q => sorted[Math.min(sorted.length - 1, Math.floor(sorted.length * q))];
      return { count: sorted.length, p50: +pick(.5).toFixed(1), p95: +pick(.95).toFixed(1), p99: +pick(.99).toFixed(1), longTasks: window.__long };
    });
    for (let i = 1; i < down.length; i++) {
      assert.ok(down[i].y > down[i - 1].y, "wheel scrolling moved the page");
      assert.ok(down[i].progress >= down[i - 1].progress, "thread progress never goes backwards while scrolling down");
      assert.ok(down[i].lit >= down[i - 1].lit, "nodes stay lit while scrolling down");
    }
    assert.ok(down.at(-1).progress > down[0].progress && down.at(-1).lit >= 6, "the thread reaches Studio services");
    const up = [];
    for (let i = 0; i < 4; i++) {
      await page.mouse.wheel(0, -900);
      await settle(page);
      up.push({ progress: await progress(), lit: await lit() });
    }
    for (let i = 1; i < up.length; i++) assert.ok(up[i].progress <= up[i - 1].progress, "thread retracts when scrolling up");

    // Closing scene: distinct states forward, the same states in reverse, inquiry always readable.
    const forward = [];
    for (const fraction of [.12, .60, .70, .95]) forward.push(await closingAt(page, fraction));
    assert.deepEqual(forward.map(s => s.state), ["emerging", "arriving", "igniting", "settled"]);
    assert.ok(forward[0].approach < forward[1].approach && forward[1].approach < 1 && forward[1].ring === 0 && forward[2].approach === 1 && forward[2].ring > 0, "the signal reaches the ring before the rim illuminates");
    assert.equal(new Set(forward.map(s => s.plate)).size, 4, "the camera position differs in every state");
    const reverse = [];
    for (const fraction of [.70, .60, .12]) reverse.push(await closingAt(page, fraction));
    assert.deepEqual(reverse.map(s => s.state), ["igniting", "arriving", "emerging"]);
    assert.deepEqual(reverse.map(s => s.plate), [forward[2].plate, forward[1].plate, forward[0].plate], "reverse scrolling replays the same camera");
    assert.ok([...forward, ...reverse].filter(s => s.p > .5).every(s => s.inquiryInView), "the project inquiry stays on screen once the scene is pinned");

    // Anchor and back navigation stay native.
    await page.evaluate(() => scrollTo(0, 0));
    await settle(page);
    await page.getByRole("link", { name: /From prototype to production/ }).click();
    await settle(page);
    const anchorTop = await page.evaluate(() => Math.round(document.querySelector("#system").getBoundingClientRect().top));
    assert.ok(Math.abs(anchorTop - 64) < 40 || Math.abs(anchorTop) < 80, `anchor landed ${anchorTop}px from the top`);
    // After an in-page anchor, Back from another page must show this page again (Next ignores
    // popstate for native hash entries unless they carry router state; HashHistory adds it).
    await page.getByRole("link", { name: /Nuuvixx Secure/ }).first().click();
    await page.waitForURL("**/studio/secure", { waitUntil: "commit" });
    await page.getByRole("heading", { level: 1, name: /Know who can access/ }).waitFor();
    await page.goBack();
    await page.waitForURL(url => url.pathname === "/" && url.hash === "#system", { waitUntil: "commit" });
    await page.getByRole("heading", { level: 1, name: /Intelligent software/ }).waitFor();
    const hashBack = await page.evaluate(() => location.pathname + location.hash);

    // Plain Back restores the exact scroll position.
    await page.goto(origin + "/", { waitUntil: "networkidle" });
    await page.evaluate(() => document.querySelector("#studio-labs").scrollIntoView());
    await settle(page);
    const before = await page.evaluate(() => scrollY);
    await page.getByRole("link", { name: /Nuuvixx Secure/ }).first().click();
    await page.waitForURL("**/studio/secure", { waitUntil: "commit" });
    await page.getByRole("heading", { level: 1, name: /Know who can access/ }).waitFor();
    await page.goBack();
    await page.waitForURL(url => url.pathname === "/", { waitUntil: "commit" });
    await page.getByRole("heading", { level: 1, name: /Intelligent software/ }).waitFor();
    await settle(page);
    const after = await page.evaluate(() => scrollY);
    assert.ok(Math.abs(after - before) < 120, `back navigation restored ${after} (was ${before})`);
    assert.deepEqual(errors, []);
    report.desktop = { strands, down, up, frames, forward, reverse, anchorTop, hashBack, restored: { before, after } };
    console.log(`Desktop: Lenis on, thread ${down[0].progress}→${down.at(-1).progress}, ${down.at(-1).lit} nodes lit, closing ${forward.map(s => s.state).join("→")} and back; frames p95 ${frames.p95}ms, ${frames.longTasks} long tasks`);
    await page.close();
  }

  // 2. Reduced motion: native scrolling, complete static thread, composed closing scene.
  {
    const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, reducedMotion: "reduce" });
    await page.goto(origin + "/", { waitUntil: "networkidle" });
    await page.waitForSelector("[data-signal][data-ready]", { state: "attached" });
    const state = await page.evaluate(() => {
      const section = document.querySelector("section[aria-labelledby='closing-heading']");
      return {
        smooth: document.documentElement.dataset.smoothScroll,
        progress: Number(document.querySelector("[data-signal]").dataset.progress),
        lit: document.querySelectorAll("[data-thread-node][data-lit]").length,
        nodes: document.querySelectorAll("[data-thread-node]").length,
        stage: getComputedStyle(section.firstElementChild).position,
        rim: 1 - parseFloat(getComputedStyle(section.querySelector("[data-piece='rim-left'] path:last-child")).strokeDashoffset),
        plate: getComputedStyle(section.querySelector("[data-closing-scene] > div")).transform,
        animations: document.getAnimations().filter(a => a.playState === "running").length,
      };
    });
    assert.equal(state.smooth, "off");
    assert.equal(state.progress, 1);
    assert.equal(state.lit, state.nodes);
    assert.equal(state.stage, "relative");
    assert.equal(state.rim, 1);
    assert.equal(state.plate, "none");
    assert.equal(state.animations, 0);
    report.reducedMotion = state;
    console.log("Reduced motion: native scrolling, full static thread, unpinned composed closing scene, no running animations");
    await page.close();
  }

  // 3. Touch phone: no Lenis, narrow thread route, no horizontal overflow.
  {
    const context = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 });
    const page = await context.newPage();
    await page.goto(origin + "/", { waitUntil: "networkidle" });
    await page.waitForSelector("[data-signal][data-ready]", { state: "attached" });
    const state = await page.evaluate(() => ({
      smooth: document.documentElement.dataset.smoothScroll,
      overflow: document.documentElement.scrollWidth > innerWidth,
      strands: document.querySelectorAll("[data-signal] [data-piece]").length,
    }));
    assert.equal(state.smooth, "off");
    assert.equal(state.overflow, false);
    assert.equal(state.strands, 5);
    const closing = await closingAt(page, .95);
    assert.equal(closing.state, "settled");
    assert.ok(closing.inquiryInView);
    report.touch = { ...state, closing };
    console.log("Touch 390px: native scrolling, narrow thread route, closing scene opens, inquiry readable");
    await context.close();
  }

  // 4. Without JavaScript the content and the composed closing scene are all there.
  {
    const page = await browser.newPage({ javaScriptEnabled: false, viewport: { width: 1440, height: 900 } });
    await page.goto(origin + "/");
    const state = await page.evaluate(() => ({
      closing: document.querySelector("section[aria-labelledby='closing-heading']").dataset.state,
      services: document.querySelectorAll("#studio-labs ol a").length,
      projects: document.querySelectorAll("#studio-labs ul a").length,
      h1: document.querySelector("h1").textContent.replace(/\s+/g, " ").trim(),
    }));
    assert.equal(state.closing, "settled");
    assert.equal(state.services, 6);
    assert.equal(state.projects, 4);
    report.noJavaScript = state;
    console.log(`No JavaScript: "${state.h1}", 6 services, 4 projects, closing scene composed`);
    await page.close();
  }
} finally {
  await browser.close();
  mkdirSync("docs/design/e7", { recursive: true });
  writeFileSync("docs/design/e7/experience.json", JSON.stringify(report, null, 2) + "\n");
}
