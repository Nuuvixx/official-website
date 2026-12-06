// WCAG 2.1 A/AA automated checks (axe-core) across public routes, plus keyboard checks for the walkthrough.
import assert from "node:assert/strict";
import path from "node:path";
import { writeFileSync } from "node:fs";
import { chromium } from "playwright";

const origin = process.env.NUUVIXX_TEST_ORIGIN || "http://127.0.0.1:3002";
const routes = ["/", "/studio", "/studio/launch-rescue", "/studio/work", "/studio/commerce", "/studio/secure", "/studio/creative", "/studio/trade", "/studio/bids", "/studio/contact", "/labs", "/about", "/manifesto", "/roadmap", "/contact", "/products", "/open-source", "/research", "/blog", "/careers", "/community", "/contributors", "/projects", "/missing-page-check"];
const browser = await chromium.launch({ executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE, args: ["--use-angle=d3d11", "--enable-gpu", "--ignore-gpu-blocklist"] });
const results = [];
for (const width of [1440, 390]) {
  const page = await browser.newPage({ viewport: { width, height: 900 } });
  for (const route of routes) {
    const response = await page.goto(origin + route, { waitUntil: "load" });
    if (route === "/") {
      await page.locator("#system[data-arc-mode='motion']").waitFor();
      await page.locator("#system").evaluate(section => {
        const stage = section.querySelector("[data-core-stage]");
        const pin = parseFloat(getComputedStyle(stage).top);
        scrollTo(0, scrollY + section.getBoundingClientRect().top - pin + (section.offsetHeight - stage.offsetHeight) * .58);
      });
      await page.waitForFunction(() => document.querySelector("#system").dataset.chapter === "data");
    }
    await page.addScriptTag({ path: path.resolve("node_modules/axe-core/axe.min.js") });
    const violations = await page.evaluate(async () => (await window.axe.run(document, { runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"] } })).violations.map(v => ({ id: v.id, impact: v.impact, count: v.nodes.length, sample: v.nodes.slice(0, 3).map(n => n.target.join(" ")) })));
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth > innerWidth);
    results.push({ width, route, status: response.status(), overflow, violations });
    console.log(JSON.stringify(results.at(-1)));
  }
  await page.close();
}

// Keyboard users can skip the walkthrough or progress through it with native page scrolling.
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
await page.goto(origin + "/", { waitUntil: "load" });
const skip = page.getByRole("link", { name: "Skip the walkthrough" });
await skip.focus();
const skipVisible = await skip.evaluate(el => getComputedStyle(el).opacity === "1");
await page.keyboard.press("Enter");
await page.waitForTimeout(400);
const afterSkip = await page.evaluate(() => location.hash);
await page.goto(origin + "/", { waitUntil: "load" });
await page.locator("#system[data-arc-mode='motion']").waitFor();
await page.locator("#system").evaluate(el => scrollTo({ top: scrollY + el.getBoundingClientRect().top, behavior: "instant" }));
await page.waitForFunction(() => document.querySelector("#system").dataset.chapter === "interface");
await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
// Wait for the browser's native key scroll to settle before applying the reverse input.
await page.evaluate(() => document.addEventListener("scrollend", () => { window.keyScrollSettled = true; }, { once: true }));
await page.keyboard.press("PageDown");
await page.waitForFunction(() => window.keyScrollSettled);
await page.waitForFunction(() => document.querySelector("#system").dataset.chapter !== "interface");
const forwardChapter = await page.locator("#system").getAttribute("data-chapter");
await page.keyboard.press("PageUp");
await page.waitForFunction(() => document.querySelector("#system").dataset.chapter === "interface");
assert.ok(skipVisible);
assert.equal(afterSkip, "#studio-labs");
// Launch & Rescue process model: radio group with arrow keys and a live legend.
await page.goto(origin + "/studio/launch-rescue", { waitUntil: "load" });
const group = page.getByRole("radiogroup", { name: /Engagement steps/ });
await group.getByRole("radio", { name: "Assess" }).focus();
await page.keyboard.press("ArrowDown");
const processScopeChecked = await group.getByRole("radio", { name: "Scope" }).getAttribute("aria-checked");
const processFocus = await page.evaluate(() => document.activeElement?.textContent);
await page.keyboard.press("End");
const processLegend = await page.locator("figcaption [aria-live]").textContent();
const keyboard = { skipVisible, afterSkip, forwardChapter, processScopeChecked, processFocus, processLegend };
console.log(JSON.stringify(keyboard));
writeFileSync("docs/design/e4/axe-keyboard.json", JSON.stringify({ results, keyboard }, null, 2));
await browser.close();
