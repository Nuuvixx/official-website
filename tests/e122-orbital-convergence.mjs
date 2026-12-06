// Run against a production build. Inspect actual SVG paths, stroke progress and shared page handoffs.
import assert from "node:assert/strict";
import { chromium } from "playwright";

const origin = process.env.NUUVIXX_TEST_ORIGIN || "http://127.0.0.1:3002";
const browser = await chromium.launch({ executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE });
const viewports = [[1280, 640], [1440, 900], [1920, 1080]];
const hold = i => .07 + .172 * i;
const close = (a, b, tolerance = 1) => Math.abs(a-b) <= tolerance;
const join = (a, b) => assert.ok(Math.hypot(a.x-b.x,a.y-b.y) <= 2, `continuous signal at ${JSON.stringify([a,b])}`);

function pose(page, phase) {
  return page.evaluate(async phase => {
    const core = document.querySelector("#system");
    const stage = core.querySelector("[data-core-stage]");
    const box = core.getBoundingClientRect();
    const height = stage.clientHeight, width = stage.clientWidth;
    const top = box.top + scrollY;
    const inset = parseFloat(getComputedStyle(stage).top) || 0;
    const span = box.height - height;
    if (phase !== null) {
      const target = phase === "studio" ? top + box.height - innerHeight * .62 + 3 : top - inset + phase * span;
      scrollTo({ top: target, behavior: "instant" });
    }
    for (let i=0; i<3; i++) await new Promise(requestAnimationFrame);
    const segment = name => {
      const group = document.querySelector(`[data-piece="${name}"]`);
      const path = group.children[1];
      const length = path.getTotalLength();
      const point = distance => {
        const {x,y} = path.getPointAtLength(distance).matrixTransform(path.getScreenCTM());
        return {x,y};
      };
      const shape = path.getBBox();
      return {
        d: path.getAttribute("d"), start: point(0), end: point(length), length,
        x: shape.x + shape.width / 2, y: shape.y + shape.height / 2,
        rx: shape.width / 2, ry: shape.height / 2,
        lit: group.hasAttribute("data-drawn") && getComputedStyle(path).visibility === "visible",
        draw: group.hasAttribute("data-drawn") ? 1 - parseFloat(path.style.strokeDashoffset) : 0,
      };
    };
    const platform=stage.querySelector("[data-arc-platform]").getBoundingClientRect();
    const stageRect=stage.getBoundingClientRect();
    return {
      phase, width, height, overflow:document.documentElement.scrollWidth-innerWidth,
      platformFits:platform.top >= stageRect.top - 1 && platform.bottom <= stageRect.bottom + 1,
      platformCenter:platform.left + platform.width/2 - stageRect.left,
      beamHidden:getComputedStyle(core.querySelector("[data-arc-track]")).display === "none",
      head:core.querySelector("[data-signal-head]").hasAttribute("data-on"),
      rings:[0,1,2,3,4].map(i=>segment(`orbit-${i}`)),
      bridges:[0,1,2,3].map(i=>segment(`orbit-join-${i}`)),
      entry:segment("core-in"), exit:segment("core-out"), tower:segment("hero"), drop:segment("drop"),
    };
  },phase);
}

const lit = state => state.rings.filter(ring => ring.lit);
const complete = state => lit(state).filter(ring => close(ring.draw,1,.001)).length;
const radii = state => state.rings.map(({rx})=>rx);

try {
  for (const [width,height] of viewports) {
    const page=await browser.newPage({viewport:{width,height}});
    const errors=[];
    page.on("pageerror",error=>errors.push(error.message));
    await page.goto(origin,{waitUntil:"networkidle"});
    await page.waitForSelector("#system[data-arc-orbits]",{state:"attached"});

    const entry = await pose(page,-.04);
    join(entry.tower.end,entry.entry.start);
    for (let i=0;i<5;i++){
      const half=await pose(page,hold(i)-.045);
      assert.equal(complete(half),i);
      assert.equal(lit(half).length,i+1);
      assert.ok(half.rings[i].draw>0 && half.rings[i].draw<1 && half.head);
      const state=await pose(page,hold(i)+.006);
      assert.equal(lit(state).length,i+1);
      assert.equal(complete(state),i+1);
      assert.equal(state.exit.draw,0);
      assert.ok(state.beamHidden && state.platformFits && close(state.platformCenter,width/2));
      assert.ok(state.rings.every(ring=>close(ring.x,width/2) && close(ring.y,state.height*.88) && ring.length>250));
      assert.equal(state.overflow,0);
      join(state.entry.end,state.rings[0].start);
      if(i>0) {
        join(state.rings[i-1].end,state.bridges[i-1].start);
        join(state.bridges[i-1].end,state.rings[i].start);
      }
    }

    const start=await pose(page,.865);
    assert.equal(complete(start),5);
    const initial=radii(start);
    assert.ok(initial.slice(1).every((rx,i)=>rx<initial[i]),"five decreasing concentric radii");
    const mid=await pose(page,.925);
    assert.equal(complete(mid),5);
    assert.equal(mid.exit.draw,0);
    const middle=radii(mid);
    assert.ok(middle.slice(1).every((rx,i)=>rx<middle[i]),"five distinct radii at the middle of convergence");
    const end=await pose(page,.99);
    assert.equal(complete(end),1);
    assert.equal(lit(end).length,1);
    assert.ok(end.bridges.every(bridge=>!bridge.lit),"no bridge residue at coincidence");
    const settled = end.rings[0].rx;
    assert.ok(radii(end).every(rx=>close(rx,settled,.01)),"all geometry reaches a shared final radius");
    assert.ok(middle.every((rx,i)=>Math.abs(rx-settled)<Math.abs(initial[i]-settled) && rx!==initial[i]),
      "all five radii physically move toward the final radius");
    assert.ok(end.exit.draw>0);
    const ring=lit(end)[0];
    const offsetY=end.exit.start.y-ring.start.y;
    assert.ok(close(end.exit.start.x,width/2) && close(offsetY,ring.ry*(1+Math.sin(132*Math.PI/180))),
      "the outgoing beam starts at the lower edge of the final ring");

    const reverse=await pose(page,.925);
    assert.deepEqual(reverse.rings.map(r=>r.d),mid.rings.map(r=>r.d));
    assert.equal(reverse.exit.draw,0);
    const rewind=await pose(page,hold(2)+.006);
    assert.equal(complete(rewind),3);
    const next=await pose(page,"studio");
    assert.equal(next.exit.draw,1);
    join(next.exit.end,next.drop.start);
    await page.locator("footer").scrollIntoViewIfNeeded();
    await page.waitForFunction(()=>document.querySelector("[data-signal]").dataset.segment==="settled");

    await page.emulateMedia({reducedMotion:"reduce"});
    await page.waitForSelector("#system[data-arc-mode=static]",{state:"attached"});
    const still=await pose(page,null);
    assert.equal(complete(still),1);
    assert.equal(still.exit.draw,1);
    assert.ok(still.beamHidden&&!still.head);
    assert.deepEqual(errors,[]);
    await page.close();
    console.log(`${width}×${height}: 1→2→3→4→5 rings, five radii converge to one, handoffs and reverse verified`);
    if (width === 1440) console.log("Measured radii (px)", initial.map(Math.round), "→", middle.map(Math.round), "→", Math.round(settled));
  }
} finally { await browser.close(); }
