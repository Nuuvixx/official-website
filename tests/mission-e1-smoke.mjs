import assert from "node:assert/strict";
import { chromium } from "playwright";

const base = new URL(process.env.NUUVIXX_TEST_ORIGIN || "http://127.0.0.1:3002");
assert.equal(base.hostname, "127.0.0.1", "Run project-inquiry checks against a loopback server.");
const browser = await chromium.launch({
  executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE,
  args: ["--disable-webgl"],
});

const viewportSizes = [
  { width: 1440, height: 960 },
  { width: 820, height: 1024 },
  { width: 390, height: 844 },
];

async function visit(page, path) {
  const response = await page.goto(new URL(path, base).href);
  assert.equal(response.status(), 200, path);
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true, path);
}

try {
  for (const viewport of viewportSizes) {
    const page = await browser.newPage({ viewport, reducedMotion: "reduce" });
    const pageErrors = [];
    page.on("pageerror", error => pageErrors.push(error.message));
    await visit(page, "/");
    await page.getByRole("heading", { name: /intelligent software\. that ships/i }).waitFor();
    await page.keyboard.press("Tab");
    assert.equal(await page.getByRole("link", { name: "Skip to content" }).evaluate(el => el === document.activeElement), true);
    if (viewport.width === 390) {
      const menu = page.getByRole("button", { name: "Open menu" });
      await menu.focus();
      await page.keyboard.press("Enter");
      const mobileNav = page.getByRole("navigation", { name: "Mobile navigation" });
      await mobileNav.getByRole("link", { name: "Studio", exact: true }).waitFor();
      await page.keyboard.press("Escape");
      await mobileNav.waitFor({ state: "hidden" });
      assert.equal(await menu.evaluate(el => el === document.activeElement), true);
    }
    await page.getByRole("link", { name: /Launch & Rescue/ }).first().click();
    await page.getByRole("heading", { name: "Launch & Rescue" }).waitFor();
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
    assert.equal(await page.getByLabel(/Commercial Division/).inputValue(), "launch-rescue");
    assert.deepEqual(pageErrors, []);
    await page.close();
    console.log(`Homepage and service route verified at ${viewport.width}px (WebGL disabled)`);
  }

  const page = await browser.newPage({ viewport: viewportSizes[2], reducedMotion: "reduce" });
  await visit(page, "/studio/launch-rescue");
  const requests = [];
  await page.route("**/api/inquire", async route => {
    requests.push(route.request().postDataJSON());
    const first = requests.length === 1;
    await route.fulfill({
      status: first ? 503 : 200,
      json: first ? { success: false, error: "Inquiry service is unavailable." } : { success: true, inquiryId: "NX-SYNTHETIC" },
    });
  });
  const submit = page.getByRole("button", { name: /Submit Technical Project Brief/ });
  await submit.click();
  assert.deepEqual(requests, []);
  await page.getByLabel(/Your Name/).fill("Synthetic Reviewer");
  await page.getByLabel(/Business Email/).fill("review@example.invalid");
  await page.getByLabel(/Company \/ Store URL/).fill("Example application");
  await page.getByLabel(/Problem Description/).fill("Deployment fails on the staging environment.");
  await page.getByRole("checkbox").check();
  await submit.click();
  await page.getByRole("alert").getByText("Inquiry service is unavailable.").waitFor();
  assert.equal(await page.getByRole("link", { name: "Email Nuuvixx" }).getAttribute("href"), `mailto:${process.env.NUUVIXX_EXPECTED_EMAIL || "hello@nuuvixx.com"}`);
  await submit.click();
  const confirmation = page.getByRole("heading", { name: "Inquiry confirmed" });
  await confirmation.waitFor();
  assert.equal(await confirmation.evaluate(el => el === document.activeElement), true);
  await page.getByText(/NX-SYNTHETIC/).waitFor();
  assert.equal(requests.length, 2);
  assert.equal(requests[1].service, "launch-rescue");
  assert.equal(requests[1].consent, true);
  console.log("Inquiry validation, recovery, and confirmation verified with mocked responses");

  const request = body => fetch(new URL("/api/inquire", base), {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const invalid = await request({});
  assert.equal(invalid.status, 400);
  const bot = await request({ honeypot: "synthetic honeypot test" });
  assert.equal(bot.status, 200);
  assert.deepEqual(await bot.json(), { success: true, message: "Inquiry received." });
  console.log("Inquiry API rejected invalid input and dropped a synthetic honeypot submission");

  const basic = await browser.newPage({ javaScriptEnabled: false, viewport: viewportSizes[2] });
  await visit(basic, "/");
  await basic.getByRole("heading", { name: /intelligent software\. that ships/i }).waitFor();
  await basic.getByRole("link", { name: "Explore Studio" }).first().waitFor();
  // System Core walkthrough: every chapter is readable and reachable without JavaScript or WebGL.
  await basic.getByRole("heading", { name: /Most software stalls between the demo and delivery/ }).waitFor();
  const chapters = basic.getByRole("navigation", { name: "System walkthrough chapters" });
  assert.equal(await chapters.getByRole("link").count(), 6);
  for (const name of ["Take it apart before changing anything.", "Agree on what gets fixed.", "Reconnect what was left unfinished.", "Check every layer again.", "Hand over a system your team can ship."]) {
    assert.equal(await basic.getByRole("heading", { name }).isVisible(), true, name);
  }
  assert.equal(await basic.getByRole("link", { name: "See Launch & Rescue" }).getAttribute("href"), "/studio/launch-rescue");
  assert.equal(await basic.locator("#system").getAttribute("data-engine"), "idle");

  const workbench = basic.getByRole("group", { name: "Explore the workbench" });
  const diagnostics = workbench.getByRole("radio", { name: "Diagnostics" });
  assert.equal(await diagnostics.isChecked(), true);
  await workbench.getByText("25%", { exact: true }).waitFor();
  await diagnostics.focus();
  await basic.keyboard.press("ArrowRight");
  assert.equal(await workbench.getByRole("radio", { name: "Release check" }).isChecked(), true);
  await workbench.getByRole("link", { name: "Launch & Rescue" }).waitFor();
  assert.equal(await basic.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
  console.log("Homepage, System Core walkthrough, and sample workbench work without JavaScript");
} finally {
  await browser.close();
}
