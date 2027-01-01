import test from 'node:test';
import assert from 'node:assert/strict';
import {chromium} from 'playwright';

test('one-finger Beach City crossing, return, pier, cruise ship, space and Rush', {timeout:240000}, async()=>{
  const browser=await chromium.launch(process.env.BROWSER_EXECUTABLE?{executablePath:process.env.BROWSER_EXECUTABLE}:{args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
  try {
    for(const [width,height] of [[390,844],[1024,768],[320,568],[568,320]]) {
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
      await page.evaluate(()=>step(15,500));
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
      await shot('results');
      assert.match(await page.locator('#next-world').textContent(),/Next · |Collection complete/);
      assert.equal(await page.locator('#play-again').textContent(),'Replay Beach City');
      assert.match(await page.locator('#beach-campaign').textContent(),/Farm city.*unlock/i);
      assert.ok(await page.evaluate(()=>['play-again','results-home','beach-campaign'].every(id=>{
        const el=document.getElementById(id),r=el.getBoundingClientRect();
        return r.height>=44 && r.left>=0 && r.right<=innerWidth && r.bottom<=innerHeight &&
          el.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));
      })));
      const farm=width===320||width===1024;
      await tap(farm?'#beach-campaign':'#play-again');
      await page.evaluate(()=>step(3));
      assert.deepEqual(await page.evaluate(()=>[__app.G.theme,__app.resultsOpen,__app.unlocked,__app.G.tick>0]),[farm?null:'beach',false,0,true]);
      await page.reload();
      await choose(true);
      await page.evaluate(()=>step(1,61000));
      await shot('rush-results');
      assert.match(await page.locator('#rush-again').textContent(),/Replay Beach/);
      await tap('#rush-again');
      assert.deepEqual(await page.evaluate(()=>[__app.G.theme,__app.G.levelT,__app.G.levelLimit]),['beach',0,60]);
      assert.deepEqual(errors,[]);
      await page.close();
    }
  } finally {await browser.close();}
});

test('1.2 saves, five real skin buttons, F5 return and unchanged original records', {timeout:180000}, async()=>{
  const browser=await chromium.launch(process.env.BROWSER_EXECUTABLE?{executablePath:process.env.BROWSER_EXECUTABLE}:{args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
  try {
    const page=await browser.newPage({offline:true,hasTouch:true,viewport:{width:390,height:844}});
    const errors=[];
    page.on('pageerror',e=>errors.push(String(e)));
    page.on('console',m=>{if(m.type()==='error') errors.push(m.text().slice(-400));});
    const tap=s=>page.locator(s).tap({force:true,timeout:4000});
    const shot=async name=>{if(process.env.BEACH_SHOTS) await page.screenshot({path:process.env.BEACH_SHOTS+'/390-'+name+'.jpg',quality:91});};
    await page.addInitScript(()=>{
      let t=0,id=0;
      const pending=new Map();
      Object.defineProperty(performance,'now',{value:()=>t});
      window.requestAnimationFrame=f=>{pending.set(++id,f);return id;};
      window.cancelAnimationFrame=i=>pending.delete(i);
      window.step=(n=1,ms=50)=>{while(n-->0){t+=ms;const fs=[...pending.values()];pending.clear();for(const f of fs)f(t);}};
      if(!localStorage.getItem('twisty-loop-v1')) {
        const skins={buildings:100,planets:100,combo:25,selected:'Gold',wins:[null,'animals','dinos','candy','snow','castle','all']};
        localStorage.setItem('twisty-loop-v1','6');
        localStorage.setItem('twisty-skins-v1',JSON.stringify(skins));
        localStorage.setItem('twisty-best-v1','{"normal":{"town":12,"run":155}}');
        localStorage.setItem('twisty-rush-v1','[817,0,0,0,0,0,1630]');
        const legacyBook=Array.from({length:8},()=>({}));
        legacyBook[0].leaf=4;
        legacyBook[7]={moon:1,g_reddwarf:2};
        localStorage.setItem('twisty-book-v1',JSON.stringify(legacyBook));
      }
    });
    await page.goto(new URL('../index.html',import.meta.url).href);
    assert.match(await page.locator('#skins-open').textContent(),/Gold/);
    for(const [index,skin] of ['Fire','Electric','Ice','Gold','Galaxy'].entries()) {
      if(index)await page.reload();
      await tap('#skins-open');
      assert.equal(await page.locator('#skin-picker button:disabled').count(),0);
      await tap('#skin-picker section button:nth-child('+(index+2)+')');
      await tap('#world-book');await tap('.book-worlds button:nth-child(8)');await tap('.book-choose');
      await page.waitForFunction(()=>document.querySelector('#world-choice').textContent.includes('Beach'),null,{polling:50,timeout:3000});
      await tap('[data-color=blue]');
      await page.evaluate(()=>step(2));
      await page.touchscreen.tap(195,500);
      await page.evaluate(()=>{
        const g=__app.G;
        g.power=1.3;TornadoGame.checkTierUps(g);
        for(const o of g.objs.filter(o=>o.type.id==='beachball'&&o.state===0&&o.x>60).slice(0,5))TornadoGame.finishAbsorb(g,o);
        step(6);
      });
      assert.deepEqual(errors,[]);
      assert.equal(await page.evaluate(()=>__app.G.burst?.kind),skin);
      await shot(skin);
      await tap('#web-pause');
      const before=await page.evaluate(()=>__app.G.levelT);
      await page.evaluate(()=>step(1,65000));
      assert.equal(await page.evaluate(()=>__app.G.levelT),before);
      await tap('#resume-game');
      await page.evaluate(()=>step(33));
      assert.equal(await page.evaluate(()=>__app.G.burst),null);
    }
    await page.evaluate(()=>{
      const g=__app.G;
      g.power=24;TornadoGame.checkTierUps(g);
      g.camDist=g.camDistTarget=10+11*24;
      step(24);
    });
    assert.equal(await page.evaluate(()=>__app.G.sisters.eyes.length),3);
    await shot('F5');
    await page.evaluate(()=>step(75));
    assert.equal(await page.evaluate(()=>__app.G.sisters),null);
    const snapshot=await page.evaluate(()=>{
      const get=k=>JSON.parse(localStorage.getItem('twisty-'+k+'-v1'));
      const book=get('book');
      return [get('loop'),get('best').normal,get('rush'),book[0].leaf,book[7].beachball,book[8].moon,book[8].g_reddwarf,get('skins').wins.length];
    });
    assert.deepEqual(snapshot,[6,{town:12,run:155},[817,0,0,0,0,0,1630],4,1,1,2,7]);
    assert.deepEqual(errors,[]);
  }finally{await browser.close();}
});
