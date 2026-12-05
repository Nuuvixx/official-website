// Production-build checks. All geometry is read from browser DOM or the real scene camera.
import assert from "node:assert/strict";
import { chromium } from "playwright";
import { PerspectiveCamera, Vector3 } from "three";
import { CORE_FOV, FLOOR_Y, RELEASE_RING_RADIUS, frameCoreCamera, setCoreViewport } from "../src/components/core/core-camera.ts";
import { coreState } from "../src/components/core/core-timeline.ts";

const url = process.env.NUUVIXX_TEST_ORIGIN || "http://127.0.0.1:3002";
const executablePath = process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE;
const args = process.platform === "linux" ? ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"] : [];
const browser = await chromium.launch({ executablePath, args });

const readOriginAlignment = () => {
  const image = document.querySelector("[data-hero-scene] img");
  const mark = [...document.querySelectorAll("[data-signal-origin]")].find(node => node.getScreenCTM() && node.getBoundingClientRect().width);
  const mobile = image.currentSrc.includes("mobile");
  const point = mobile ? [133, 374] : [874, 489];
  const center = new DOMPoint(+mark.getAttribute("cx"), +mark.getAttribute("cy")).matrixTransform(mark.getScreenCTM());
  const rect = image.getBoundingClientRect();
  const [x, y] = getComputedStyle(image).objectPosition.split(" ").map(value => parseFloat(value) / 100);
  const scale = Math.max(rect.width / image.naturalWidth, rect.height / image.naturalHeight);
  const expected = {
    x: rect.left + (rect.width - image.naturalWidth * scale) * x + point[0] * scale,
    y: rect.top + (rect.height - image.naturalHeight * scale) * y + point[1] * scale,
  };
  return { error: Math.hypot(center.x - expected.x, center.y - expected.y), x: center.x, y: center.y };
};
const originAlignment = page => page.evaluate(readOriginAlignment);

const sceneAt = async (page, chapter) => {
  await page.evaluate(id => {
    const box = document.getElementById(`core-${id}`).getBoundingClientRect();
    const nav = parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--navigation-height"));
    scrollTo(0, scrollY + box.top + box.height / 2 - (innerHeight + nav) / 2);
  }, chapter);
  await page.waitForFunction(id => document.querySelector("#system").dataset.chapter === id, chapter);
};

try {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  const errors = [];
  page.on("pageerror", error => errors.push(error.message));
  page.on("console", message => { if (message.type() === "error" && /content.security.policy/i.test(message.text())) errors.push(message.text()); });
  await page.goto(url);
  await page.locator("[data-hero-scene] img").evaluate(img => img.decode());
  await page.waitForSelector("[data-signal][data-ready]", { state: "attached" });
  const before = await originAlignment(page);
  assert.ok(before.error < 1.5 && before.x > 0 && before.x < 1440);
  await page.mouse.move(1380, 660);
  await page.evaluate(() => scrollTo(0, 220));
  await page.waitForFunction(() => Number(getComputedStyle(document.querySelector("main header")).getPropertyValue("--p")) > .15);
  const after = await originAlignment(page);
  assert.ok(after.error < 1.5 && Math.abs(after.y - before.y) > 30);
  console.log("Tower origin stays registered during pointer movement and hero scroll");

  await sceneAt(page, "integrations");
  await page.waitForFunction(() => {
    const data = document.querySelector("#system").dataset;
    return data.engine === "ready" && Number(data.coreSignal) > 0;
  });
  const assess = await page.locator("#system").evaluate(core => ({ ...core.dataset }));
  await sceneAt(page, "release");
  await page.waitForFunction(() => Number(document.querySelector("#system").dataset.coreSignal) > .995);
  const exit = await page.locator("#system").evaluate(el => Number(el.dataset.signalOut));
  const routes = await page.locator("[data-signal] [data-piece]").evaluateAll(pieces => pieces.map(piece => {
    const path = piece.children[1];
    const start = path.getPointAtLength(0).matrixTransform(path.getScreenCTM());
    const end = path.getPointAtLength(path.getTotalLength()).matrixTransform(path.getScreenCTM());
    return { name: piece.dataset.piece, start: [start.x, start.y + scrollY], end: [end.x, end.y + scrollY] };
  }));
  assert.equal(routes[0].name, "drop");
  assert.ok(Math.abs(routes[0].start[0] - exit * 1440) < 2, "Studio begins below the Core's release-ring exit");
  for (let i = 1; i < routes.length; i++) {
    assert.ok(Math.hypot(routes[i].start[0] - routes[i - 1].end[0], routes[i].start[1] - routes[i - 1].end[1]) < 2, "page pieces meet without a jump");
  }
  await sceneAt(page, "integrations");
  await page.waitForFunction(() => Number(document.querySelector("#system").dataset.coreSignal) < .45);
  assert.ok(Number(assess.coreSignal) < .5);
  console.log("Signal enters the actual Core, travels through it, exits into Studio, and reverses");

  await page.locator("[aria-labelledby=closing-heading]").evaluate(section => {
    const rect = section.getBoundingClientRect();
    scrollTo(0, rect.top + scrollY - innerHeight + section.offsetHeight * .5);
  });
  await page.waitForFunction(() => Number(getComputedStyle(document.querySelector("[aria-labelledby=closing-heading]")).getPropertyValue("--p")) > .495);
  await page.waitForTimeout(150);
  const arrival = await page.evaluate(() => {
    const drawn = name => 1 - parseFloat(getComputedStyle(document.querySelector(`[data-piece='${name}'] path:last-child`)).strokeDashoffset);
    const head = document.querySelector("[data-signal-sky] [data-signal-head]");
    const box = head.getBoundingClientRect();
    return { gutter: drawn("gutter"), sky: drawn("sky"), rim: drawn("rim-left"), headOn: head.hasAttribute("data-on"), headY: box.top + box.height / 2, viewport: innerHeight };
  });
  assert.ok(arrival.headOn && arrival.headY > 0 && arrival.headY < arrival.viewport, "the travelling light is in view over the landscape");
  assert.ok(arrival.gutter === 1 && arrival.sky > 0 && arrival.sky < 1 && arrival.rim === 0, "the workbench hands off before the light reaches the ring");  await page.evaluate(() => document.querySelector("footer").scrollIntoView());
  await page.waitForFunction(() => document.querySelector("[aria-labelledby=closing-heading]").dataset.state === "settled");
  const paused = await page.locator("#system").getAttribute("data-core-signal");
  await page.waitForTimeout(220);
  assert.equal(await page.locator("#system").getAttribute("data-core-signal"), paused, "the offscreen Core stops rendering state");
  assert.deepEqual(errors, []);
  for (const width of [768, 430, 390, 320, 1920]) {
    await page.setViewportSize({ width, height: width <= 730 ? 844 : 900 });
    await page.evaluate(() => scrollTo(0, 0));
    await page.waitForFunction(narrow => document.querySelector("[data-hero-scene] img").currentSrc.includes(narrow ? "robot-mobile" : "robot-wide"), width <= 730);
    await page.locator("[data-hero-scene] img").evaluate(img => img.decode());
    // The image can decode before the ResizeObserver has repainted the line for the new crop.
    let tower = await originAlignment(page);
    for (const deadline = Date.now() + 3000; tower.error >= 1.5 && Date.now() < deadline;) {
      await page.waitForTimeout(30);
      tower = await originAlignment(page);
    }
    assert.ok(tower.error < 1.5 && tower.x >= 0 && tower.x <= width, `tower registration at ${width}: ${JSON.stringify(tower)}`);
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), width);
  }
  for (const viewport of [{ width: 390, height: 844 }, { width: 1920, height: 600 }]) {
    await page.setViewportSize(viewport);
    await page.locator("[aria-labelledby=closing-heading]").evaluate(section => {
      const rect = section.getBoundingClientRect();
      scrollTo(0, rect.top + scrollY - innerHeight + section.offsetHeight * .63);
    });
    await page.waitForFunction(() => Math.abs(Number(getComputedStyle(document.querySelector("[aria-labelledby=closing-heading]")).getPropertyValue("--p")) - .63) < .003);
    const position = await page.locator("[data-piece='rim-left'] path:last-child").evaluate(rim => {
      const apex = rim.getPointAtLength(0).matrixTransform(rim.getScreenCTM());
      return [apex.x, apex.y];
    });
    assert.ok(position[0] > 0 && position[0] < viewport.width && position[1] > 0 && position[1] < viewport.height, "the ring's landing point is in view");
  }
  await page.goto(url + "/studio/launch-rescue");
  const handover = page.getByRole("radio", { name: /handover|hand over/i });
  await handover.focus();
  await page.keyboard.press("End");
  await page.waitForFunction(() => document.querySelector("[data-process-stage]").dataset.processChapter === "release");
  const model = page.locator("[data-process-stage]");
  await model.scrollIntoViewIfNeeded();
  await page.waitForFunction(() => {
    const data = document.querySelector("[data-process-stage]").closest("[data-engine]").dataset;
    return data.engine === "ready" && Number(data.coreSignal) > .995;
  });
  await model.locator("img").evaluate(img => img.decode());
  assert.equal(await model.locator("img").evaluate(img => getComputedStyle(img).objectFit), "contain");
  assert.match(await page.locator("figcaption [aria-live]").textContent(), /Example walkthrough\..*Handed over/);
  for (const width of [1440, 860, 390, 320]) {
    await page.setViewportSize({ width, height: 840 });
    const box = await model.boundingBox();
    const camera = new PerspectiveCamera(CORE_FOV, 1, .1, 120);
    setCoreViewport(camera, box.width, box.height, "centered");
    frameCoreCamera(camera, coreState(5), "centered", 0);
    camera.updateMatrixWorld();
    for (let step = 0; step < 128; step++) {
      const angle = step * Math.PI / 64;
      const point = new Vector3(Math.cos(angle) * RELEASE_RING_RADIUS, FLOOR_Y + .02, Math.sin(angle) * RELEASE_RING_RADIUS).project(camera);
      assert.ok(Math.abs(point.x) < .95 && Math.abs(point.y) < .90, `Launch & Rescue release circle at ${width}px`);
    }
  }
  console.log("Responsive tower alignment, offscreen suspension, and the Launch & Rescue ring passed");
} finally {
  await browser.close();
}
