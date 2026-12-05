// Geometry and safety invariants for the production release. Run against an isolated next start.
import assert from "node:assert/strict";
import { PerspectiveCamera, Vector3 } from "three";
import { chromium } from "playwright";
import { CORE_FOV, FLOOR_Y, RELEASE_RING_RADIUS, frameCoreCamera, setCoreViewport } from "../src/components/core/core-camera.ts";
import { coreState } from "../src/components/core/core-timeline.ts";
import { postgresConnection } from "../src/lib/leads/postgres-config.mjs";

const origin = new URL(process.env.NUUVIXX_TEST_ORIGIN || "http://127.0.0.1:3002");
assert.equal(origin.hostname, "127.0.0.1", "Use an isolated loopback server.");
const sizes = [[320, 580], [390, 779], [730, 962], [768, 960], [1024, 1490], [1280, 828], [1440, 826], [1920, 1006]];

for (const [width, height] of sizes) {
  const layout = width <= 730 ? "narrow" : "wide";
  const camera = new PerspectiveCamera(CORE_FOV, 1, .1, 120);
  setCoreViewport(camera, width, height, layout);
  for (const pointerY of [-.5, 0, .5]) {
    frameCoreCamera(camera, coreState(5), layout, pointerY);
    camera.updateMatrixWorld();
    for (let index = 0; index < 128; index++) {
      const angle = index * Math.PI / 64;
      const radius = RELEASE_RING_RADIUS;
      const point = new Vector3(radius * Math.cos(angle), FLOOR_Y + .02, radius * Math.sin(angle)).project(camera);
      assert.ok(Math.abs(point.x) < .94 && point.y > -.86 && point.y < .84, `Handover ring touches the canvas fade at ${width}×${height}`);
    }
  }
}
console.log("Complete handover ring fits within the camera and fade at all eight stage sizes");

const remote = postgresConnection("postgresql://local-test:synthetic@db.example.invalid/db?sslmode=require&application_name=nuuvixx");
assert.equal(remote.ssl.rejectUnauthorized, true);
assert.equal(new URL(remote.connectionString).searchParams.get("application_name"), "nuuvixx");
assert.equal(new URL(remote.connectionString).searchParams.has("sslmode"), false);

const pageResponse = await fetch(origin);
const headers = pageResponse.headers;
assert.match(headers.get("content-security-policy"), /frame-ancestors 'none'/);
assert.match(headers.get("content-security-policy"), /form-action 'self'/);
assert.doesNotMatch(headers.get("content-security-policy"), /unsafe-eval/);
assert.equal(headers.get("x-content-type-options"), "nosniff");
assert.equal(headers.get("x-frame-options"), "DENY");
assert.equal(headers.has("access-control-allow-origin"), false);

for (const endpoint of ["/api/inquire", "/api/contact"]) {
  const url = new URL(endpoint, origin);
  const submit = (body, headers = {}) => fetch(url, {
    method: "POST", headers: { "content-type": "application/json", ...headers }, body,
  });
  const result = await submit("{}", { origin: "https://example.invalid" });
  assert.equal(result.status, 403, endpoint);
  assert.equal(result.headers.get("cache-control"), "no-store");
  assert.equal((await submit("{}", { "content-type": "text/plain" })).status, 415, endpoint);
  assert.equal((await submit("[]")).status, 400, endpoint);
  const body = new ReadableStream({
    start(controller) {
      const part = new Uint8Array(4096).fill(32);
      for (let index = 0; index < 17; index++) controller.enqueue(part);
      controller.close();
    },
  });
  const streamed = await fetch(url, { method: "POST", headers: { "content-type": "application/json" }, body, duplex: "half" });
  assert.equal(streamed.status, 413, endpoint);
  const honeypot = JSON.stringify({ [endpoint === "/api/inquire" ? "honeypot" : "honey"]: "test" });
  assert.equal((await submit(honeypot, { origin: origin.origin })).status, 200);
  const limited = await submit("{}");
  assert.equal(limited.status, 429, endpoint);
  assert.ok(Number(limited.headers.get("retry-after")) > 0);
}
const social = await fetch(new URL("/api/og?title=Nuuvixx%20Studio", origin));
assert.equal(social.status, 200);
assert.match(social.headers.get("content-type"), /^image\/png/);
await social.arrayBuffer();
console.log("Security headers, certificate verification, bounded JSON, honeypots, rate limits and social image verified");

const browser = await chromium.launch({ executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE, args: ["--disable-webgl"] });
try {
  for (const width of [390, 768, 1440]) {
    const page = await browser.newPage({ viewport: { width, height: 900 }, reducedMotion: "reduce" });
    const errors = [];
    page.on("pageerror", error => errors.push(error.message));
    page.on("console", message => {
      if (/content security policy/i.test(message.text()) && message.type() === "error") errors.push(message.text());
    });
    await page.goto(origin.href);
    await page.locator("#core-release").evaluate(chapter => {
      const nav = parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--navigation-height"));
      const box = chapter.getBoundingClientRect();
      scrollTo(0, scrollY + box.top + box.height / 2 - (innerHeight + nav) / 2);
    });
    const release = page.locator("[data-poster='release'] img");
    await page.waitForFunction(() => {
      const img = document.querySelector("[data-poster='release'] img");
      return document.querySelector("#system").dataset.chapter === "release" && img.complete && img.naturalWidth > 0;
    });
    assert.equal(await release.evaluate(img => getComputedStyle(img).objectFit), "contain");
    assert.equal(await release.evaluate(img => img.naturalWidth), width <= 730 ? 500 : 1280);
    const floor = await page.locator("#system").evaluate(core => ({
      shared: core.parentElement === document.querySelector("#studio-labs").parentElement,
      background: getComputedStyle(core.parentElement).backgroundImage,
    }));
    assert.ok(floor.shared && floor.background.includes("linear-gradient"));
    const footer = page.getByRole("contentinfo");
    assert.equal(await footer.getByRole("link", { name: "Project inquiry" }).count(), 0);
    assert.equal(await page.locator("[aria-labelledby=closing-heading]").getByRole("link", { name: "Start a project inquiry" }).getAttribute("href"), "/studio/contact");
    assert.equal(await footer.getByRole("link", { name: "Nuuvixx home" }).getAttribute("href"), "/");
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), width);
    assert.deepEqual(errors, []);
    await page.close();
  }
  console.log("The floor and static handover poster, footer and CSP render at mobile, tablet and desktop widths");
} finally {
  await browser.close();
}
