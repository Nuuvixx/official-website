// Optionally set NUUVIXX_EXPIRED_ORIGIN to a second server running the same build with an expired clock.
import assert from "node:assert/strict";
import { chromium } from "playwright";
import { BUDGET_OPTIONS, DECEMBER_OFFER, SERVICE_PACKAGES, decemberOfferActive, serviceRate } from "../src/data/commercialPricing.ts";

const origin = process.env.NUUVIXX_TEST_ORIGIN || "http://127.0.0.1:3002";
const futureOrigin = process.env.NUUVIXX_EXPIRED_ORIGIN;
const start = Date.parse(DECEMBER_OFFER.startsAt), end = Date.parse(DECEMBER_OFFER.endsAt);
assert.equal(decemberOfferActive(start - 1), false);
assert.equal(decemberOfferActive(start), true);
assert.equal(decemberOfferActive(end - 1), true);
assert.equal(decemberOfferActive(end), false);
assert.equal(new Date(end).toISOString(), "2026-12-31T18:30:00.000Z");

const rates = {
  "launch-rescue": [79,49], secure: [119,79], commerce: [79,49],
  creative: [119,89], bids: [39,29], trade: [null,49],
};
const browser = await chromium.launch({ executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE });

async function verifyPrices(page, url, active) {
  for (const route of ["/", "/studio", ...Object.keys(rates).map(slug => `/studio/${slug}`)]) {
    const response = await page.goto(url + route);
    assert.equal(response.status(), 200, route);
    assert.match(response.headers()["cache-control"], /no-store|no-cache/, route);
    const isIndex = route === "/" || route === "/studio";
    const ids = isIndex ? Object.keys(rates) : [route.split("/").at(-1)];
    for (const id of ids) {
      const expected = rates[id][active ? 1 : 0];
      assert.equal(SERVICE_PACKAGES[id][0][active ? "december" : "standard"], expected);
      const selector = isIndex && id !== "launch-rescue" ? `main a[href="/studio/${id}"]` : "main";
      const matches = page.locator(selector).filter({hasText: serviceRate(id, active)});
      assert.ok(await matches.count(), `visible rate for ${id} on ${route}`);
      if (!isIndex) {
        const offer = await page.locator('script[type="application/ld+json"]').evaluateAll(nodes =>
          nodes.flatMap(node => JSON.parse(node.textContent)).find(node => node["@type"] === "Service")?.offers);
        assert.equal(offer?.priceSpecification.minPrice, expected ?? undefined, route);
      }
    }
    assert.equal(await page.getByText(DECEMBER_OFFER.deadline, { exact:false }).count(), active ? 1 : 0, route);
    if (!active) assert.equal(await page.getByText(/December introductory rate|Planned standard rate/).count(),0);
    if (route === "/studio/launch-rescue") {
      assert.equal(await page.getByText(/credited toward a qualifying/).count(), active ? 1 : 0);
      for (const value of active ? [199,599] : [249,699]) {
        assert.equal(await page.getByText(`From $${value} USD`, {exact:true}).count(), 1);
      }
    }
  }
}

try {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  const errors = [];
  page.on("pageerror", error => errors.push(error.message));
  await verifyPrices(page, origin, decemberOfferActive(Date.now()));
  if (futureOrigin) await verifyPrices(page, futureOrigin, false);

  // Simulate an open Studio tab crossing the deadline, then serve its refresh from the expired build.
  if (futureOrigin && decemberOfferActive(Date.now())) {
    await page.goto(origin + "/studio", { waitUntil: "networkidle" });
    const notice = page.getByText(DECEMBER_OFFER.deadline, { exact:false });
    await notice.waitFor();
    await page.route("**/studio?_rsc=*", async route => {
      const requestUrl = new URL(route.request().url());
      const response = await route.fetch({ url: new URL(requestUrl.pathname + requestUrl.search, futureOrigin).href });
      await route.fulfill({ response });
    });
    await page.clock.setFixedTime(new Date(end));
    await page.evaluate(() => document.dispatchEvent(new Event("visibilitychange")));
    await notice.waitFor({ state: "hidden" });
    assert.ok(await page.getByText("$79 USD", { exact:true }).count());
    await page.unroute("**/studio?_rsc=*");
    await page.clock.setFixedTime(new Date());
  }

  for (const width of [320, 390, 768, 1440]) {
    await page.setViewportSize({ width, height: 844 });
    await page.goto(origin + "/studio/launch-rescue");
    const stage = page.locator("[data-process-stage]");
    const group = page.getByRole("radiogroup", { name: /Engagement steps/ });
    const original = await stage.boundingBox();
    for (const [label, id] of [["Assess","assess"],["Scope","scope"],["Repair","repair"],["Hand over","release"]]) {
      const step = group.getByRole("radio", { name: label });
      await step.click();
      assert.equal(await step.getAttribute("aria-checked"), "true");
      assert.equal(await stage.getAttribute("data-process-chapter"), id);
      const picture = stage.locator("img[data-active]");
      assert.equal(await picture.count(), 1);
      await picture.evaluate(img => img.decode());
      assert.ok(await picture.evaluate(img => img.naturalWidth > 0));
      assert.equal((await stage.boundingBox()).height, original.height);
      await page.waitForFunction(() => Number(getComputedStyle(document.querySelector("[data-process-stage] img[data-active]")).opacity) > .99);
    }
    await group.getByRole("radio", {name:"Hand over"}).press("Home");
    assert.equal(await stage.getAttribute("data-process-chapter"), "assess");
    assert.equal(await stage.locator("canvas").count(), 0);
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), width);
  }

  // The last chapter's two actions fit even in the shortest pinned phone layout.
  await page.setViewportSize({ width: 320, height: 500 });
  await page.goto(origin + "/#core-release");
  await page.waitForFunction(() => document.querySelector("#system").dataset.chapter === "release");
  const compact = await page.locator("[data-arc-actions]").evaluate(group => {
    const art = group.parentElement.querySelector("img").getBoundingClientRect();
    const stage = group.closest("[data-core-stage]").getBoundingClientRect();
    return [...group.querySelectorAll("a")].every(link => {
      const box = link.getBoundingClientRect();
      return box.left >= stage.left && box.right <= stage.right && box.top >= art.bottom && box.bottom <= stage.bottom;
    });
  });
  assert.ok(compact, "the final actions fit beneath the artwork on a short phone");

  await page.setViewportSize({ width: 1440, height: 844 });
  await page.goto(origin + "/");
  await page.waitForSelector("#system[data-arc-mode='motion']", {state:"attached"});
  const actions = page.locator("[data-arc-actions]");
  assert.equal(await actions.evaluate(el => el.inert), true);
  await page.evaluate(() => { location.hash = "core-release"; });
  await page.waitForFunction(() => !document.querySelector("[data-arc-actions]").inert);
  assert.equal(await actions.getByRole("link", {name:"Launch & Rescue"}).getAttribute("href"), "/studio/launch-rescue");
  await actions.getByRole("link", {name:"Project inquiry"}).click();
  await page.waitForURL("**/studio/contact?service=launch-rescue");
  assert.equal(await page.locator("select#service").inputValue(), "launch-rescue");
  assert.equal(await page.locator("select#budget option").count(), BUDGET_OPTIONS.length + 1);
  assert.deepEqual(errors, []);
  console.log("Rates and structured data, IST boundary, four stable process illustrations, final Arc actions and service preselection verified.");
} finally {
  await browser.close();
}
