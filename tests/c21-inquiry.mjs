import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { setTimeout as wait } from "node:timers/promises";
import { chromium } from "playwright";

// Use fresh loopback servers and a disposable local file store.
const origin = new URL(process.env.NUUVIXX_TEST_ORIGIN);
const unavailable = new URL(process.env.NUUVIXX_UNAVAILABLE_ORIGIN);
assert.equal(origin.hostname, "127.0.0.1");
assert.equal(unavailable.hostname, "127.0.0.1");
const store = process.env.NUUVIXX_INQUIRY_TEST_STORE;
assert.ok(store?.startsWith("/tmp/"), "Provide a disposable test store path");
const payload = {
  name: "Synthetic Tester",
  email: "fixture@example.invalid",
  companyOrWebsite: "Synthetic Shop",
  service: "launch-rescue",
  problem: `Synthetic staging workflow. ${"Shared prefix with data fields. ".repeat(10)}Case one.`,
  consent: true,
};

// Avoid starting the browser test immediately before the server's fixed deduplication boundary.
const millisecondsUntilNextBucket = 600_000 - (Date.now() % 600_000);
if (millisecondsUntilNextBucket < 20_000) await wait(millisecondsUntilNextBucket + 100);

const browser = await chromium.launch({ executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE });
try {
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, reducedMotion: "reduce" });
  await page.goto(origin.href);
  await page.getByRole("link", { name: "Start a project inquiry", exact: true }).click();
  await page.waitForURL("**/studio/contact");
  assert.equal(await page.locator("#service").inputValue(), "");
  assert.ok(await page.locator('a[href="mailto:nuuvixx@gmail.com"]').count());
  assert.equal(await page.locator('a[href="mailto:hello@nuuvixx.com"]').count(), 0);

  async function fill() {
    await page.locator("#name").fill(payload.name);
    await page.locator("#email").fill(payload.email);
    await page.locator("#companyOrWebsite").fill(payload.companyOrWebsite);
    await page.locator("#service").selectOption(payload.service);
    await page.locator("#problem").fill(payload.problem);
  }

  await fill();
  const submit = page.getByRole("button", { name: "Submit Technical Project Brief" });
  await submit.click();
  assert.equal(await page.locator("#consent").evaluate(input => input.validity.valueMissing), true);
  await page.locator("#consent").check();
  await submit.click();
  const receipt = page.getByRole("heading", { name: "Inquiry confirmed" });
  await receipt.waitFor();
  assert.equal(await receipt.evaluate(heading => heading === document.activeElement), true);
  const ref = await page.locator("main strong").textContent();
  assert.match(ref, /^inq_/);

  async function post(body) {
    const response = await fetch(new URL("/api/inquire", origin), {
      method: "POST",
      headers: { "content-type": "application/json", "origin": origin.origin },
      body: JSON.stringify(body),
    });
    return { status: response.status, data: await response.json() };
  }

  const repeat = await post(payload);
  assert.equal(repeat.status, 200);
  assert.equal(repeat.data.inquiryId, ref);
  const distinct = await post({ ...payload, problem: payload.problem.replace("Case one.", "Case two.") });
  assert.equal(distinct.status, 200);
  assert.notEqual(distinct.data.inquiryId, ref);
  assert.equal((await post({ ...payload, consent: false })).status, 400);

  const rows = (await readFile(store, "utf8")).trim().split("\n").map(line => JSON.parse(line));
  assert.deepEqual(rows.map(row => row.inquiryRef), [ref, distinct.data.inquiryId]);
  await page.goto(new URL("/studio/contact?service=launch-rescue", unavailable).href);
  await fill();
  await page.locator("#consent").check();
  await submit.click();
  const error = page.locator("main").getByRole("alert");
  await error.waitFor();
  assert.match(await error.textContent(), /temporarily unavailable/i);
  assert.equal(await error.getByRole("link", { name: "Email Nuuvixx" }).getAttribute("href"), "mailto:nuuvixx@gmail.com");
  assert.equal(await receipt.count(), 0);
  console.log("CTA, consent, stored receipt and focus, duplicates, distinct briefs, and unavailable-storage fallback passed.");
} finally {
  await browser.close();
}
