import test from 'node:test';
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {build} from './build.mjs';
import {mkdtemp,writeFile,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';

function frameClock(ios) {
  let t=0,id=0;
  const pending=new Map();
  Object.defineProperty(performance,'now',{value:()=>t});
  window.requestAnimationFrame=f=>{pending.set(++id,f);return id;};
  window.cancelAnimationFrame=i=>pending.delete(i);
  window.step=(n=1,ms=50)=>{while(n-->0){t+=ms;const fs=[...pending.values()];pending.clear();for(const f of fs)f(t);}};
  if(ios)window.twistyHost={storage:localStorage,paused:false,setPaused(v){this.paused=v;document.dispatchEvent(new Event('twisty-pause'));},open(a){if(a==='pause')this.setPaused(true);}};
}

test('production beach shortcut, first wave, retry and original unlocks offline', {timeout:240000}, async()=>{
 const browser=await chromium.launch(process.env.BROWSER_EXECUTABLE?{executablePath:process.env.BROWSER_EXECUTABLE}:{args:['--enable-unsafe-swiftshader']});
 const dir=await mkdtemp(join(tmpdir(),'twisty-menu-'));
 try{
  const packaged=join(dir,'index.html');await writeFile(packaged,build('ios'));
  for(const [width,height,ios,rush] of [[320,568,false,false],[568,320,true,true],[390,844,true,false],[1024,768,false,true],[844,390,false,false],[375,667,true,false],[375,667,false,false]]){
    const p=await browser.newPage({isMobile:true,hasTouch:true,offline:true,viewport:{width,height}});
    const errors=[],network=[];
    p.on('pageerror',e=>errors.push(String(e)));
    p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(-400));});
    p.on('request',r=>{if(!r.url().startsWith('file:'))network.push(r.url());});
    await p.addInitScript(frameClock,ios);
    const tap=s=>p.locator(s).tap({force:true,timeout:5000});
    const shot=async name=>{if(process.env.LAUNCH_SHOTS)await p.screenshot({path:join(process.env.LAUNCH_SHOTS,width+'-'+name+'.jpg'),quality:94});};
    await p.goto(ios?pathToFileURL(packaged).href:new URL('../index.html',import.meta.url).href);
    assert.deepEqual(errors,[]);
    if(rush)await tap('#rush-pick');
    await shot('home');
    const misses=await p.evaluate(()=>[...document.querySelectorAll('#start button,#mute')].filter(b=>b.offsetWidth).filter(b=>{
      const r=b.getBoundingClientRect();
      return r.left<0||r.right>innerWidth||r.top<0||r.bottom>innerHeight||!b.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));
    }).map(b=>b.id||b.getAttribute('aria-label')));
    console.log({width,height,ios,rush,misses});
    assert.deepEqual(misses,[]);
    assert.equal(await p.evaluate(()=>__app.unlocked),0);
    await tap('#play-beach');
    await p.evaluate(()=>step(2));await shot('beach');
    assert.deepEqual(await p.evaluate(()=>[__app.G.theme,!!__app.G.rush,__app.unlocked]),['beach',rush,0]);
    assert.match(await p.locator('#pickup-hint').textContent(),/waves/);
    const client=await p.context().newCDPSession(p);
    const drag=(type,y)=>client.send('Input.dispatchTouchEvent',{type,touchPoints:y?[{x:width/2,y:height*y}]:[]});
    const late=width===375 || width===568;
    if(late) {
      await p.evaluate(delay=>{
        window.cues=[];
        new MutationObserver(()=>cues.push(document.querySelector('#shore-status').textContent))
          .observe(document.querySelector('#shore-status'),{childList:true});
        step(1,delay);
      },width===375&&!ios?45000:22000);
      assert.equal(await p.locator('#pickup-hint').isVisible(),false);
    }
    await drag('touchStart',.24);
    await p.evaluate(()=>step(25));await shot('wet');
    assert.equal(await p.evaluate(()=>__app.G.wet),true);
    assert.match(await p.locator('#pickup-hint').textContent(),/flood/);
    if(late) {
      await drag('touchMove',.84);
      await p.evaluate(()=>step(2));
      await drag('touchEnd');
      await p.evaluate(()=>step(6));
      assert.deepEqual(await p.evaluate(()=>[__app.G.finger.down,__app.G.wet]),[false,true]);
      assert.match(await p.locator('#shore-status').textContent(),/Pull down and hold/);
      assert.ok(await p.locator('#pickup-hint').isVisible());
      await shot('released');
      await drag('touchStart',.84);
    }
    // A single downward move with a held finger should cross the shore.
    // Re-sending points as the camera follows can mask a missed return.
    await drag('touchMove',.84);
    await p.evaluate(()=>{for(let i=0;i<60&&!__app.G.flood;i++)step();});
    await p.evaluate(()=>step(10));
    await drag('touchEnd');
    await shot('flood');
    assert.ok(await p.evaluate(()=>__app.G.waveNumber===1&&__app.G.flood>0));
    assert.match(await p.locator('#pickup-hint').textContent(),/Wave swept|Flood!/);
    assert.equal(await p.evaluate(()=>localStorage.getItem('twisty-shore-v1')),'1');
    if(late) {
      assert.deepEqual(await p.evaluate(()=>cues.filter(Boolean).map(text=>text.split('!')[0])),['Waterspout','Flood']);
      await p.evaluate(()=>step(55));
      assert.equal(await p.locator('#pickup-hint').isVisible(),false);
      assert.equal(await p.evaluate(()=>cues.filter(Boolean).length),2);
    }
    const finds=await p.evaluate(()=>localStorage.getItem('twisty-book-v1'));
    assert.ok(finds);
    await tap(ios?'#ios-pause':'#web-pause');
    if(ios)await p.evaluate(()=>document.dispatchEvent(new Event('twisty-retry')));
    else await tap('#retry-run');
    assert.deepEqual(await p.evaluate(()=>[__app.G.theme,!!__app.G.rush,__app.G.levelT,__app.G.hits,__app.G.finger.down,__app.G.waveNumber,localStorage.getItem('twisty-book-v1')]),['beach',rush,0,0,false,0,finds]);
    await p.evaluate(()=>step(3));
    assert.equal(await p.locator('#pickup-hint').isVisible(),false);
    await p.reload();
    await tap('#play-beach');
    await p.evaluate(()=>step(4));
    assert.equal(await p.locator('#pickup-hint').isVisible(),false);
    assert.equal(await p.locator('#shore-status').textContent(),'');
    await p.reload();
    assert.equal(await p.evaluate(()=>__app.unlocked),0);
    assert.match(await p.locator('#beach-status').textContent(),/finds/);
    await tap('#world-book');
    assert.equal(await p.locator('.book-worlds [aria-label$="locked"]').count(),6);
    assert.deepEqual(errors,[]);assert.deepEqual(network,[]);
    await p.close();
  }
 } finally {await browser.close();await rm(dir,{recursive:true,force:true});}
});

test('a held pull after exploring reaches land, while one-finger steering stays in control', {timeout:120000}, async()=>{
 const browser=await chromium.launch(process.env.BROWSER_EXECUTABLE?{executablePath:process.env.BROWSER_EXECUTABLE}:{args:['--enable-unsafe-swiftshader']});
 try {
  for(const [width,height,from,to,depth] of [[844,390,.5,.65,.91],[390,844,.68,.68,.80]]) {
    const page=await browser.newPage({isMobile:true,hasTouch:true,offline:true,viewport:{width,height}});
    const errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    await page.addInitScript(frameClock,false);
    await page.addInitScript(()=>{Date.now=()=>1700000002917;});
    await page.goto(new URL('../index.html',import.meta.url).href);
    const outcomes=await page.evaluate(({from,to,depth})=>{
      const click=id=>document.getElementById(id).click();
      const canvas=document.getElementById('c');
      function touch(type,x=0,y=0) {
        const t=new Touch({target:canvas,identifier:1,clientX:innerWidth*x,clientY:innerHeight*y});
        const touches=type==='touchend'||type==='touchcancel'?[]:[t];
        canvas.dispatchEvent(new TouchEvent(type,{bubbles:true,cancelable:true,touches,changedTouches:[t]}));
      }
      return ['hold','lift','cancel','pause','sideways','turn back'].map((action,i)=>{
        if(!i)click('play-beach');
        else {click('web-pause');click('retry-run');}
        const g=__app.G;
        step(6);
        touch('touchstart',from,.22);
        step(90); // 4.5 seconds of uninterrupted exploration
        const startWet=g.wet, startX=g.pos.x, startZ=g.pos.z;
        if(action==='sideways')touch('touchmove',.18,.55);
        else for(let j=1;j<=10;j++) {
          touch('touchmove',from+(to-from)*j/10,.22+(depth-.22)*j/10);
          step(1,32);
        }
        if(action==='lift')touch('touchend');
        if(action==='cancel')touch('touchcancel');
        if(action==='pause'){
          click('web-pause');
          const tick=g.tick;
          step(10);
          if(g.tick!==tick||g.finger.down)throw Error('pause kept steering');
          click('resume-game');
        }
        if(action==='turn back')touch('touchmove',from,.18);
        step(action==='sideways'?100:94);
        const result={action,seed:g.seed,startWet,down:g.finger.down,wet:g.wet,waves:g.waveNumber,
          dx:g.pos.x-startX,dz:g.pos.z-startZ};
        touch('touchend');
        return result;
      });
    },{from,to,depth});
    for(const r of outcomes) {
      const label=JSON.stringify({width,...r});
      assert.equal(r.seed,2917,label);
      assert.ok(r.startWet,label);
      assert.equal(r.down,['hold','sideways','turn back'].includes(r.action),label);
      assert.equal(r.wet,r.action!=='hold',label);
      assert.equal(r.waves,r.action==='hold'?1:0,label);
      if(r.action==='sideways')assert.ok(r.dx < -1,label);
      if(r.action==='turn back')assert.ok(r.dz < -1,label);
    }
    assert.deepEqual(errors,[]);
    await page.close();
  }
 } finally {await browser.close();}
});

test('a stalled Farm player gets one sustained-drag hint after earning a scrap', {timeout:45000}, async()=>{
 const browser=await chromium.launch(process.env.BROWSER_EXECUTABLE?{executablePath:process.env.BROWSER_EXECUTABLE}:{args:['--enable-unsafe-swiftshader']});
 try {
  const page=await browser.newPage({isMobile:true,hasTouch:true,offline:true,viewport:{width:320,height:568}});
  await page.addInitScript(frameClock,false);
  await page.addInitScript(()=>{Date.now=()=>1700000002917;});
  await page.goto(new URL('../index.html',import.meta.url).href);
  await page.locator('[data-color="teal"]').tap({force:true});
  await page.evaluate(()=>step(2));
  const touch=await page.context().newCDPSession(page);
  const toast=page.locator('#toast');
  for(let n=0;n<15;n++) {
    const marker=await page.locator('#pickup-marker').boundingBox();
    if(!marker)break;
    const point={x:marker.x+marker.width/2,y:marker.y+marker.height/2};
    await touch.send('Input.dispatchTouchEvent',{type:n?'touchMove':'touchStart',touchPoints:[point]});
    await page.evaluate(()=>step(3));
  }
  await page.evaluate(()=>step(25));
  assert.ok(await page.evaluate(()=>__app.G.farmScraps>0 && __app.G.tier===1));
  await toast.waitFor({state:'hidden',timeout:6000});
  await page.evaluate(()=>step(1,8000));
  assert.ok(!await toast.isVisible(),'no interruption while dragging');
  await touch.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
  await page.evaluate(()=>step());
  assert.match(await toast.textContent(),/Keep your finger down/);
  assert.ok(await toast.isVisible());
  if(process.env.LAUNCH_SHOTS){
    await page.waitForFunction(()=>Number(getComputedStyle(document.querySelector('#toast')).opacity)>.95,null,{polling:50,timeout:2500});
    await page.screenshot({path:join(process.env.LAUNCH_SHOTS,'320-sweep.jpg'),quality:94});
  }
  await toast.waitFor({state:'hidden',timeout:6000});
  await page.evaluate(()=>step(2,8000));
  assert.ok(!await toast.isVisible(),'no repeated reminder');
 } finally {await browser.close();}
});
