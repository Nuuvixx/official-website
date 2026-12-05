// Mission E5 structured verification. No screenshots, no video: prints failures and aggregate counts.
// Usage: node tests/e5-verify.mjs   (production server at NUUVIXX_TEST_ORIGIN, default http://127.0.0.1:3002)
import assert from "node:assert/strict";
import { writeFileSync, mkdirSync } from "node:fs";
import { chromium } from "playwright";

const origin = process.env.NUUVIXX_TEST_ORIGIN || "http://127.0.0.1:3002";
const ROUTES = ["/", "/studio", "/studio/launch-rescue", "/studio/secure", "/studio/commerce", "/studio/creative", "/studio/trade", "/studio/bids", "/studio/work", "/studio/contact", "/labs", "/projects", "/products", "/open-source", "/research", "/about", "/manifesto", "/roadmap", "/contact", "/blog", "/careers", "/community", "/contributors", "/missing-page-check"];
const WIDTHS = [320, 375, 390, 768, 1024, 1280, 1440, 1920];
const failures = [];
const fail = (area, detail) => { failures.push({ area, ...detail }); };
const executablePath = process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE;
const gpu = process.platform === "linux"
  ? ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"]
  : ["--enable-gpu", "--ignore-gpu-blocklist"];
const browser = await chromium.launch({ executablePath, args: gpu });

// 1. Responsive matrix ---------------------------------------------------------------------------
let pages = 0;
for (const width of WIDTHS) {
  const context = await browser.newContext({ viewport: { width, height: width < 800 ? 844 : 900 }, reducedMotion: "reduce" });
  const page = await context.newPage();
  const errors = [];
  page.on("pageerror", e => errors.push(e.message));
  for (const route of ROUTES) {
    const response = await page.goto(origin + route, { waitUntil: "load" });
    pages++;
    const expected = route === "/missing-page-check" ? 404 : 200;
    if (response.status() !== expected) fail("status", { width, route, status: response.status() });
    const r = await page.evaluate(() => {
      const visible = el => { const s = getComputedStyle(el); const b = el.getBoundingClientRect(); return s.visibility !== "hidden" && s.display !== "none" && b.width > 0 && b.height > 0 && !el.closest("[aria-hidden='true'],[hidden],dialog:not([open])"); };
      const h1 = [...document.querySelectorAll("h1")].filter(visible);
      // Text floor: visible elements with their own text below 12px (decorative aria-hidden art excluded above).
      const small = [];
      for (const el of document.querySelectorAll("main *, header *, footer *")) {
        if (!visible(el)) continue;
        const own = [...el.childNodes].some(n => n.nodeType === 3 && n.textContent.trim());
        if (!own) continue;
        const size = parseFloat(getComputedStyle(el).fontSize);
        if (size < 11.9) small.push(`${el.tagName.toLowerCase()}.${String(el.className).slice(0, 40)}:${size}`);
      }
      // Touch targets (WCAG 2.5.8): interactive elements at least 24×24 unless inline in text.
      const tiny = [];
      for (const el of document.querySelectorAll("a[href], button, input, select, textarea, summary, [role='radio']")) {
        if (!visible(el)) continue;
        const b = el.getBoundingClientRect();
        const inline = getComputedStyle(el).display === "inline" && el.closest("p, li, dd");
        // WCAG 2.5.8 equivalent-target exception: a small checkbox/radio whose visible label is a full-size target.
        const labelled = el.labels?.length && [...el.labels].some(l => { const lb = l.getBoundingClientRect(); return lb.width >= 24 && lb.height >= 24; });
        if (labelled) continue;
        if (!inline && (b.width < 24 || b.height < 24) && el.type !== "hidden" && !el.className.toString().includes("honeypot")) tiny.push(`${el.tagName.toLowerCase()}:${Math.round(b.width)}x${Math.round(b.height)}:${(el.getAttribute("aria-label") || el.textContent || "").trim().slice(0, 24)}`);
      }
      const nav = document.querySelector("header nav[aria-label='Main navigation']");
      const burger = [...document.querySelectorAll("button")].find(b => /Open menu/.test(b.getAttribute("aria-label") || ""));
      return {
        overflow: document.documentElement.scrollWidth - innerWidth,
        h1: h1.length,
        h1Clipped: h1.some(h => h.scrollWidth > h.clientWidth + 2 || h.getBoundingClientRect().right > innerWidth + 1),
        small: small.slice(0, 4), smallCount: small.length,
        tiny: tiny.slice(0, 4), tinyCount: tiny.length,
        navVisible: Boolean(nav && visible(nav)), burgerVisible: Boolean(burger && visible(burger)),
      };
    });
    if (r.overflow > 0) fail("overflow", { width, route, px: r.overflow });
    if (r.h1 !== 1) fail("h1", { width, route, count: r.h1 });
    if (r.h1Clipped) fail("h1-clipped", { width, route });
    if (r.smallCount) fail("text<12px", { width, route, count: r.smallCount, sample: r.small });
    if (r.tinyCount) fail("target<24px", { width, route, count: r.tinyCount, sample: r.tiny });
    const desktop = width > 900;
    if (desktop !== r.navVisible || desktop === r.burgerVisible) fail("nav-mode", { width, route, nav: r.navVisible, burger: r.burgerVisible });
  }
  if (errors.length) fail("page-errors", { width, errors: errors.slice(0, 3) });
  await context.close();
}

// 2. Desktop navigation ---------------------------------------------------------------------------
{
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  await page.goto(origin + "/studio/secure", { waitUntil: "load" });
  const studio = page.getByRole("button", { name: "Studio" });
  assert.equal(await studio.getAttribute("data-active"), "true", "Studio trigger marks the current section");
  await studio.click();
  const panel = page.locator("#nav-studio");
  assert.equal(await panel.isVisible(), true, "Studio panel opens on click");
  assert.equal(await panel.getByRole("link").count(), 8, "Studio panel lists overview, six services and proof of work");
  assert.equal(await panel.getByRole("link", { name: /Nuuvixx Secure/ }).getAttribute("aria-current"), "page");
  await page.keyboard.press("Escape");
  await panel.waitFor({ state: "hidden", timeout: 2000 }); // closes after the .25s visibility transition
  assert.equal(await studio.evaluate(el => el === document.activeElement), true, "Focus returns to the trigger");
  await studio.press("ArrowDown");
  await page.waitForTimeout(80);
  assert.equal(await page.evaluate(() => document.activeElement?.closest("#nav-studio") !== null), true, "ArrowDown moves focus into the panel");
  await page.keyboard.press("ArrowDown");
  assert.equal(await page.evaluate(() => document.activeElement?.textContent?.includes("Launch & Rescue")), true, "Arrow keys move between panel links");
  await page.keyboard.press("Tab");
  await page.keyboard.press("Shift+Tab");
  const labs = page.getByRole("button", { name: "Labs" });
  await labs.click();
  assert.equal(await page.locator("#nav-labs").isVisible(), true);
  await panel.waitFor({ state: "hidden", timeout: 2000 }); // only one panel open at a time
  await page.locator("#nav-labs").getByRole("link", { name: /Products/ }).click();
  await page.waitForURL("**/projects");
  await page.locator("#nav-labs").waitFor({ state: "hidden", timeout: 2000 }); // closes after navigation
  assert.equal(await page.getByRole("button", { name: "Labs" }).getAttribute("data-active"), "true");
  // Hover opens with a pointer, leaving closes.
  await page.getByRole("button", { name: "Studio" }).hover();
  await page.waitForTimeout(200);
  assert.equal(await panel.isVisible(), true, "Hover opens Studio panel");
  await page.mouse.move(700, 600);
  await panel.waitFor({ state: "hidden", timeout: 2000 }); // leaving closes the panel
  // Scrolled state and fixed position.
  await page.evaluate(() => scrollTo(0, 600));
  await page.waitForFunction(() => {
    const header = document.querySelector("body > header");
    return header.hasAttribute("data-scrolled") && header.getBoundingClientRect().top === 0;
  });
  const bar = await page.evaluate(() => { const h = document.querySelector("body > header"); return { scrolled: h.hasAttribute("data-scrolled"), top: h.getBoundingClientRect().top, position: getComputedStyle(h).position }; });
  assert.deepEqual(bar, { scrolled: true, top: 0, position: "fixed" });
  await page.close();
  console.log("Desktop navigation: disclosure, keyboard, hover, active section and sticky bar verified");
}

// 3. Mobile drawer --------------------------------------------------------------------------------
{
  const page = await browser.newPage({ viewport: { width: 375, height: 812 } });
  await page.goto(origin + "/", { waitUntil: "load" });
  const menu = page.getByRole("button", { name: "Open menu" });
  await menu.click();
  const drawer = page.getByRole("navigation", { name: "Mobile navigation" });
  await drawer.getByRole("link", { name: "Studio", exact: true }).waitFor();
  assert.equal(await page.evaluate(() => document.documentElement.style.overflow), "hidden", "Page scroll locked while the drawer is open");
  assert.equal(await drawer.getByRole("link").count() >= 15, true, "Drawer lists every section");
  const focusedInDrawer = await page.evaluate(() => document.activeElement?.closest("#mobile-navigation") !== null);
  assert.equal(focusedInDrawer, true, "Focus moves into the drawer");
  await page.keyboard.press("Escape");
  await drawer.waitFor({ state: "hidden" });
  assert.equal(await menu.evaluate(el => el === document.activeElement), true, "Focus returns to the menu button");
  assert.equal(await page.evaluate(() => document.documentElement.style.overflow), "", "Scroll lock released");
  await menu.click();
  await drawer.getByRole("link", { name: "Bid Intelligence" }).click();
  await page.waitForURL("**/studio/bids");
  await drawer.waitFor({ state: "hidden", timeout: 2000 }); // drawer closes on link activation
  await page.close();
  console.log("Mobile drawer: open, scroll lock, Escape, focus return and navigation verified");
}

// 4. Search dialog --------------------------------------------------------------------------------
{
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  await page.goto(origin + "/about", { waitUntil: "networkidle" }); // keyboard listener attaches on hydration
  const jsBefore = await page.evaluate(() => performance.getEntriesByType("resource").filter(r => r.name.endsWith(".js")).length);
  await page.keyboard.press("Control+K");
  const dialog = page.getByRole("dialog", { name: "Search the site" });
  await dialog.waitFor();
  const input = dialog.getByRole("combobox", { name: "Search pages" });
  assert.equal(await input.evaluate(el => el === document.activeElement), true, "Search input focused");
  await input.fill("feed");
  const options = dialog.getByRole("option");
  assert.equal(await options.first().textContent().then(t => t.includes("Commerce Rescue")), true, "Query matches Commerce Rescue");
  await input.fill("zzzz");
  await dialog.getByRole("status").waitFor();
  await input.fill("tender");
  await page.keyboard.press("Enter");
  await page.waitForURL("**/studio/bids");
  assert.equal(await dialog.isVisible(), false, "Dialog closes after navigation");
  await page.getByRole("button", { name: "Search the site" }).click();
  await dialog.waitFor();
  await page.keyboard.press("Escape");
  await dialog.waitFor({ state: "hidden" });
  assert.equal(await page.getByRole("button", { name: "Search the site" }).evaluate(el => el === document.activeElement), true, "Focus returns to the search button");
  const noFakeAi = await page.evaluate(() => !document.body.innerText.includes("Ask AI"));
  assert.equal(noFakeAi, true);
  await page.close();
  console.log(`Search dialog: Ctrl+K, filtering, empty state, Enter navigation, Escape and focus return verified (dialog chunk loaded on demand; ${jsBefore} scripts before opening)`);
}

// 5. Service pages, back and forward --------------------------------------------------------------
{
  const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
  for (const slug of ["secure", "commerce", "creative", "trade", "bids"]) {
    await page.goto(`${origin}/studio/${slug}`, { waitUntil: "load" });
    const ids = await page.evaluate(() => ["overview", "demo", "scope", "process", "pricing", "intake"].filter(id => !document.getElementById(id)));
    if (ids.length) fail("service-sections", { slug, missing: ids });
    const crumbs = await page.getByRole("navigation", { name: "Breadcrumb" }).getByRole("link", { name: "Studio" }).count();
    if (crumbs !== 1) fail("breadcrumb", { slug });
    const faq = page.locator("#faq details");
    if (await faq.count()) {
      await faq.nth(1).locator("summary").click();
      const openCount = await page.locator("#faq details[open]").count();
      if (openCount !== 1) fail("faq-exclusive", { slug, openCount });
    }
    const inline = await page.evaluate(() => [...document.querySelectorAll("main [style]")].filter(el => !el.closest("#demo")).length); // template only; workbench internals tracked separately
    if (inline > 2) fail("inline-styles", { slug, inline });
    const claims = await page.evaluate(() => /within 24 hours|48-hour|Zero-Trust Guarantee|100% royalty-free|real-world municipal/i.test(document.body.innerText));
    if (claims) fail("unsupported-claims", { slug });
    if (!(await page.getByLabel(/Commercial Division/).count())) fail("intake-form", { slug });
  }
  await page.goto(origin + "/", { waitUntil: "load" });
  await page.evaluate(() => document.querySelector("a[href='/studio']").click());
  await page.waitForURL("**/studio");
  await page.evaluate(() => document.querySelector("main a[href='/studio/secure']").click());
  await page.waitForURL("**/studio/secure");
  await page.goBack(); await page.waitForURL(/\/studio$/);
  await page.goForward(); await page.waitForURL("**/studio/secure");
  await page.close();
  console.log("Service pages: sections, breadcrumbs, exclusive FAQ, no inline styling, no unsupported claims, intake present; back/forward verified");
}

// 6. System Core scene preserved ------------------------------------------------------------------
{
  async function chapters(page, points) {
    const seen = [];
    for (const f of points) {
      await page.evaluate(f => {
        const centres = [...document.querySelectorAll("[data-core-chapter]")].map(c => { const r = c.getBoundingClientRect(); return r.top + scrollY + r.height / 2; });
        const nav = parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--navigation-height")) || 0;
        const k = Math.min(centres.length - 2, Math.floor(f));
        const centre = f >= centres.length - 1 ? centres.at(-1) : centres[k] + (centres[k + 1] - centres[k]) * (f - k);
        scrollTo(0, centre - nav - (innerHeight - nav) / 2);
      }, f);
      await page.waitForFunction(f => {
        const chapter = document.querySelectorAll("[data-core-chapter]")[Math.round(f)];
        return chapter.id === `core-${document.querySelector("#system").dataset.chapter}`;
      }, f);
      seen.push(await page.evaluate(() => document.querySelector("#system").dataset.chapter));
    }
    return seen;
  }
  const order = ["interface", "integrations", "access", "data", "delivery", "release"];
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  await page.goto(origin + "/", { waitUntil: "load" });
  const before = await page.evaluate(() => ({ engine: document.querySelector("#system").dataset.engine, three: performance.getEntriesByType("resource").some(r => /three|core-engine/.test(r.name)) }));
  assert.equal(before.engine, "idle", "Scene not loaded before scrolling");
  const forward = await chapters(page, [0, 1, 2, 3, 4, 5]);
  assert.deepEqual(forward, order, "Forward scroll visits every chapter in order");
  await page.waitForFunction(() => document.querySelector("#system").dataset.engine === "ready");
  const reverse = await chapters(page, [5, 4, 3, 2, 1, 0]);
  assert.deepEqual(reverse, [...order].reverse(), "Reverse scroll returns through every chapter");
  const stage = await page.evaluate(() => { const s = document.querySelector("[data-core-stage]").getBoundingClientRect(); return { top: Math.round(s.top), nav: parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--navigation-height")) }; });
  assert.equal(stage.top, stage.nav, "Stage pinned directly under the navbar");
  await page.close();
  const fallback = await browser.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: "reduce" });
  const p2 = await fallback.newPage();
  await p2.goto(origin + "/", { waitUntil: "load" });
  const reduced = await chapters(p2, [0, 2, 5]);
  assert.deepEqual(reduced, ["interface", "access", "release"]);
  await fallback.close();
  const noGl = await chromium.launch({ executablePath, args: ["--disable-webgl", "--disable-webgl2"] });
  const p3 = await noGl.newPage({ viewport: { width: 1280, height: 800 } });
  await p3.goto(origin + "/", { waitUntil: "load" });
  await chapters(p3, [1]);
  await p3.waitForFunction(() => document.querySelector("#system").dataset.engine === "poster");
  await p3.locator("[data-poster='integrations'] img").evaluate(img => img.decode());
  assert.equal(await p3.locator("[data-poster='integrations'] img").evaluate(img => img.complete && img.naturalWidth > 0), true, "No-WebGL shows the matching chapter still");
  await noGl.close();
  console.log("System Core: deferred load, forward and reverse chapters, pinning, reduced motion and no-WebGL fallback verified");
}

await browser.close();
const summary = { pagesChecked: pages, widths: WIDTHS, routes: ROUTES.length, failures: failures.length, byArea: Object.fromEntries([...new Set(failures.map(f => f.area))].map(a => [a, failures.filter(f => f.area === a).length])) };
mkdirSync("docs/design/e5", { recursive: true });
writeFileSync("docs/design/e5/verify.json", JSON.stringify({ summary, failures }, null, 2));
console.log(JSON.stringify(summary));
for (const f of failures.slice(0, 25)) console.log("FAIL", JSON.stringify(f));
process.exitCode = failures.length ? 1 : 0;
