import assert from "node:assert/strict";
import { chromium } from "playwright";

const origin = process.env.NUUVIXX_TEST_ORIGIN || "http://127.0.0.1:3002";
const baseline = process.env.NUUVIXX_BASELINE_ORIGIN;
const compositionBaseline = process.env.NUUVIXX_COMPOSITION_BASELINE_ORIGIN;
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
    const pathPoint = (path, length) => path.getPointAtLength(length).matrixTransform(path.getScreenCTM());
    const path = name => root.querySelector(`[data-piece="${name}"] path:last-child`);
    const endpoints = name => {
      const line = path(name);
      return [pathPoint(line,0),pathPoint(line,line.getTotalLength())].map(p=>({x:p.x,y:p.y}));
    };
    const stageBox = box(stage);
    const rail = path("arc");
    const length = rail.getTotalLength();
    const marks = [...root.querySelectorAll("[data-arc-milestone]")]
      .filter(el => box(el).width > 0);
    const circleCentre = circle => {
      const p = new DOMPoint(circle.cx.baseVal.value,circle.cy.baseVal.value);
      const {x,y} = p.matrixTransform(circle.getScreenCTM());
      return {x,y};
    };
    const marksOnRail = marks.map(mark => {
      const dot = mark.lastElementChild;
      const centre = circleCentre(dot);
      const halo = mark.querySelector("[data-arc-milestone-halo]");
      // Locate the marker independently by walking the rendered path, which is monotonic in x.
      let low = 0, high = length;
      for (let iteration = 0; iteration < 26; iteration++) {
        const middle = (low + high)/2;
        if (pathPoint(rail,middle).x < centre.x) low = middle;
        else high = middle;
      }
      const at = (low + high)/2;
      const actual = pathPoint(rail,at);
      return {
        id: mark.dataset.arcMilestone, lit: mark.hasAttribute("data-lit"), centre,
        diameter: box(dot).width, halo: halo && circleCentre(halo), haloWidth: halo && box(halo).width,
        along: at/length, alignment: Math.hypot(actual.x-centre.x,actual.y-centre.y),
      };
    });
    const pieces = ["core-in","arc","core-out"].map(path);
    const draw = pieces.map(line => 1 - Number(line.style.strokeDashoffset));
    const head = root.querySelector("[data-core-signal-path] [data-signal-head][data-on]");
    const pulse = head?.getScreenCTM();
    const activePiece = draw.findIndex(value => value<1);
    const expectedPulse = activePiece<0 ? null : pathPoint(pieces[activePiece],pieces[activePiece].getTotalLength()*draw[activePiece]);
    const margin = [], outletY = [], tangents = [];
    if (marks.length) {
      const [inlet,,outlet] = pieces;
      for (let at=0; at<inlet.getTotalLength(); at+=4) {
        const p = pathPoint(inlet,at);
        const y = (p.y-stageBox.top)/stageBox.height;
        if (y>=.34 && y<=.58) margin.push(p.x);
      }
      for (const fraction of [0,.25,.5,.75,1]) outletY.push(pathPoint(outlet,outlet.getTotalLength()*fraction).y);
      for (let i=1; i<pieces.length; i++) {
        const before = pieces[i-1], after = pieces[i];
        const end = before.getTotalLength();
        const a = pathPoint(before,end-1), b = pathPoint(before,end);
        const c = pathPoint(after,0), d = pathPoint(after,1);
        tangents.push(((b.x-a.x)*(d.x-c.x) + (b.y-a.y)*(d.y-c.y)) /
          (Math.hypot(b.x-a.x,b.y-a.y)*Math.hypot(d.x-c.x,d.y-c.y)));
      }
    }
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
    const signalHits = ["core-in","arc","core-out"].flatMap(name=>{
      const p=path(name);
      for(let length=0;length<p.getTotalLength();length+=4){
        const t=pathPoint(p,length);
        if(lines.some(r=>t.x>r.left&&t.x<r.right&&t.y>r.top&&t.y<r.bottom)) return [name];
      }
      return [];
    });
    return {
      active: root.dataset.chapter, inset, span, stage:stageBox, caption, art, platform:box(platform), rim:box(platform.querySelector("ellipse:last-child")), controls,
      arcs: ["core-in","arc","core-out"].map(endpoints), track:track.getAttribute("d"), signalHits,
      signal: marks.length ? {
        marks: marksOnRail, draw, pulse: pulse && {x:pulse.e,y:pulse.f},
        expectedPulse: expectedPulse && {x:expectedPulse.x,y:expectedPulse.y},
        marginX: Math.max(...margin), outletY, tangents,
        halos: root.querySelectorAll("[data-arc-milestone-halo]").length,
        orbits: root.querySelectorAll("[data-piece*='orbit']").length,
        trackMatchesRail: track.getAttribute("d") === rail.getAttribute("d"),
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
const approvedLayout = ({active,inset,span,stage,caption,art,controls}) => ({active,inset,span,stage,caption,art,controls});

function checkMilestones(state, lit) {
  const {marks, draw, pulse, expectedPulse, halos, orbits, trackMatchesRail} = state.signal;
  assert.deepEqual(marks.map(m => m.id), ["interface","integrations","access","data","delivery","release"]);
  assert.deepEqual(marks.map(m => m.lit), marks.map((_,i) => i<lit), "activation follows chapter order");
  assert.equal(orbits,0);
  assert.equal(halos,1);
  assert.ok(trackMatchesRail);
  assert.ok(marks.every(m => m.alignment<.05), "each dot centre lies on the rendered rail");
  assert.ok(state.signal.tangents.every(cosine => cosine>.98),"the three SVG stretches share tangents");
  const final = marks.at(-1);
  assert.ok(marks.slice(0,5).every(m => close(m.diameter,marks[0].diameter,.01) && m.halo === null));
  assert.ok(close(final.diameter/marks[0].diameter,1.7,.01) &&
    Math.hypot(final.centre.x-final.halo.x,final.centre.y-final.halo.y)<.05);
  assert.ok(joined(final.centre,state.arcs[2][0]), "exit starts through the centre of the final dot");
  assert.ok(marks.slice(1).every((m,i) => close(m.centre.x-marks[i].centre.x,marks[1].centre.x-marks[0].centre.x,.05)));
  assert.ok(marks.every(m => m.lit ? draw[1]>=m.along-.0001 : draw[1]<m.along), "the trace activates each dot as it arrives");
  assert.ok(pulse && expectedPulse && joined(pulse,expectedPulse),"one pulse follows the drawn SVG stroke");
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
    const approved=compositionBaseline && await newPage(size,compositionBaseline);
    for(let i=0;i<6;i++){
      const state=await readChapter(page,hold(i));
      const {art,caption,stage,platform,controls,arcs}=state;
      const picture=art[i].box;
      const text=caption[i].box;
      assert.equal(state.active,art[i].id);
      assert.ok(art[i].decoded && within(picture,stage), `${size} ${art[i].id} artwork fits`);
      assert.ok(text.right<picture.left && Math.abs(midpoint(text)[1]-midpoint(picture)[1])<(i===5 ? 40 : 8),`${size} aligned split composition`);
      assert.equal(platform.width,0,"desktop circular platform is absent");
      assert.equal(state.rim.width,0,"desktop rim is absent");
      assert.ok(close(art[i].anchor,midpoint(picture)[0],picture.width*.02), `${size} perspective artwork keeps its anchor`);
      if (approved) assert.deepEqual(approvedLayout(state),approvedLayout(await readChapter(approved,hold(i))),"approved desktop composition is unchanged");
      for(let k=0;k<6;k++){
        if(k<i) assert.ok(art[k].box.right<=stage.left+1,"previous artwork leaves left edge");
        if(k>i) assert.ok(art[k].box.left>=stage.right-1,"next artwork stays beyond right edge");
      }
      assert.equal(state.overflow,0);
      assert.deepEqual(state.signalHits,[]);
      assert.ok(joined(arcs[0][1],arcs[1][0]) && joined(arcs[1][1],arcs[2][0]));
      checkMilestones(state,i+1);
      assert.ok(state.signal.marginX < text.left-4,"incoming beam descends outside the text");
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
    const beforeFinal=await readChapter(page,hold(5)-.01);
    checkMilestones(beforeFinal,5);
    const final=await readChapter(page,hold(5));
    const departing=await readChapter(page,hold(5)+.04);
    checkMilestones(departing,6);
    assert.ok(departing.signal.marks.at(-1).haloWidth>final.signal.marks.at(-1).haloWidth);
    assert.ok(departing.signal.outletY.slice(1).every((y,i) => y>departing.signal.outletY[i]));
    assert.ok(departing.signal.draw[2]>0,"signal continues down into Studio");
    assert.deepEqual((await readChapter(page,hold(5))).signal,final.signal,"reverse scrolling rewinds the halo swell");
    assert.deepEqual((await readChapter(page,hold(5)-.01)).signal,beforeFinal.signal,"reverse scrolling deactivates the final milestone");
    const reverse=await readChapter(page,.5);
    assert.deepEqual(reverse.art.map(a=>a.transform),forward.art.map(a=>a.transform));
    assert.deepEqual(reverse.signal,forward.signal,"reverse scrolling restores milestone and pulse state");
    if (size[0]===1440) {
      await page.setViewportSize({width:1600,height:size[1]});
      checkMilestones(await readChapter(page,hold(3)),4);
      await page.setViewportSize({width:size[0],height:size[1]});
    }
    if(comparison){
      const now=(await readChapter(page,hold(0))).art[0].width;
      const old=(await readChapter(comparison,hold(0))).art[0].width;
      assert.ok(now>old,`${size} increases illustration size`);
      console.log(`${size.join("×")} artwork ${old}→${now}px (+${Math.round((now/old-1)*100)}% width)`);
      await comparison.close();
    }
    await readChapter(page,hold(5));
    await page.locator("[data-arc-actions]").getByRole("link",{name:"Project inquiry"}).click();
    await page.waitForURL("**/studio/contact?service=launch-rescue");
    assert.equal(await page.locator("select#service").inputValue(),"launch-rescue");
    assert.deepEqual(errors,[]);
    if (approved) await approved.close();
    console.log(`${size.join("×")} six milestones aligned on the stroke, reversible and connected to the outlet`);
    await page.close();
  }

  const narrowBaseline = compositionBaseline || baseline;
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
