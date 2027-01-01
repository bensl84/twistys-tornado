import test from 'node:test';
import assert from 'node:assert/strict';
import {chromium} from 'playwright';

test('Rush, daily bonus, pause, replay and skin persistence on touch screens', {timeout:120000}, async()=>{
  const browser=await chromium.launch(process.env.BROWSER_EXECUTABLE?{executablePath:process.env.BROWSER_EXECUTABLE}:{args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
  try {
    const page=await browser.newPage({hasTouch:true,offline:true,viewport:{width:390,height:844}});
    const errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
    await page.addInitScript(()=>{
      let t=0, id=0;
      const frames=new Map();
      Object.defineProperty(performance,'now',{value:()=>t});
      window.requestAnimationFrame=fn=>{frames.set(++id,fn);return id;};
      window.cancelAnimationFrame=id=>frames.delete(id);
      window.advance=ms=>{t+=ms;const pending=[...frames.values()];frames.clear();pending.forEach(fn=>fn(t));};
    });
    const shot=async name=>{if(process.env.RUSH_SHOTS)await page.screenshot({path:process.env.RUSH_SHOTS+'/'+name+'.jpg'});};
    const tap=sel=>page.locator(sel).tap({force:true,timeout:4000});
    await page.goto(new URL('../index.html',import.meta.url).href);
    assert.deepEqual(errors,[]);
    await tap('#rush-pick');
    await shot('menu');
    await tap('#skins-open');
    assert.equal(await page.locator('#skin-picker button:disabled').count(),5);
    await shot('skins');
    await tap('#skin-picker header button');
    await tap('[data-color=blue]');
    await page.evaluate(()=>advance(1000));
    assert.equal(await page.evaluate(()=>__app.G.levelT),1);
    await tap('#web-pause');
    await page.evaluate(()=>advance(40000));
    assert.equal(await page.evaluate(()=>__app.G.levelT),1);
    await tap('#resume-game');
    await page.touchscreen.tap(200,510);
    await page.evaluate(()=>{
      const G=__app.G;
      for(const leaf of G.objs.filter(o=>o.type.id==='leaf').slice(0,25))TornadoGame.finishAbsorb(G,leaf);
      advance(50);
    });
    assert.equal(await page.evaluate(()=>__app.G.levelLimit),68);
    await shot('chain');
    await page.evaluate(()=>advance(68000));
    assert.equal(await page.locator('#rush-results').isVisible(),true);
    await shot('result');
    assert.match(await page.locator('#rush-equip').textContent(),/Electric/);
    await tap('#rush-equip');
    await tap('#rush-again');
    assert.equal(await page.evaluate(()=>__app.G.skin),'Electric');
    assert.deepEqual(await page.evaluate(()=>[__app.G.hits,__app.G.levelT,__app.G.points,__app.G.levelLimit]),[0,0,0,60]);
    await page.evaluate(()=>advance(60000));
    assert.match(await page.locator('#rush-record').textContent(),/790/);
    await tap('#rush-home');
    await page.waitForSelector('#start',{state:'visible'});
    await page.setViewportSize({width:667,height:375});
    await tap('#skins-open');
    await tap('#skin-picker section button:nth-child(3)');
    await page.reload();
    assert.match(await page.locator('#skins-open').textContent(),/Electric/);
    await shot('landscape');
    await tap('[data-color=blue]');
    await page.evaluate(()=>advance(33));
    assert.equal(await page.evaluate(()=>!!__app.G.rush),false);
    await shot('electric');
    assert.deepEqual(errors,[]);
  }finally{await browser.close();}
});
