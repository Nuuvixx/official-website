// Mission E7: technical SEO checks against the production build, using plain HTTP (no browser).
// Every public route: 200, one h1 in the server HTML, unique title and description, an absolute
// canonical on the canonical origin, Open Graph image, no noindex, and valid JSON-LD.
// Also: robots.txt, sitemap.xml coverage, the /products duplicate and a real 404.
import assert from "node:assert/strict";
import { mkdirSync, writeFileSync } from "node:fs";

const origin = process.env.NUUVIXX_TEST_ORIGIN || "http://127.0.0.1:3002";
const canonicalOrigin = (process.env.NEXT_PUBLIC_SITE_URL_EXPECTED || "https://www.nuuvixx.com").replace(/\/$/, "");
const routes = ["/", "/studio", "/studio/launch-rescue", "/studio/secure", "/studio/commerce", "/studio/creative", "/studio/trade", "/studio/bids", "/studio/work", "/studio/contact", "/labs", "/projects", "/open-source", "/research", "/about", "/manifesto", "/roadmap", "/contact", "/blog", "/careers", "/community", "/contributors"];

const attr = (html, pattern) => (html.match(pattern) || [])[1];
const decode = value => value?.replace(/&amp;/g, "&").replace(/&#x27;|&#39;/g, "'").replace(/&quot;/g, "\"");
const results = [];

for (const route of routes) {
  const response = await fetch(origin + route);
  const html = await response.text();
  const title = decode(attr(html, /<title>([^<]*)<\/title>/));
  const description = decode(attr(html, /<meta name="description" content="([^"]*)"/));
  const canonical = attr(html, /<link rel="canonical" href="([^"]*)"/);
  const ogImage = attr(html, /<meta property="og:image" content="([^"]*)"/);
  const robots = attr(html, /<meta name="robots" content="([^"]*)"/);
  const h1 = (html.match(/<h1[\s>]/g) || []).length;
  const jsonLd = [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].flatMap(match => {
    const data = JSON.parse(match[1]);
    return Array.isArray(data) ? data : [data];
  });
  results.push({ route, status: response.status, title, description, canonical, ogImage, robots, h1, types: jsonLd.map(item => item["@type"]) });

  assert.equal(response.status, 200, route);
  assert.doesNotMatch(title, /—/, `${route} title has an em dash`);
  assert.doesNotMatch(description, /—/, `${route} description has an em dash`);
  assert.equal(h1, 1, `${route} has ${h1} h1 elements in server HTML`);
  assert.ok(title && title.length >= 15 && title.length <= 90, `${route} title length ${title?.length}`);
  assert.ok(description && description.length >= 70 && description.length <= 200, `${route} description length ${description?.length}`);
  // Next renders the root canonical without the trailing slash; for "/" both forms are the same URL.
  assert.equal(canonical?.replace(/\/$/, ""), canonicalOrigin + (route === "/" ? "" : route), `${route} canonical`);
  assert.ok(ogImage?.startsWith(canonicalOrigin + "/api/og"), `${route} og:image ${ogImage}`);
  assert.ok(!robots || !/noindex/.test(robots), `${route} is noindex`);
  assert.ok(jsonLd.some(item => item["@type"] === "Organization") && jsonLd.some(item => item["@type"] === "WebSite"), `${route} site JSON-LD`);
  for (const item of jsonLd) {
    assert.ok(!("aggregateRating" in item) && !("review" in item), `${route} claims ratings or reviews`);
    if (item["@type"] === "BreadcrumbList") item.itemListElement.forEach((entry, i) => {
      assert.equal(entry.position, i + 1);
      assert.ok(entry.item.startsWith(canonicalOrigin));
    });
  }
}

const unique = key => new Set(results.map(result => result[key])).size === results.length;
assert.ok(unique("title"), "titles are unique");
assert.ok(unique("description"), "descriptions are unique");
for (const route of ["/studio/secure", "/studio/commerce", "/studio/creative", "/studio/trade", "/studio/bids"]) {
  const types = results.find(result => result.route === route).types;
  assert.ok(types.includes("Service") && types.includes("BreadcrumbList"), `${route} service markup`);
}

const robots = await (await fetch(origin + "/robots.txt")).text();
assert.match(robots, /Allow: \//);
assert.match(robots, new RegExp(`Sitemap: ${canonicalOrigin}/sitemap.xml`));
const sitemap = await (await fetch(origin + "/sitemap.xml")).text();
const locations = [...sitemap.matchAll(/<loc>([^<]*)<\/loc>/g)].map(match => match[1]);
assert.deepEqual([...locations].sort(), routes.map(route => canonicalOrigin + (route === "/" ? "/" : route)).sort(), "sitemap lists exactly the canonical routes");
const products = await (await fetch(origin + "/products")).text();
assert.equal(attr(products, /<link rel="canonical" href="([^"]*)"/), canonicalOrigin + "/projects", "/products consolidates to /projects");
assert.equal((await fetch(origin + "/missing-page-check")).status, 404);

mkdirSync("docs/design/e7", { recursive: true });
writeFileSync("docs/design/e7/seo.json", JSON.stringify(results, null, 2) + "\n");
console.log(`SEO: ${results.length} routes with one h1, unique titles and descriptions, canonical ${canonicalOrigin}, social images, valid JSON-LD; robots, sitemap (${locations.length} URLs), /products canonical and 404 verified`);
