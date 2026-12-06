import assert from "node:assert/strict";
import { chromium } from "playwright";

const origin = process.env.NUUVIXX_TEST_ORIGIN || "http://127.0.0.1:3002";
const baseline = process.env.NUUVIXX_BASELINE_ORIGIN;
const narrowBaseline = process.env.NUUVIXX_NARROW_BASELINE_ORIGIN || baseline;
const browser = await chromium.launch({ executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE });
const desktopSizes = [[1200,768], [1280,640], [1440,900], [1920,1080], [2560,1440]];
const narrowSizes = [[320,580], [390,844], [768,1024], [1024,768]];
const hold = i => .07 + .172 * i;
const chapter6Entry = hold(5) - .029;
const chapter6End = hold(5) + .029;

async function readChapter(page, progress) {
  return page.evaluate(async progress => {
    const root = document.querySelector("#system");
    const stage = root.querySelector("[data-core-stage]");
    const size = root.getBoundingClientRect();
    const inset = parseFloat(getComputedStyle(stage).top);
    const span = size.height - stage.offsetHeight;
    const top = scrollY + size.top - inset;
    scrollTo({ top: top + span * progress, behavior: "instant" });
    for (let frame = 0; frame < 3; frame++) await new Promise(requestAnimationFrame);

    const box = el => {
      const { left, top, right, bottom, width, height } = el.getBoundingClientRect();
      return { left, top, right, bottom, width, height };
    };
    const clips = el => {
      const range = document.createRange();
      range.selectNodeContents(el);
      return [...range.getClientRects()].map(r => ({ left:r.left, top:r.top, right:r.right, bottom:r.bottom }));
    };
    const image = [...root.querySelectorAll("[data-arc-visual]")];
    const copy = [...root.querySelectorAll("[data-arc-copy]")];
    const platform = root.querySelector("[data-arc-platform]");
    const track = root.querySelector("[data-arc-track]");
    const action = root.querySelector("[data-arc-actions]");
    const desktop = getComputedStyle(stage).getPropertyValue("--arc-desktop").trim() === "1";
    const rim = platform.querySelector(":scope > ellipse:last-child");
    const pathPoint = (path, length) => path.getPointAtLength(length).matrixTransform(path.getScreenCTM());
    const path = name => root.querySelector(`[data-piece="${name}"] path:last-child`);
    const point = (line, fraction) => {
      const { x, y } = pathPoint(line,line.getTotalLength()*fraction);
      return {x,y};
    };
    const endpoints = name => [point(path(name),0),point(path(name),1)];
    const stageBox = box(stage);
    const caption = copy.map(el => ({
      box: box(el),
      text: [...el.children].flatMap(clips),
      opacity: Number(getComputedStyle(el).opacity),
      size: getComputedStyle(el.querySelector("h3")).fontSize,
    }));
    const art = image.map(el => ({
      box: box(el), id: el.dataset.arcVisual, width: el.offsetWidth, anchor: el.offsetLeft,
      transform: el.style.transform, decoded: el.complete && el.naturalWidth > 0,
    }));
    const controls = action.inert ? [] : [...action.querySelectorAll("a")].map(box);
    const lines = [...caption.filter(c=>c.opacity > .01).flatMap(c=>c.text), ...controls];
    const pieces = ["core-in","arc","core-out"];
    const orbitPaths = [...root.querySelectorAll("[data-arc-orbits] [data-piece^='arc-orbit-'] path:last-child")];
    const orbitVisible = line => getComputedStyle(line).visibility === "visible" &&
      Number(getComputedStyle(line.parentElement).opacity) > 0 && box(line).width > 0;
    const visibleOrbits = desktop ? orbitPaths.filter(orbitVisible) : [];
    const signalHits = [...pieces.map(path), ...visibleOrbits].flatMap(p=>{
      for(let length=0;length<p.getTotalLength();length+=4){
        const t=pathPoint(p,length);
        if(lines.some(r=>t.x>r.left&&t.x<r.right&&t.y>r.top&&t.y<r.bottom)) return [p.parentElement.dataset.piece];
      }
      return [];
    });
    const rings = visibleOrbits.map(line => {
      const bounds = box(line);
      const cx = bounds.left + bounds.width/2;
      const cy = bounds.top + bounds.height/2;
      const elliptical = [0,.13,.25,.43,.5,.71,.75,.88,1].every(fraction => {
        const {x,y} = point(line,fraction);
        return Math.abs(((x-cx)/(bounds.width/2))**2 + ((y-cy)/(bounds.height/2))**2 - 1) < .015;
      });
      const draw = 1 - Number.parseFloat(getComputedStyle(line).strokeDashoffset);
      return {
        bounds, cx, cy, elliptical,
        entry: point(line,0), afterEntry: point(line,.001),
        right: point(line,.25), beforeRight: point(line,.249),
        draw, tracePoint: point(line,draw),
      };
    });
    const inlet = path("core-in");
    const inletLength = inlet.getTotalLength();
    const marginSamples = [];
    if (desktop) {
      for (let length=0; length<inletLength; length+=4) {
        const p = pathPoint(inlet,length);
        const y = (p.y-stageBox.top)/stageBox.height;
        if (y >= .34 && y <= .58) marginSamples.push(p.x);
      }
    }
    return {
      active: root.dataset.chapter, inset, span, stage:stageBox, caption, art, platform:box(platform), rim:box(rim), controls,
      arcs: pieces.map(endpoints), track:track.getAttribute("d"), signalHits,
      convergence: desktop && orbitPaths.length ? {
        rings,
        fallbackRims: [...platform.querySelectorAll("ellipse[stroke], g[stroke] ellipse")].filter(orbitVisible).length,
        dots: root.querySelectorAll("[data-arc-beat]").length,
        marginX: Math.max(...marginSamples),
        beforeInletEnd: point(inlet,.999),
        afterRailStart: point(path("arc"),.001),
        beforeRailEnd: point(path("arc"),.999),
        afterOutletStart: point(path("core-out"),.001),
        outletY: [0,.25,.5,.75,1].map(fraction => point(path("core-out"),fraction).y),
        draw: pieces.map(name => 1 - Number(path(name).style.strokeDashoffset)),
        head: [...root.querySelectorAll("[data-core-signal-path] [data-signal-head][data-on]")]
          .map(el => ({x: el.getScreenCTM().e, y: el.getScreenCTM().f})),
      } : null,
      overflow: document.documentElement.scrollWidth - innerWidth,
    };
  },progress);
}

const within = (a,b) => a.left>=b.left-.8 && a.right<=b.right+.8 && a.top>=b.top-.8 && a.bottom<=b.bottom+.8;
const overlaps = (a,b) => a.left<b.right && a.right>b.left && a.top<b.bottom && a.bottom>b.top;
const close = (a,b,tolerance=1) => Math.abs(a-b)<=tolerance;
const midpoint = r => [r.left+r.width/2,r.top+r.height/2];
const joined = (a,b) => Math.hypot(a.x-b.x,a.y-b.y)<1;
const tangent = (before, join, after) => {
  const a = [join.x-before.x,join.y-before.y];
  const b = [after.x-join.x,after.y-join.y];
  return (a[0]*b[0]+a[1]*b[1])/(Math.hypot(...a)*Math.hypot(...b)) > .97;
};

function checkRings(state,count) {
  const { rings, fallbackRims, dots, head } = state.convergence;
  assert.equal(fallbackRims,0,"no static decorative rims");
  assert.equal(dots,0,"no progress dots");
  assert.ok(head.length<=1,"one leading pulse at most");
  assert.equal(rings.length,count,"visible ring count");
  assert.equal(new Set(rings.map(ring => Math.round(ring.bounds.width*4))).size,count,"distinct visible geometries");
  assert.ok(rings.every(ring => ring.elliptical && close(ring.cx,midpoint(state.stage)[0]) &&
    close(ring.cy,midpoint(state.platform)[1])), "all orbit paths are elliptical and concentric at section centre");
  return rings;
}

async function newPage(size, url=origin) {
  const [width,height] = size;
  const page = await browser.newPage({ viewport:{width,height}, hasTouch:width<900, isMobile:width<600 });
  await page.goto(url, {waitUntil:"networkidle"});
  await page.waitForSelector("#system[data-arc-mode=motion]",{state:"attached"});
  await page.evaluate(async () => { await document.fonts.ready; });
  return page;
}

try {
  for (const size of desktopSizes) {
    const page=await newPage(size);
    const errors=[];
    page.on("pageerror",e=>errors.push(e.message));
    const comparison=baseline && await newPage(size,baseline);
    let floor;
    for(let i=0;i<6;i++){
      const state=await readChapter(page,hold(i));
      const {art,caption,stage,platform,controls,arcs}=state;
      const picture=art[i].box;
      const text=caption[i].box;
      assert.equal(state.active,art[i].id);
      assert.ok(art[i].decoded && within(picture,stage), `${size} ${art[i].id} artwork fits`);
      assert.ok(text.right<picture.left && Math.abs(midpoint(text)[1]-midpoint(picture)[1])<(i===5 ? 40 : 8),`${size} aligned split composition`);
      assert.ok(within(platform,stage) && within(state.rim,platform), `${size} complete platform and rim`);
      assert.ok(close(midpoint(platform)[0],midpoint(stage)[0]), `${size} platform is centred in the section`);
      assert.ok(close(art[i].anchor,midpoint(picture)[0],picture.width*.02), `${size} artwork keeps its own anchor`);
      floor??=platform;
      assert.deepEqual(platform,floor,"platform stays fixed across chapters");
      for(let k=0;k<6;k++){
        if(k<i) assert.ok(art[k].box.right<=stage.left+1,"previous artwork leaves left edge");
        if(k>i) assert.ok(art[k].box.left>=stage.right-1,"next artwork stays beyond right edge");
      }
      assert.equal(state.overflow,0);
      assert.deepEqual(state.signalHits,[]);
      const {marginX, beforeInletEnd, afterRailStart, beforeRailEnd} = state.convergence;
      assert.ok(Number.isFinite(marginX) && marginX < text.left - 4,"inlet descends outside the text column");
      assert.ok(joined(arcs[0][1],arcs[1][0]) && tangent(beforeInletEnd,arcs[1][0],afterRailStart),
        "the inlet turns smoothly into the approach");
      const rings = checkRings(state,Math.min(i+1,5));
      assert.ok(rings.every(ring => ring.draw === 1),"every ring at the chapter hold is complete");
      assert.ok(joined(arcs[1][1],rings[0].entry) && tangent(beforeRailEnd,rings[0].entry,rings[0].afterEntry),
        "the approach stays tangent to the outer orbit");
      assert.equal(controls.length,i===5?2:0);
      for(const control of controls){
        assert.ok(within(control,stage) && !overlaps(control,picture) && !overlaps(control,text));
      }
    }
    for(const progress of [.11,.129,.17,.198,.46,.501,.56,.82,.89]) {
      const transition=await readChapter(page,progress);
      for(const caption of transition.caption.filter(c=>c.opacity>.02)){
        assert.ok(transition.art.every(a=>caption.text.every(line=>!overlaps(line,a.box))),
          `${size.join("×")} text stays clear during the artwork handoff at ${progress}`);
      }
    }
    const forward=await readChapter(page,.5);
    await readChapter(page,.9);
    const reverse=await readChapter(page,.5);
    assert.deepEqual(reverse.art.map(a=>a.transform),forward.art.map(a=>a.transform));
    if(comparison){
      const now=(await readChapter(page,hold(0))).art[0].width;
      const old=(await readChapter(comparison,hold(0))).art[0].width;
      assert.ok(now>old,`${size} increases illustration size`);
      console.log(`${size.join("×")} artwork ${old}→${now}px (+${Math.round((now/old-1)*100)}% width)`);
      await comparison.close();
    }
    for (const [i, progress] of [.045,.15,.32,.5,.68].entries()) {
      const tracing = await readChapter(page,progress);
      const rings = checkRings(tracing,i+1);
      assert.ok(rings.slice(0,i).every(ring => ring.draw === 1),"completed orbits stay lit while the next draws");
      assert.ok(rings[i].draw > 0 && rings[i].draw < 1 && tracing.convergence.head.length === 1 &&
        joined(tracing.convergence.head[0],rings[i].tracePoint),
        "a single pulse progressively traces each orbit");
    }
    const entry = await readChapter(page,chapter6Entry);
    const midpoint6 = await readChapter(page,hold(5));
    const settled = await readChapter(page,chapter6End+.002);
    const entryRings = checkRings(entry,5);
    const middleRings = checkRings(midpoint6,5);
    const [finalRing] = checkRings(settled,1);
    assert.ok(entryRings.every(ring => ring.draw === 1), "chapter 6 starts with five completed orbits");
    for (const [i, ring] of middleRings.entries()) {
      for (const key of ["width","height"]) {
        const from = entryRings[i].bounds[key];
        const to = finalRing.bounds[key];
        assert.ok((ring.bounds[key]-from)*(ring.bounds[key]-to) < 0, "both radii physically move toward the final orbit");
      }
    }
    assert.equal(midpoint6.convergence.draw[2],0,"outlet waits for convergence");
    assert.equal(finalRing.draw,1);
    assert.ok(joined(settled.arcs[1][1],finalRing.entry) &&
      tangent(settled.convergence.beforeRailEnd,finalRing.entry,finalRing.afterEntry),"the settled ring stays attached to the inlet");
    assert.ok(joined(finalRing.right,settled.arcs[2][0]) &&
      tangent(finalRing.beforeRight,finalRing.right,settled.convergence.afterOutletStart),"downward outlet joins the final ring tangentially");
    assert.ok(settled.convergence.outletY.slice(1).every((y,i) => y > settled.convergence.outletY[i]),"outlet heads down to Studio");
    assert.ok(settled.convergence.draw[2] > 0 && settled.convergence.head.length === 1,"one pulse carries the downward handoff");
    assert.deepEqual((await readChapter(page,hold(5))).convergence,midpoint6.convergence,"reverse scroll restores five converging radii and the pulse");
    assert.deepEqual((await readChapter(page,chapter6Entry)).convergence,entry.convergence,"reverse scroll restores all five completed orbits");
    checkRings(await readChapter(page,hold(0)),1);
    await readChapter(page,hold(5));
    await page.locator("[data-arc-actions]").getByRole("link",{name:"Project inquiry"}).click();
    await page.waitForURL("**/studio/contact?service=launch-rescue");
    assert.equal(await page.locator("select#service").inputValue(),"launch-rescue");
    assert.deepEqual(errors,[]);
    console.log(`${size.join("×")} completed orbits 1/2/3/4/5, chapter 6 visible orbits 5→5→1, centred and reversible with continuous handoff`);
    await page.close();
  }

  if(narrowBaseline) for(const size of narrowSizes){
    const before=await newPage(size,narrowBaseline);
    const after=await newPage(size);
    for(const progress of [0,.07,.14,.242,.31,.414,.586,.758,.93,1,.5,.07]){
      const base=await readChapter(before,progress);
      const refined=await readChapter(after,progress);
      assert.deepEqual(refined,base,`${size.join("×")} mobile/tablet parity at ${progress}`);
    }
    console.log(`${size.join("×")} mobile/tablet geometry, type, motion, signal and actions match baseline`);
    await before.close();
    await after.close();
  }
} finally { await browser.close(); }
