import test from 'node:test';
import assert from 'node:assert/strict';
import {chromium} from 'playwright';

test('one-finger Beach City crossing, return, pier, cruise ship, space and Rush', {timeout:240000}, async()=>{
  const browser=await chromium.launch(process.env.BROWSER_EXECUTABLE?{executablePath:process.env.BROWSER_EXECUTABLE}:{args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
  try {
    for(const [width,height] of [[390,844],[1024,768]]) {
      const page=await browser.newPage({offline:true,hasTouch:true,viewport:{width,height}});
      const errors=[];
      page.on('pageerror',e=>{errors.push(e.message); console.error(e);});
      page.on('console',m=>{if(m.type()==='error'){errors.push(m.text()); console.error(m.text().slice(-750));}});
      await page.addInitScript(()=>{
        let t=0,id=0;
        const pending=new Map();
        Object.defineProperty(performance,'now',{value:()=>t});
        window.requestAnimationFrame=f=>{pending.set(++id,f);return id;};
        window.cancelAnimationFrame=i=>pending.delete(i);
        window.step=(n=1,ms=50)=>{while(n-->0){t+=ms;const fs=[...pending.values()];pending.clear();for(const f of fs)f(t);}};
      });
      const tap=s=>page.locator(s).tap({force:true,timeout:4500});
      const shot=async name=>{if(process.env.BEACH_SHOTS)await page.screenshot({path:process.env.BEACH_SHOTS+'/'+width+'-'+name+'.jpg',quality:91});};
      const url=new URL('../index.html',import.meta.url).href;
      const choose=async rush=>{
        await tap('#world-book');
        await tap('.book-worlds button:nth-child(8)');
        await tap('.book-choose');
        await page.waitForFunction(()=>document.querySelector('#world-choice').textContent.includes('Beach'),null,{polling:50,timeout:3000});
        if(rush) await tap('#rush-pick');
        await tap('[data-color=blue]');
        await page.evaluate(()=>step(2));
        assert.deepEqual(errors,[]);
        assert.equal(await page.evaluate(()=>__app.G.theme),'beach');
      };
      await page.goto(url);
      await choose(false);
      await shot('sand');
      const cdp=await page.context().newCDPSession(page);
      const finger=(type,h)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:h?[{x:width/2,y:height*h}]:[]});
      await finger('touchStart',.24);
      await page.evaluate(()=>step(23));
      console.log(width,await page.evaluate(()=>[__app.G.pos,__app.G.water,__app.G.levelT,__app.G.hits]));
      await shot('spout');
      assert.equal(await page.evaluate(()=>__app.G.wet),true);
      for(let i=0;i<15;i++) {
        await finger('touchMove',.78+i*.014);
        if(await page.evaluate(()=>{step(4);return __app.G.flood>0;})) break;
      }
      await page.evaluate(()=>step(9));
      await shot('flood');
      assert.ok(await page.evaluate(()=>__app.G.flood>0));
      await finger('touchEnd');
      // Stage the camera and power for late-game shots. The actual wheel and
      // cruise ship are captured by the normal interaction loop.
      await page.evaluate(()=>{
        const g=__app.G;
        window.stageAt=(x,z,power)=>{
          g.power=power; TornadoGame.checkTierUps(g);
          g.pos.x=g.focus.x=x;g.pos.z=g.focus.z=z;g.vel.x=g.vel.z=0;
          g.camDist=g.camDistTarget=TornadoGame.TUNING.CAM_DIST0+power*TornadoGame.TUNING.CAM_DIST_K;
          step(4);
        };
        stageAt(3,4,6.5);
      });
      await shot('pier');
      await page.evaluate(()=>stageAt(8,-18,20));
      await page.evaluate(()=>step(14));
      assert.equal(await page.evaluate(()=>__app.G.objs.find(o=>o.type.id==='wheel').state),1);
      await shot('wheel');
      await page.evaluate(()=>{step(45);stageAt(22,-56,25);step(36);});
      await page.evaluate(()=>step(10,500));
      assert.equal(await page.evaluate(()=>__app.G.stage),'solar');
      await shot('space');
      // Play all remaining clock handoffs and verify a bonus-world replay
      // doesn't unlock an earned campaign town or steal an existing best.
      await page.evaluate(()=>{
        const T=__TUNING;
        T.FINALE_ZOOM_S=T.FINALE_DARK_S=T.FINALE_FLASH_S=.01;
        for(const id of ['solar','galaxy','universe']) {
          if(__app.G.stage!==id) throw Error('Skipped '+id);
          step(1,220000);
          step(1,6000);
          step(6);
        }
      });
      assert.deepEqual(await page.evaluate(()=>[__app.G.theme,__app.resultsOpen,localStorage.getItem('twisty-loop-v1')]),['beach',true,null]);
      await tap('#play-again');
      await page.evaluate(()=>step());
      assert.equal(await page.evaluate(()=>__app.G.theme),'beach');
      await page.reload();
      await choose(true);
      await page.evaluate(()=>step(1,61000));
      await tap('#rush-again');
      assert.deepEqual(await page.evaluate(()=>[__app.G.theme,__app.G.levelT,__app.G.levelLimit]),['beach',0,60]);
      assert.deepEqual(errors,[]);
      await page.close();
    }
  } finally {await browser.close();}
});
