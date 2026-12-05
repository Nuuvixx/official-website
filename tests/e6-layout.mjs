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
    // E7: one continuous environment. Studio, Labs and evidence sit on the shared homepage field
    // (transparent backgrounds); their light comes from soft gradient pools, not hard section edges.
    for (const section of [ecosystem, workbench]) {
      assert.equal(await section.evaluate(element => getComputedStyle(element).backgroundColor), "rgba(0, 0, 0, 0)");
      assert.match(await section.evaluate(element => getComputedStyle(element, "::before").backgroundImage), /radial-gradient/);
    }
    const scene = closing.locator("[data-closing-scene]");
    // E7.1/E8.2: the scene fades in from the page above with a gradient layer, not a mask (a full-stage mask had
    // to be repainted on every scroll frame). E8.2: that layer sits inside the scene, above the artwork, so it
    // actually covers the image's top edge.
    assert.match(await scene.evaluate(element => getComputedStyle(element.children[2]).backgroundImage), /^linear-gradient/);
    assert.equal(await scene.evaluate(element => getComputedStyle(element).maskImage), "none");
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
  await page.goto(origin + "/", { waitUntil: "networkidle" });
  await page.evaluate(() => document.fonts.ready);
  const scene = page.locator("[data-closing-scene]");
  const measureApproach = fraction => scene.evaluate(async (element, progress) => {
    const section = element.closest("section");
    const sceneTop = section.getBoundingClientRect().top + scrollY;
    window.scrollTo(0, sceneTop - innerHeight + section.offsetHeight * progress);
    await new Promise(resolve => setTimeout(resolve, 400));
    const camera = element.firstElementChild;
    const matrix = new DOMMatrix(getComputedStyle(camera).transform);
    // Illumination: the registered ring light (drawn rim) plus the warmth of the ring band and the ground.
    const rims = [...element.querySelectorAll("[data-piece^='rim']")].reduce((sum, g) => sum + (g.hasAttribute("data-drawn") ? 1 - parseFloat(getComputedStyle(g.children[1]).strokeDashoffset) : 0), 0);
    const dawn = rims + [...element.querySelectorAll("[data-portal-glow], [data-portal-reflection]")].reduce((sum, layer) => sum + Number(getComputedStyle(layer).opacity), 0);
    const inquiry = section.querySelector('a[href="/studio/contact"]').getBoundingClientRect();
    return { scale: +matrix.a.toFixed(4), dawn: +dawn.toFixed(3), inquiryVisible: inquiry.top >= 0 && inquiry.bottom <= innerHeight };
  }, fraction);

  const start = await measureApproach(.05);
  const approach = await measureApproach(.76);
  const settled = await measureApproach(1);
  const reverse = await measureApproach(.76);
  // The camera settles (pulls back toward the gate) while the horizon brightens, and it is reversible.
  assert.ok(start.scale > approach.scale && approach.scale > settled.scale && settled.scale >= 1);
  assert.ok(start.dawn < approach.dawn && approach.dawn < settled.dawn);
  assert.ok(approach.inquiryVisible && settled.inquiryVisible, "the project inquiry stays readable while the scene is pinned");
  assert.deepEqual(reverse, approach);
  await page.close();
  console.log("The closing approach and illumination reverse while the project inquiry stays readable");} finally {
  await browser.close();
}
