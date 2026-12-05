// WCAG 2.1 A/AA automated checks (axe-core) across public routes, plus keyboard checks for the walkthrough.
import path from "node:path";
import { writeFileSync } from "node:fs";
import { chromium } from "playwright";

const origin = process.env.NUUVIXX_TEST_ORIGIN || "http://127.0.0.1:3002";
const routes = ["/", "/studio", "/studio/launch-rescue", "/studio/work", "/studio/commerce", "/studio/secure", "/studio/creative", "/studio/trade", "/studio/bids", "/studio/contact", "/labs", "/about", "/manifesto", "/roadmap", "/contact", "/products", "/open-source", "/research", "/blog", "/careers", "/community", "/contributors", "/projects", "/missing-page-check"];
const browser = await chromium.launch({ args: ["--use-angle=d3d11", "--enable-gpu", "--ignore-gpu-blocklist"] });
const results = [];
for (const width of [1440, 390]) {
  const page = await browser.newPage({ viewport: { width, height: 900 } });
  for (const route of routes) {
    const response = await page.goto(origin + route, { waitUntil: "load" });
    if (route === "/") {
      // Load the scene and park mid-sequence so labels, rail state and canvas are all present.
      await page.mouse.wheel(0, 1500);
      await page.waitForFunction(() => ["ready", "poster"].includes(document.querySelector("#system").dataset.engine), null, { timeout: 20000 });
      await page.waitForTimeout(800);
    }
    await page.addScriptTag({ path: path.resolve("node_modules/axe-core/axe.min.js") });
    const violations = await page.evaluate(async () => (await window.axe.run(document, { runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"] } })).violations.map(v => ({ id: v.id, impact: v.impact, count: v.nodes.length, sample: v.nodes.slice(0, 3).map(n => n.target.join(" ")) })));
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth > innerWidth);
    results.push({ width, route, status: response.status(), overflow, violations });
    console.log(JSON.stringify(results.at(-1)));
  }
  await page.close();
}

// Keyboard: skip link reaches the next section; rail links move focus/scroll to chapters; release CTAs focusable.
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
await page.goto(origin + "/", { waitUntil: "load" });
const skip = page.getByRole("link", { name: "Skip the walkthrough" });
await skip.focus();
const skipVisible = await skip.evaluate(el => getComputedStyle(el).opacity === "1");
await page.keyboard.press("Enter");
await page.waitForTimeout(400);
const afterSkip = await page.evaluate(() => location.hash);
await page.goto(origin + "/", { waitUntil: "load" });
// E7.1: the chapter list appears only while focused, so operate it the way a keyboard user does.
const verifyLink = page.getByRole("navigation", { name: "System walkthrough chapters" }).getByRole("link", { name: /Verify/ });
await verifyLink.focus();
await verifyLink.press("Enter");
await page.waitForTimeout(1500);
const railChapter = await page.evaluate(() => document.querySelector("#system").dataset.chapter);
const cta = page.getByRole("link", { name: "See Launch & Rescue" });
await cta.focus();
await page.waitForTimeout(1200);
const ctaVisible = await cta.evaluate(el => +getComputedStyle(el.closest("div")).opacity > .95);
// Launch & Rescue process model: radio group with arrow keys and a live legend.
await page.goto(origin + "/studio/launch-rescue", { waitUntil: "load" });
const group = page.getByRole("radiogroup", { name: /Engagement steps/ });
await group.getByRole("radio", { name: "Assess" }).focus();
await page.keyboard.press("ArrowDown");
const processScopeChecked = await group.getByRole("radio", { name: "Scope" }).getAttribute("aria-checked");
const processFocus = await page.evaluate(() => document.activeElement?.textContent);
await page.keyboard.press("End");
const processLegend = await page.locator("figcaption [aria-live]").textContent();
const keyboard = { skipVisible, afterSkip, railChapter, ctaVisibleWhenFocused: ctaVisible, processScopeChecked, processFocus, processLegend };
console.log(JSON.stringify(keyboard));
writeFileSync("docs/design/e4/axe-keyboard.json", JSON.stringify({ results, keyboard }, null, 2));
await browser.close();
