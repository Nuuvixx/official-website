// Structured production-build checks for the E6 type scale and section handoffs.
import assert from "node:assert/strict";
import { chromium } from "playwright";

const origin = process.env.NUUVIXX_TEST_ORIGIN || "http://127.0.0.1:3002";
const browser = await chromium.launch({ executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE });

try {
  for (const width of [320, 390, 1440, 1920]) {
    const page = await browser.newPage({
      viewport: { width, height: 900 },
      reducedMotion: "reduce",
    });
    const errors = [];
    page.on("pageerror", error => errors.push(error.message));
    await page.goto(origin + "/");
    const hero = page.locator("main header").first();
    const heading = hero.getByRole("heading", { level: 1 });
    const display = await heading.evaluate(element => parseFloat(getComputedStyle(element).fontSize));
    const chapter = page.locator("#system");
    const ecosystem = page.locator("#studio-labs");
    const workbench = page.locator("section[aria-labelledby='evidence-heading']");
    const closing = page.locator("section[aria-labelledby='closing-heading']");
    const footer = page.locator("body > footer");
    const [heroBox, chapterBox, ecosystemBox, workbenchBox, closingBox, footerBox] =
      await Promise.all([hero, chapter, ecosystem, workbench, closing, footer].map(element => element.boundingBox()));

    assert.ok(display >= (width < 600 ? 40 : 72) && display <= (width < 600 ? 52 : 96), `Homepage at ${width}px uses a ${display}px title`);
    for (const [before, after] of [[heroBox, chapterBox], [chapterBox, ecosystemBox], [ecosystemBox, workbenchBox], [workbenchBox, closingBox], [closingBox, footerBox]]) {
      assert.ok(Math.abs(before.y + before.height - after.y) <= 1, `Unexpected section gap or overlap at ${width}px`);
    }
    assert.match(await ecosystem.evaluate(element => getComputedStyle(element, "::before").maskImage), /^linear-gradient/);
    const scene = closing.locator("[data-closing-scene]");
    assert.match(await scene.evaluate(element => getComputedStyle(element).maskImage), /^linear-gradient/);
    assert.equal(await scene.evaluate(element => element.firstElementChild.getAnimations().length), 0);
    assert.equal(await hero.locator("picture").evaluate(element => getComputedStyle(element).transform), "none");

    const navigationOrigin = await page.locator("body > header a[href='/']").first().boundingBox();
    assert.ok(Math.abs((await heading.boundingBox()).x - navigationOrigin.x) <= 1, `Homepage and navigation gutters differ at ${width}px`);

    for (const route of ["/studio", "/studio/launch-rescue", "/studio/commerce", "/studio/trade", "/studio/bids", "/studio/work", "/studio/contact", "/labs", "/products", "/about", "/contact"]) {
      await page.goto(origin + route);
      const title = await page.getByRole("heading", { level: 1 }).evaluate(element => ({
        size: parseFloat(getComputedStyle(element).fontSize),
        width: element.clientWidth,
        scrollWidth: element.scrollWidth,
      }));
      assert.ok(title.size >= (width < 600 ? 32 : 48) && title.size <= (width < 600 ? 42 : 68), `${route} at ${width}px uses a ${title.size}px title`);
      assert.ok(title.size < display, `${route} at ${width}px visually competes with the homepage display title`);
      assert.ok(title.scrollWidth <= title.width + 2, `${route} title overflows at ${width}px`);
    }

    assert.deepEqual(errors, []);
    await page.close();
    console.log(`E6 title scale, layout handoffs, shared gutters, and reduced motion verified at ${width}px`);
  }

  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  await page.goto(origin + "/");
  await page.evaluate(() => document.fonts.ready);
  const scene = page.locator("[data-closing-scene]");
  const measureApproach = fraction => scene.evaluate(async (element, progress) => {
    const section = element.parentElement;
    const camera = element.firstElementChild;
    const sceneTop = section.getBoundingClientRect().top + scrollY;
    window.scrollTo(0, sceneTop - innerHeight + section.offsetHeight * progress);
    await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));

    const matrix = new DOMMatrix(getComputedStyle(camera).transform);
    const opacity = Number(getComputedStyle(camera.lastElementChild, "::before").opacity);
    const inquiry = section.querySelector('a[href="/studio/contact"]').getBoundingClientRect();
    return { scale: matrix.a, opacity, inquiryTop: Math.round(inquiry.top + scrollY) };
  }, fraction);

  const start = await measureApproach(-.1);
  const approach = await measureApproach(.66);
  const settled = await measureApproach(1);
  const reverse = await measureApproach(.66);
  assert.equal(start.scale, 1);
  assert.ok(start.scale < approach.scale && approach.scale < settled.scale && settled.scale < 1.08);
  assert.ok(approach.opacity > start.opacity && approach.opacity > settled.opacity);
  assert.equal(approach.inquiryTop, start.inquiryTop);
  assert.equal(settled.inquiryTop, start.inquiryTop);
  assert.deepEqual(reverse, approach);
  await page.close();
  console.log("The closing approach and illumination reverse without moving the project inquiry");
} finally {
  await browser.close();
}
