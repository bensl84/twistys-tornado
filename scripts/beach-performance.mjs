// Local-only 2x touch viewport benchmark. Run scripts/beach-preview.mjs first.
// Exercise the real generated previews and live RAF, separate from clock-stepped tests.
import {chromium} from 'playwright';
import {writeFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import assert from 'node:assert/strict';
const browser=await chromium.launch({executablePath:process.env.BROWSER_EXECUTABLE});
const samples=[],errors=[],network=[];
try {
  for(const [width,height,file] of [[390,844,'index.html'],[1024,768,'Powers.html']]){
    const page=await browser.newPage({hasTouch:true,deviceScaleFactor:2,offline:true,viewport:{width,height}});
    page.on('pageerror',e=>errors.push(String(e)));
    page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(-400));});
    await page.route('**/*',r=>{
      if(r.request().url().startsWith('file:'))return r.continue();
      network.push(r.request().url());return r.abort();
    });
    await page.goto(pathToFileURL(resolve('../Preview-Beach',file)).href+'?quality=fixed');
    await page.locator('[data-color=blue]').tap({force:true});
    await page.waitForFunction(()=>__app.G.tick>5);
    assert.deepEqual(await page.evaluate(()=>[__app.G.theme,__app.G.skin]),['beach',file==='Powers.html'?'Fire':'Classic']);
    await page.touchscreen.tap(width/2,height*.28);
    for(const phase of ['water','F5']){
      await page.evaluate(phase=>{
        const g=__app.G;
        g.pos.x=22;g.pos.z=phase==='water'?14:24;
        g.speed=g.vel.x=g.vel.z=0;
        if(phase==='F5'){g.power=24;TornadoGame.checkTierUps(g);}
      },phase);
      await page.waitForFunction(phase=>phase==='water'?__app.G.water===1:__app.G.sisters?.scale>.15,phase,{timeout:6000});
      const sample=await page.evaluate(()=>new Promise(resolve=>{
        const intervals=[],APP=__app, start=performance.now(), frame=APP.R.renderer.info.render.frame;
        let last=start,orbits=0,calls=0;
        requestAnimationFrame(function next(now){
          if(APP.G.sisters)orbits++;
          calls=Math.max(calls,APP.R.renderer.info.render.calls);
          intervals.push(now-last);last=now;
          if(now-start<5200)return requestAnimationFrame(next);
          intervals.shift();intervals.sort((a,b)=>a-b);
          const fps=1000*intervals.length/intervals.reduce((s,x)=>s+x,0);
          resolve({fps:+fps.toFixed(2),p99:+intervals[Math.floor(intervals.length*.99)].toFixed(2),
            samples:intervals.length,renders:APP.R.renderer.info.render.frame-frame,orbits,calls,
            dpr:APP.R.renderer.getPixelRatio(),lost:APP.R.renderer.getContext().isContextLost()});
        });
      }));
      const result={width,height,phase,...sample};
      samples.push(result);console.log(JSON.stringify(result));
    }
    await page.close();
  }
} finally {
  await browser.close();
  if(process.argv[2])writeFileSync(process.argv[2],JSON.stringify({samples,errors,network},null,2)+'\n');
}
assert.deepEqual(errors,[]);assert.deepEqual(network,[]);
for(const s of samples) {
  assert.ok(s.fps>=50 && s.p99<33 && !s.lost && s.renders>=s.samples*.95 && s.dpr===2, JSON.stringify(s));
  if(s.phase==='F5')assert.ok(s.orbits>s.samples/2 && s.orbits<s.samples);
}
