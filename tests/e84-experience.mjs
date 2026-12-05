// Structured checks for the software panes and the floating header. Run against a production build.
import assert from "node:assert/strict";
import { chromium } from "playwright";

const origin = process.env.NUUVIXX_TEST_ORIGIN ?? "http://127.0.0.1:3002";
const browser = await chromium.launch({
  executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE,
  args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"],
});

async function chapter(page, stage) {
  await page.evaluate(stage => {
    const chapters = Array.from(document.querySelectorAll("[data-core-chapter]"));
    const centre = node => node.getBoundingClientRect().top + scrollY + node.clientHeight / 2;
    const a = Math.floor(stage);
    const y = a === 5 ? centre(chapters[5]) : centre(chapters[a]) + (centre(chapters[a + 1]) - centre(chapters[a])) * (stage - a);
    const nav = parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--navigation-height"));
    scrollTo(0, y - (innerHeight + nav) / 2);
  }, stage);
  const ready = await page.waitForFunction(stage => {
    const canvas = document.querySelector("#system canvas");
    const stats = canvas.coreStats?.();
    if (!stats?.calls || Math.abs(stats.chapter - stage) >= .016) return false;
    return { ...stats, bounds: canvas.coreBounds(), signal: Number(document.querySelector("#system").dataset.coreSignal) };
  }, stage);
  try {
    return await ready.jsonValue();
  } finally {
    await ready.dispose();
  }
}

function inside(bounds, extent, label) {
  assert.ok(extent.top >= -1 && extent.left >= -1 && extent.right <= bounds.width + 1 && extent.bottom <= bounds.height + 1,
    `${label} at ${bounds.width} × ${bounds.height}: ${JSON.stringify(extent)}`);
}

try {
  for (const [width, height] of [[1440, 900], [390, 844], [320, 740], [1920, 810]]) {
    const page = await browser.newPage({ viewport: { width, height }, hasTouch: width < 500, isMobile: width < 500 });
    const errors = [];
    page.on("pageerror", error => errors.push(error.message));
    await page.goto(origin);
    await page.locator("[data-hero-scene] img").evaluate(img => img.decode());
    await page.waitForSelector("[data-signal][data-ready]", { state: "attached" });
    const artwork = await page.evaluate(() => {
      const img = document.querySelector("[data-hero-scene] img"), box = img.getBoundingClientRect();
      const [alignX, alignY] = getComputedStyle(img).objectPosition.split(" ").map(value => parseFloat(value) / 100);
      const scale = Math.max(box.width / img.naturalWidth, box.height / img.naturalHeight);
      const x = box.left + (box.width - img.naturalWidth * scale) * alignX;
      const y = box.top + (box.height - img.naturalHeight * scale) * alignY;
      const [tx, ty] = img.currentSrc.includes("mobile") ? [133, 374] : [874, 489];
      const beacon = document.querySelector("[data-signal-origin]").getBoundingClientRect();
      return {
        tip: x + tx * scale,
        distance: Math.hypot(beacon.x + beacon.width / 2 - x - tx * scale, beacon.y + beacon.height / 2 - y - ty * scale),
        top: y,
        right: x + img.naturalWidth * scale,
        jaw: y + 595 * scale,
        heroBottom: img.closest("header").getBoundingClientRect().bottom,
      };
    });
    assert.ok(artwork.distance < 1.5 && artwork.tip > 0 && artwork.tip < width, "Beacon remains registered to the tower");
    if (width >= 1280) {
      assert.ok(artwork.top >= -1 && artwork.right <= width + 1 && artwork.jaw <= artwork.heroBottom,
        "The available helmet artwork stays inside the hero");
    }
    const header = page.locator("header:has(a[aria-label='Nuuvixx home'])");
    assert.ok((await header.boundingBox()).y > 3, "Initial header is inset");
    const openingHeight = (await header.boundingBox()).height;
    await page.evaluate(() => scrollTo(0, 100));
    await page.waitForFunction(() => Math.abs(document.querySelector("header:has(a[aria-label='Nuuvixx home'])").getBoundingClientRect().top) < 1);
    assert.ok(Math.abs((await header.boundingBox()).height - openingHeight) < .015, "Settling does not change header height");

    const forward = [];
    for (const i of [0, 1, 2, 3, 4, 5]) {
      const scene = await chapter(page, i);
      assert.equal(scene.panelFocus.filter(weight => weight > .9).length, i < 5 ? 1 : 0);
      if (i < 5) assert.ok(scene.panelFocus[i] > .9, `Chapter ${i} highlights its own panel`);
      assert.equal(scene.application, i === 5, `Application visibility at chapter ${scene.chapter}`);
      if (i === 5) {
        inside(scene.bounds, scene.bounds, "Assembled application fits the canvas");
        inside(scene.bounds, scene.bounds.ring, "Complete release ring fits the canvas");
      }
      assert.ok(scene.calls <= 69 && scene.triangles < 28038, `Rendering budget at ${width}px, chapter ${i}`);
      forward.push(scene);
    }
    assert.ok(forward[1].signal > forward[0].signal);
    assert.equal(forward[1].signal, forward[2].signal, "Signal waits at the assessment finding");
    assert.ok(forward[3].signal > forward[2].signal && forward[4].signal > forward[3].signal);
    assert.equal(forward[5].signal, 1);
    for (const i of [4, 3, 2, 1, 0]) {
      const scene = await chapter(page, i);
      assert.ok(Math.abs(scene.signal - forward[i].signal) < .015, `Reverse signal at chapter ${i}`);
      assert.equal(scene.application, false);
    }
    const model = await page.evaluate(() => document.querySelector("#system canvas").coreModel());
    assert.deepEqual(model.layers.map(layer => layer.findings), [1, 2, 0, 1, 1]);
    assert.ok(model.layers.every(layer => layer.components.length >= 4 && layer.components.every(component => component.inPlate && component.clearOfColumns)));
    assert.deepEqual(errors, []);
    console.log(`${width}px: six chapters, reversal, header, release application and ring passed. Peak ${Math.max(...forward.map(f => f.calls))} calls, ${Math.max(...forward.map(f => f.triangles))} triangles.`);
    await page.close();
  }
} finally {
  await browser.close();
}
