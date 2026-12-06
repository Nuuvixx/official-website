import assert from "node:assert/strict";
import { chromium } from "playwright";

const origin = process.env.NUUVIXX_TEST_ORIGIN || "http://127.0.0.1:3002";
const baseline = process.env.NUUVIXX_BASELINE_ORIGIN;
const narrowBaseline = process.env.NUUVIXX_NARROW_BASELINE_ORIGIN || baseline;
const browser = await chromium.launch({ executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE });
const desktopSizes = [[1200,768], [1280,640], [1440,900], [1920,1080], [2560,1440]];
const narrowSizes = [[320,580], [390,844], [768,1024], [1024,768]];
const hold = i => .07 + .172 * i;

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
    const endpoints = name => {
      const line = path(name);
      return [pathPoint(line,0),pathPoint(line,line.getTotalLength())].map(p=>({x:p.x,y:p.y}));
    };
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
    const pieces = desktop && path("arc-orbit") ? ["core-in","arc","arc-orbit","core-out"] : ["core-in","arc","core-out"];
    const signalHits = pieces.flatMap(name=>{
      const p=path(name);
      for(let length=0;length<p.getTotalLength();length+=4){
        const t=pathPoint(p,length);
        if(lines.some(r=>t.x>r.left&&t.x<r.right&&t.y>r.top&&t.y<r.bottom)) return [name];
      }
      return [];
    });
    return {
      active: root.dataset.chapter, inset, span, stage:stageBox, caption, art, platform:box(platform), rim:box(rim), controls,
      arcs: pieces.map(endpoints), track:track.getAttribute("d"), signalHits,
      convergence: desktop && path("arc-orbit") ? {
        rings: [...platform.querySelectorAll("ellipse[stroke], g[stroke] ellipse")].filter(el => el.getBoundingClientRect().width).length,
        beats: [...root.querySelectorAll("[data-arc-beat]")].map(el => ({
          id: el.dataset.arcBeat, lit: el.hasAttribute("data-lit"), x: el.getBoundingClientRect().left,
        })),
        draw: pieces.map(name => 1 - Number(path(name).style.strokeDashoffset)),
        sweepOpacity: Number(path("arc-orbit").parentElement.style.opacity),
        head: root.querySelector("[data-core-signal-path] [data-signal-head]").getAttribute("transform"),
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
      assert.ok(close(midpoint(platform)[0],art[i].anchor,1) &&
        close(midpoint(platform)[0],midpoint(picture)[0],picture.width*.02), `${size} platform aligns beneath the perspective artwork`);
      floor??=platform;
      assert.deepEqual(platform,floor,"platform stays fixed across chapters");
      for(let k=0;k<6;k++){
        if(k<i) assert.ok(art[k].box.right<=stage.left+1,"previous artwork leaves left edge");
        if(k>i) assert.ok(art[k].box.left>=stage.right-1,"next artwork stays beyond right edge");
      }
      assert.equal(state.overflow,0);
      assert.deepEqual(state.signalHits,[]);
      assert.ok(arcs.slice(1).every((arc,j) => joined(arcs[j][1],arc[0])), "signal pieces join");
      assert.equal(state.convergence.rings,1);
      assert.ok(joined(arcs[2][0], {x: midpoint(state.rim)[0], y: state.rim.top}));
      assert.ok(joined(arcs[2][1], {x: state.rim.right, y: midpoint(state.rim)[1]}));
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
    for (let i=0; i<5; i++) {
      const { art, convergence } = await readChapter(page,hold(i)+.001);
      assert.deepEqual(convergence.beats.map(beat => beat.id), art.slice(0,5).map(chapter => chapter.id));
      assert.deepEqual(convergence.beats.map(beat => beat.lit), Array.from({length:5},(_,j) => j<=i));
      assert.ok(convergence.beats.slice(1).every((beat,j) => beat.x > convergence.beats[j].x));
    }
    const sweep = (await readChapter(page,.85)).convergence;
    assert.equal(sweep.draw[1],1,"rail finishes before the orbit");
    assert.ok(sweep.draw[2] > 0 && sweep.draw[2] < 1,"orbit traces the rim");
    assert.equal(sweep.draw[3],0,"handoff waits for the orbit");
    const handoff = (await readChapter(page,.98)).convergence;
    assert.equal(handoff.draw[2],1);
    assert.ok(handoff.draw[3] > 0 && handoff.sweepOpacity < sweep.sweepOpacity);
    assert.deepEqual((await readChapter(page,.85)).convergence,sweep,"reverse scroll restores the sweep and head");
    await readChapter(page,hold(5));
    await page.locator("[data-arc-actions]").getByRole("link",{name:"Project inquiry"}).click();
    await page.waitForURL("**/studio/contact?service=launch-rescue");
    assert.equal(await page.locator("select#service").inputValue(),"launch-rescue");
    assert.deepEqual(errors,[]);
    console.log(`${size.join("×")} single centered rim, five beats, orbit and handoff passed`);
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
