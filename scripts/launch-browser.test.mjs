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

// Use ordinary play from the menu. This driver can see the screen compass,
// never world coordinates, power, camera, or hidden destinations.
function steerByCompass(delay) {
  const el=id=>document.getElementById(id), canvas=el('c'), hint=el('planet-guide');
  const stages=[], cues=[];
  let down=false, seconds=0, stage='', named='', wasCountdown=false, marked=false;
  const touch=(x,y)=>{
    const p=new Touch({target:canvas,identifier:1,clientX:x,clientY:y});
    const touches=[p];
    canvas.dispatchEvent(new TouchEvent(down?'touchmove':'touchstart',{bubbles:true,cancelable:true,touches,changedTouches:touches}));
    down=true;
  };
  new MutationObserver(()=>cues.push(el('planet-status').textContent)).observe(el('planet-status'),{childList:true});
  window.stopSteering=()=>{canvas.dispatchEvent(new TouchEvent('touchend',{bubbles:true,touches:[]}));down=false;};
  window.advanceCourse=()=>{
    for(let n=0;n<60;n++) {
      if(stage!==el('hud-stage').textContent){
        stage=el('hud-stage').textContent;
        stages.push(stage);seconds=0;stopSteering();
      }
      const solar=stage.startsWith('Solar'), countdown=!el('countdown').classList.contains('hidden');
      if(!hint.hidden && (!solar || countdown || !el('goal-arrow').classList.contains('hidden')))throw Error('competing guide');
      if(solar && countdown && !wasCountdown){wasCountdown=true;return 'countdown';}
      if(solar && seconds<delay){step();seconds+=.05;continue;}
      if(!marked&&!el('planet-marker').hidden){marked=true;return 'sighted';}
      if(!hint.hidden && !hint.classList.contains('caught')) {
        const name=el('planet-name').textContent;
        if(name!==named){named=name;return 'target';}
        const m=new DOMMatrixReadOnly(getComputedStyle(el('planet-bearing')).transform);
        const radius=Math.min(innerWidth*.41,innerHeight*.29);
        touch(innerWidth*.5+m.b*radius,innerHeight*.66-m.a*radius);
      } else {
        // Broad unassisted sweeps in town and among the asteroids.
        touch(innerWidth*(.5+.38*Math.sin(2.3*seconds)),innerHeight*(.51+.36*Math.sin(1.64*seconds+.9)));
      }
      step();
      seconds+=.05;
      if(el('planet-status').textContent.startsWith('First planet!'))return 'capture';
      if(stages.length>2 || seconds>100)return 'miss';
    }
    return 'running';
  };
  window.readCourse=()=>({stages,cues,seconds,named,wasCountdown,hint:hint.innerText,
    book:JSON.parse(localStorage.getItem('twisty-book-v1'))?.at(-1)});
}

test('steer by the visible planet compass from Farm and Beach, including a countdown catch', {timeout:240000}, async()=>{
  const browser=await chromium.launch(process.env.BROWSER_EXECUTABLE?{executablePath:process.env.BROWSER_EXECUTABLE}:{args:['--enable-unsafe-swiftshader']});
  try {
    for(const [width,height,beach,short] of [[320,568,false,false],[844,390,true,false],[1024,768,true,false],[375,667,false,true]]) {
      const p=await browser.newPage({isMobile:true,hasTouch:true,offline:true,viewport:{width,height}});
      const errors=[];
      p.on('pageerror',e=>errors.push(e.message));
      p.on('request',r=>{if(!r.url().startsWith('file:'))errors.push(r.url());});
      await p.addInitScript(frameClock,false);
      await p.addInitScript(()=>{Date.now=()=>1700000002917;});
      await p.goto(new URL('../index.html',import.meta.url).href);
      if(short)await p.locator('[data-timer="quick"]').tap({force:true});
      await p.locator(beach?'#play-beach':'[data-color="teal"]').tap({force:true});
      await p.evaluate(steerByCompass,short?14:0);
      const shot=async name=>{
        if(process.env.LAUNCH_SHOTS)await p.screenshot({path:join(process.env.LAUNCH_SHOTS,width+'-planet-'+name+'.jpg'),quality:94});
      };
      let phase,checked=false,sighted=false;
      for(let i=0;i<70;i++){
        phase=await p.evaluate(()=>advanceCourse());
        if(phase==='running')continue;
        console.log(width,phase,JSON.stringify(await p.evaluate(()=>{const {book,...entry}=readCourse();return entry;})));
        await shot(phase);
        if(phase==='sighted')sighted=true;
        if(phase==='target'&&!checked) {
          checked=true;
          const bounds=await p.locator('#planet-guide').boundingBox();
          assert.ok(bounds.x>62&&bounds.x+bounds.width<width-62&&bounds.y+bounds.height<height);
          await p.evaluate(()=>{stopSteering();document.querySelector('#space-map').click();});
          assert.ok(!await p.locator('#planet-guide').isVisible());
          await p.evaluate(()=>{document.querySelector('#space-map').click();step();document.querySelector('#web-pause').click();});
          assert.ok(!await p.locator('#planet-guide').isVisible());
          await p.evaluate(()=>{document.querySelector('#resume-game').click();step();});
          assert.ok(await p.locator('#planet-guide').isVisible());
        }
        if(phase==='miss'||phase==='capture')break;
      }
      assert.equal(phase,'capture');
      const r=await p.evaluate(()=>readCourse());
      const name=r.cues.at(-1).match(/swallowed (\w+)!/)[1];
      assert.equal(r.book[name.toLowerCase()],1);
      assert.ok(r.cues.filter(Boolean).length<=2);
      if(short){
        assert.ok(r.wasCountdown);
        assert.ok(!await p.locator('#planet-guide').isVisible());
      }else{
        assert.ok(!r.wasCountdown&&checked&&sighted);
        assert.equal(name,r.named);
        assert.match(r.hint,/swallowed/);
      }
      await p.evaluate(()=>{
        stopSteering();
        for(let i=0;i<340&&document.querySelector('#results').classList.contains('hidden');i++)step(1,1000);
      });
      await shot('results');
      assert.ok(await p.locator('#results').isVisible());
      assert.match(await p.locator('#results-subtitle').textContent(),new RegExp('swallowed '+name));
      if(width===320){
        // Restore the earned planet in the eight-page 1.2 format, before Beach existed.
        await p.evaluate(()=>{
          const key='twisty-book-v1',pages=JSON.parse(localStorage.getItem(key));
          pages.splice(7,1);
          localStorage.setItem(key,JSON.stringify(pages));
        });
        await p.reload();
        await p.locator('#play-beach').tap({force:true});
        await p.evaluate(steerByCompass,0);
        for(let i=0;i<60;i++){
          phase=await p.evaluate(()=>advanceCourse());
          if(phase!=='running')break;
        }
        assert.equal(phase,'countdown','a saved planet must suppress the first-planet guide');
        const saved=await p.evaluate(()=>readCourse());
        assert.equal(saved.book[name.toLowerCase()],1);
        assert.deepEqual(saved.cues.filter(Boolean),[]);
      }
      assert.deepEqual(errors,[]);
      await p.close();
    }
  } finally {await browser.close();}
});

test('moving out to sea needs a real held return, and lift, pause and new headings cancel it', {timeout:150000}, async()=>{
  const browser=await chromium.launch(process.env.BROWSER_EXECUTABLE?{executablePath:process.env.BROWSER_EXECUTABLE}:{args:['--enable-unsafe-swiftshader']});
  try {
    for(const [width,height] of [[375,667],[844,390]]){
      const page=await browser.newPage({isMobile:true,hasTouch:true,offline:true,viewport:{width,height}});
      const errors=[];
      page.on('pageerror',e=>errors.push(e.message));
      await page.addInitScript(frameClock,false);
      await page.addInitScript(()=>{Date.now=()=>1700000000113;});
      await page.goto(new URL('../index.html',import.meta.url).href);
      const rows=await page.evaluate(()=>{
        const canvas=document.getElementById('c'),click=id=>document.getElementById(id).click();
        function touch(type,x=0,y=0){
          const t=new Touch({target:canvas,identifier:3,clientX:innerWidth*x,clientY:innerHeight*y});
          const touches=['touchend','touchcancel'].includes(type)?[]:[t];
          canvas.dispatchEvent(new TouchEvent(type,{bubbles:true,cancelable:true,changedTouches:[t],touches}));
        }
        return ['pull','low hold','tap','drift','turn out','lateral','lift','cancel','pause','low side','reverse','reverse late','slide sideways'].map((action,n)=>{
          if(n){click('web-pause');click('retry-run');}
          else click('play-beach');
          const g=__app.G;
          step(10);
          for(let i=30;i<330;i+=3){
            touch(i===30?'touchstart':'touchmove',.44+.03*Math.sin(i/12),.24+.04*Math.sin(i/34));
            step();
          }
          touch('touchend');step(12);
          const start=g.pos.z;
          if(!g.wet||start>0)throw Error('did not explore beyond the surf');
          if(['reverse','reverse late','slide sideways'].includes(action)){
            touch('touchstart',.5,.84);
            if(action!=='reverse') {
              step(16);
              if(g.finger.z<15)throw Error('held press did not aim at shore');
            }
            for(let i=1;i<=30;i++){
              if(action==='slide sideways')touch('touchmove',.5-.35*i/30,.84);
              else touch('touchmove',.5,.84-.6*i/30);
              step(1,1000/60);
            }
            if(g.finger.shoreAt||g.finger.z>10)throw Error('direction change did not cancel hold');
          }else if(['tap','low hold','low side'].includes(action)){
            touch('touchstart',action==='low side'?.19:.5,.84);
            step(4);
            if(g.finger.z>10)throw Error('short low press took over');
            if(action==='tap')touch('touchend');
          }else if(action!=='drift'){
            for(let i=0;i<=8;i++){
              touch(i?'touchmove':'touchstart',.5,.49+.35*i/8);
              if(i<8)step();
            }
            step(6);
            if(action==='turn out')touch('touchmove',.5,.18);
            if(action==='lateral')touch('touchmove',.06,.56);
            if(action==='lift')touch('touchend');
            if(action==='cancel')touch('touchcancel');
            if(action==='pause'){click('web-pause');step(10);click('resume-game');}
          }
          const x=g.pos.x;
          let travel=0,maxFrame=0;
          for(let i=0;i<240&&!g.waveNumber;i++){
            const before=g.pos.z; step(); travel+=.05;
            maxFrame=Math.max(maxFrame,Math.abs(g.pos.z-before));
          }
          const row={action,start,travel,z:g.pos.z,dx:g.pos.x-x,maxFrame,wet:g.wet,waves:g.waveNumber,down:g.finger.down};
          touch('touchend');
          return row;
        });
      });
      for(const r of rows){
        const expectReturn=['pull','low hold'].includes(r.action), label=JSON.stringify({width,...r});
        assert.ok(r.maxFrame<2,label);
        assert.equal(r.waves,expectReturn?1:0,label);
        assert.equal(r.wet,!expectReturn,label);
        if(expectReturn)assert.ok(r.travel>1&&r.z>15,label);
        if(['tap','drift','lift','cancel','pause'].includes(r.action))assert.ok(!r.down,label);
        if(r.action==='lateral')assert.ok(r.dx < -1,label);
        if(['turn out','reverse','reverse late'].includes(r.action))assert.ok(r.z<r.start,label);
      }
      assert.deepEqual(errors,[]);
      await page.close();
    }
  } finally {await browser.close();}
});

test('offline Rush pass and play uses earned scores, an identical layout and fresh timers', {timeout:140000}, async()=>{
  const browser=await chromium.launch(process.env.BROWSER_EXECUTABLE?{executablePath:process.env.BROWSER_EXECUTABLE}:{args:['--enable-unsafe-swiftshader']});
  const dir=await mkdtemp(join(tmpdir(),'twisty-pass-'));
  try {
    const packaged=join(dir,'index.html');await writeFile(packaged,build('ios'));
    for(const [width,height,ios] of [[320,568,false],[568,320,true]]) {
      const page=await browser.newPage({viewport:{width,height},offline:true,hasTouch:true,isMobile:true,reducedMotion:'reduce',locale:'en-US'});
      const errors=[];
      page.on('pageerror',e=>errors.push(e.message));
      page.on('request',r=>{if(!r.url().startsWith('file:'))errors.push(r.url());});
      await page.addInitScript(frameClock,ios);
      await page.addInitScript(()=>{
        const Clock=Date;
        window.day=3;
        window.Date=class extends Clock {constructor(...args){super(...(args.length?args:[2027,0,day,12]));}};
        if(!localStorage.getItem('twisty-rush-v1')) {
          localStorage.setItem('twisty-rush-v1',JSON.stringify(Array(8).fill(999999)));
          localStorage.setItem('twisty-timer-v1','short');
        }
      });
      await page.goto(ios?pathToFileURL(packaged).href:new URL('../index.html',import.meta.url).href);
      const tap=id=>page.locator('#'+id).tap({force:true,timeout:4000});
      const text=id=>page.locator('#'+id).innerText();
      const focus=()=>page.evaluate(()=>document.activeElement.id);
      const saved=()=>page.evaluate(()=>JSON.stringify({...localStorage}));
      async function inspect(name) {
        if(process.env.LAUNCH_SHOTS)await page.screenshot({path:join(process.env.LAUNCH_SHOTS,width+'-rush-'+name+'.jpg'),quality:94});
        assert.deepEqual(await page.evaluate(()=>[...document.querySelectorAll('#rush-results button')].filter(b=>b.offsetWidth).filter(b=>{
          const r=b.getBoundingClientRect();
          return r.top<0||r.bottom>innerHeight||r.left<0||r.right>innerWidth||r.height<44||document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)!==b;
        }).map(b=>b.id)),[]);
      }
      const fresh=()=>page.evaluate(()=>{
        const g=__app.G;
        return [g.rush.day,g.theme,g.levelT,g.levelLimit,g.points,g.hits,g.finger.down,g.objs.slice(0,8).map(o=>[o.x,o.z])];
      });
      const client=await page.context().newCDPSession(page);
      // Steer through the actual canvas. The frame clock controls elapsed time only.
      async function turn(moves) {
        await page.evaluate(()=>step(4));
        for(let i=0;i<moves;i++){
          const x=width*(.5+.32*Math.sin(i*.42)),y=height*(.5-.29*Math.cos(i*.42));
          await client.send('Input.dispatchTouchEvent',{type:i?'touchMove':'touchStart',touchPoints:[{x,y}]});
          await page.evaluate(()=>step(6,64));
        }
        if(moves)await client.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
        const result=await page.evaluate(()=>{
          step(10);
          const g=__app.G;
          return {points:g.points,hits:g.hits,limit:g.levelLimit,time:g.levelT};
        });
        await page.evaluate(r=>step(1,(r.limit-r.time)*1000+5),result);
        assert.equal(await text('rush-final'),result.points.toLocaleString('en-US'));
        assert.equal(await focus(),'rush-again');
        return result;
      }
      await tap('rush-pick');
      if(ios)await tap('play-beach');else await page.locator('[data-color=blue]').tap({force:true});
      const initial=await fresh();
      const first=await turn(48);
      console.log(width,'rush first',first);
      assert.ok(first.points>0);
      assert.equal(first.limit,ios?68:60);
      await inspect('result');
      const before=await saved();
      await tap('rush-pass');
      assert.equal(await focus(),'rush-ready');
      assert.equal(await text('rush-town'),ios?'Beach City':'Farm city');
      assert.equal(await text('rush-bonus'),'Sweep up 12 for 8 extra seconds.');
      assert.equal(await text('rush-to-beat'),await text('rush-final'));
      await inspect('handoff');
      const paused=await fresh();
      await page.evaluate(()=>step(2,90000));
      assert.deepEqual(await fresh(),paused);
      await page.keyboard.press('Escape');
      assert.equal(await focus(),'rush-pass');
      await page.keyboard.press('Enter');
      await tap('rush-back');
      assert.equal(await focus(),'rush-pass');
      assert.equal(await saved(),before);
      await tap('rush-pass');
      await page.keyboard.press('Enter');
      assert.deepEqual(await fresh(),initial);
      await page.evaluate(()=>step(4));
      await tap(ios?'ios-pause':'web-pause');
      await page.evaluate(()=>step(1,80000));
      assert.equal((await fresh())[2],.2);
      if(ios)await page.evaluate(()=>document.dispatchEvent(new Event('twisty-retry')));
      else await tap('retry-run');
      assert.deepEqual(await fresh(),initial);
      const tie=await turn(48);
      assert.deepEqual(tie,first);
      assert.match(await text('rush-title'),/tie/);
      assert.equal(await text('rush-previous'),await text('rush-final'));
      await inspect('tie');
      await tap('rush-pass');await tap('rush-ready');
      const low=await turn(4);
      console.log(width,'rush next',low);
      assert.ok(low.points>0 && low.points<first.points);
      assert.equal(await text('rush-title'),'Last turn wins!');
      assert.match(await text('rush-record'),/999,999/);
      assert.equal(await text('rush-again'),'Solo retry');
      await inspect('lower');
      await tap('rush-pass');
      assert.equal(await text('rush-to-beat'),low.points.toLocaleString('en-US'));
      await tap('rush-ready');
      const win=await turn(48);
      assert.deepEqual(win,first);
      assert.equal(await text('rush-previous'),low.points.toLocaleString('en-US'));
      assert.equal(await text('rush-title'),'You win!');
      await inspect('win');
      await tap('rush-again');
      assert.deepEqual(await fresh(),initial);
      await turn(4);
      assert.equal(await page.locator('#rush-other').isVisible(),false);
      if(ios)await tap('rush-pass');
      await page.evaluate(()=>day++);
      await tap(ios?'rush-ready':'rush-pass');
      assert.equal(await focus(),'rush-again');
      assert.ok(await page.locator('#rush-expired').isVisible());
      assert.ok(await page.locator('#rush-pass').isHidden());
      await inspect('expired');
      await tap('rush-again');
      assert.equal((await fresh())[0],20270104);
      await turn(4);await tap('rush-pass');await tap('rush-ready');
      await tap(ios?'ios-pause':'web-pause');
      await page.evaluate(()=>day++);
      if(ios)await page.evaluate(()=>document.dispatchEvent(new Event('twisty-retry')));
      else await tap('retry-run');
      assert.equal((await fresh())[0],20270105);
      await turn(0);
      assert.ok(await page.locator('#rush-other').isHidden());
      assert.ok(await page.locator('#rush-pass').isHidden());
      assert.deepEqual(await page.evaluate(()=>[localStorage.getItem('twisty-timer-v1'),JSON.parse(localStorage.getItem('twisty-rush-v1')),Object.keys(localStorage).filter(k=>/pass|handoff|challeng/i.test(k))]),['short',Array(8).fill(999999),[]]);
      if(!ios){
        await tap('rush-again');await turn(4);await tap('rush-pass');await tap('rush-ready');
        await tap('web-pause');await tap('end-run');
        await page.waitForSelector('#start',{state:'visible',timeout:5000});
        assert.ok(await page.locator('#rush-results').isHidden());
      }
      assert.deepEqual(errors,[]);
      await page.close();
    }
  }finally{await browser.close();await rm(dir,{recursive:true,force:true});}
});

// Steering uses the visible arrow, rounded to the eight spoken directions.
// Inspect world state only to reject impossible instructions or assisted results.
function playFarm() {
  const el=id=>document.getElementById(id), canvas=el('c'), guide=el('farm-guide');
  let down=false, heading=0, next=0, t=0;
  const seen=new Set(),events=[];
  new MutationObserver(()=>{
    const text=el('farm-status').textContent;
    if(text)events.push(text);
  }).observe(el('farm-status'),{childList:true});
  window.farmEvents=events;
  window.earlyGrowth='';
  window.releaseFarm=()=>{
    canvas.dispatchEvent(new TouchEvent('touchend',{touches:[],bubbles:true,cancelable:true}));
    down=false;
  };
  window.farmStep=()=>{
    for(let i=0;i<40;i++) {
      const quest=el('hud-quest').textContent, g=__app.G;
      if(g.superSized || t>=80) return 'late';
      if(el('toast').textContent.startsWith('Car caught!'))return 'caught';
      const aiming=!guide.hidden;
      if(quest.startsWith('Catch a car') && (!aiming || el('farm-name').textContent!=='Car' ||
        !g.objs.some(o=>o.type.id==='car' && !o.state && o.size<=g.power))) throw Error('impossible instruction');
      let x=innerWidth*(.5+.34*Math.sin(1.93*t+1)), y=innerHeight*(.52+.31*Math.sin(1.24*t+.9));
      if(aiming){
        if(!el('pickup-hint').classList.contains('hidden') || !el('goal-arrow').classList.contains('hidden') ||
           !el('planet-guide').hidden || !el('countdown').classList.contains('hidden'))throw Error('competing hints');
        const b=guide.getBoundingClientRect();
        if(b.left<63 || b.right>innerWidth-63 || b.bottom>innerHeight)throw Error('obstructed guidance');
        const stage=el('farm-name').textContent==='Car'?'car':el('farm-action').textContent==='DRAG TO GROW'?'grow':'chair';
        if(quest.startsWith('Leaves ')){
          if(!/^Leaves [0-3]\/4$/.test(quest) || stage!=='grow' || el('farm-name').textContent==='Leaf')
            throw Error('leaf progress or next growth step missing');
          if(!earlyGrowth)window.earlyGrowth=quest;
        }
        if(!seen.has(stage)){seen.add(stage);return stage;}
        if(t>=next) {
          const m=new DOMMatrixReadOnly(getComputedStyle(el('farm-bearing')).transform);
          heading=Math.round(Math.atan2(m.b,m.a)*4/Math.PI)*Math.PI/4;
          next=t+.75;
        }
        const length=Math.min(innerWidth*.39,innerHeight*.27);
        x=innerWidth*.5+Math.sin(heading)*length;y=innerHeight*.66-Math.cos(heading)*length;
      }else next=t;
      if(t>=.45){
        const p=new Touch({target:canvas,identifier:7,clientX:x,clientY:y}),touches=[p];
        canvas.dispatchEvent(new TouchEvent(down?'touchmove':'touchstart',{bubbles:true,cancelable:true,touches,changedTouches:touches}));
        down=true;
      }
      step();t+=.05;
    }
    return 'running';
  };
}

test('Farm gives a reachable growth step before the car and celebrates a real catch offline', {timeout:160000}, async()=>{
  const browser=await chromium.launch(process.env.BROWSER_EXECUTABLE?{executablePath:process.env.BROWSER_EXECUTABLE}:{args:['--enable-unsafe-swiftshader']});
  const dir=await mkdtemp(join(tmpdir(),'twisty-farm-'));
  try{
    const packaged=join(dir,'index.html');await writeFile(packaged,build('ios'));
    let growthBeforeFourthLeaf=false;
    for(const [width,height,ios] of [[320,568,false],[844,390,true],[1024,1366,false]]){
      const p=await browser.newPage({isMobile:true,hasTouch:true,offline:true,reducedMotion:'reduce',viewport:{width,height}});
      const errors=[];
      p.on('pageerror',e=>errors.push(e.message));
      p.on('request',r=>{if(!r.url().startsWith('file:'))errors.push(r.url());});
      await p.addInitScript(frameClock,ios);
      await p.addInitScript(()=>{Date.now=()=>1700000007013;});
      await p.goto(ios?pathToFileURL(packaged).href:new URL('../index.html',import.meta.url).href);
      const tap=s=>p.locator(s).tap({force:true,timeout:5000});
      const shot=async name=>{if(process.env.LAUNCH_SHOTS)await p.screenshot({path:join(process.env.LAUNCH_SHOTS,width+'-farm-'+name+'.jpg'),quality:94});};
      await tap('[data-color=teal]');
      await p.evaluate(playFarm);
      const steps=[];
      for(let i=0;i<50;i++){
        const phase=await p.evaluate(()=>farmStep());
        if(phase==='running')continue;
        steps.push(phase);
        await shot(phase);
        if(phase==='caught'||phase==='late')break;
        if(phase==='grow'){
          await tap(ios?'#ios-pause':'#web-pause');
          assert.ok(await p.locator('#farm-guide').isHidden());
          if(ios)await p.evaluate(()=>twistyHost.setPaused(false));else await tap('#resume-game');
          await p.evaluate(()=>{releaseFarm();step();});
        }
      }
      const result=await p.evaluate(()=>({
        events:farmEvents,earlyGrowth,elapsed:__app.G.levelT,superSized:__app.G.superSized,
        car:JSON.parse(localStorage.getItem('twisty-book-v1'))[0].car
      }));
      growthBeforeFourthLeaf ||= !!result.earlyGrowth;
      console.log(width,'Farm',JSON.stringify({steps,...result}));
      assert.ok(steps.includes('grow') && steps.includes('car'));
      assert.equal(steps.at(-1),'caught');
      assert.ok(result.events.length>0 && result.events.length<=3);
      assert.ok(result.elapsed<80 && !result.superSized && result.car===1);
      assert.ok(await p.locator('#farm-guide').isHidden());
      await p.reload();
      await tap('[data-color=teal]');
      await p.evaluate(()=>step());
      assert.doesNotMatch(await p.locator('#hud-quest').innerText(),/Catch a car/);
      assert.ok(await p.locator('#farm-guide').isHidden());
      // A returning player with the first two challenges saved starts tiny again.
      await p.evaluate(()=>localStorage.setItem('twisty-book-v1','[{"leaf":4,"chair":2}]'));
      await p.reload();
      await tap('[data-color=teal]');
      await p.evaluate(()=>step());
      assert.match(await p.locator('#hud-quest').innerText(),/Car 0\/1 · Grow first/);
      await p.evaluate(()=>step(1,81000));
      assert.ok(await p.locator('#countdown').isVisible());
      assert.ok(await p.locator('#farm-guide').isHidden());
      assert.doesNotMatch(await p.locator('#hud-quest').innerText(),/Catch a car/);
      assert.deepEqual(errors,[]);
      await p.close();
    }
    assert.ok(growthBeforeFourthLeaf,'the growth arrow appeared with the original leaf count still visible');
  }finally{await browser.close();await rm(dir,{recursive:true,force:true});}
});

// Measure actual touch targets and text with the saved names that take the most space.
function measureStart(insets) {
  const $=s=>document.querySelector(s);
  const size=s=>parseFloat(getComputedStyle($(s)).fontSize);
  const controls=[...document.querySelectorAll('#start button,#mute')].filter(b=>b.offsetWidth);
  const errors=[], boxes=[];
  for(const el of [...controls,$('.game-title'),$('.start-instruction'),$('#timer-summary')]){
    const name=el.id||el.dataset.timer||el.dataset.color||el.className;
    const {left,top,right,bottom,width,height}=el.getBoundingClientRect();
    if(left<insets.left-.5 || right>innerWidth-insets.right+.5 || top<insets.top-.5 || bottom>innerHeight-insets.bottom+.5)
      errors.push(name+' outside safe area');
    if(controls.includes(el)){
      if(Math.min(width,height)<43.99)errors.push(name+' under 44px');
      if(!el.contains(document.elementFromPoint(left+width/2,top+height/2)))errors.push(name+' blocked');
    }
    for(const other of boxes)if(left<other.right-.5&&right>other.left+.5&&top<other.bottom-.5&&bottom>other.top+.5)
      errors.push(name+' overlaps '+other.name);
    boxes.push({name,left,top,right,bottom,width,height});
    const walker=document.createTreeWalker(el,NodeFilter.SHOW_TEXT);
    while(walker.nextNode()){
      const text=walker.currentNode;
      if(!text.textContent.trim()||text.parentElement.closest('svg'))continue;
      const range=new Range();range.selectNodeContents(text);
      for(const r of range.getClientRects())if(r.left<left-1||r.right>right+1||r.top<top-1||r.bottom>bottom+1)
        errors.push(name+' clips '+text.textContent.trim());
    }
  }
  return {errors,boxes,root:size('html'),timer:size('[data-timer=normal]'),rush:size('#rush-pick'),
    world:size('#world-choice'),skin:size('#skins-open'),caption:size('.book-caption'),
    title:$('#world-choice').innerText,selection:$('#skins-open').innerText,controls:controls.length};
}

test('start menu keeps timers, saved worlds and skins readable inside phone safe areas', {timeout:120000}, async()=>{
  const browser=await chromium.launch(process.env.BROWSER_EXECUTABLE?{executablePath:process.env.BROWSER_EXECUTABLE}:{args:['--enable-unsafe-swiftshader']});
  const dir=await mkdtemp(join(tmpdir(),'twisty-readable-'));
  try{
    const packaged=join(dir,'index.html');await writeFile(packaged,build('ios'));
    for(const [width,height,edge,top,bottom,minTimer,minBook,skin] of [
      [320,568,0,0,0,14,14,'Electric'],[375,667,0,20,0,14,14,'Galaxy'],
      [480,320,0,0,0,14,14,'Electric'],[568,320,0,0,0,16,14,'Electric'],
      [667,375,44,0,21,16,15,'Galaxy'],[844,390,47,0,21,16,15,'Electric'],
      [768,1024,0,24,20,16,15,'Galaxy']
    ]){
      const p=await browser.newPage({viewport:{width,height},isMobile:true,hasTouch:true,offline:true,reducedMotion:'reduce'});
      const insets={left:edge,right:edge,top,bottom};
      const client=await p.context().newCDPSession(p);
      await client.send('Emulation.setSafeAreaInsetsOverride',{insets});
      await p.addInitScript(frameClock,true);
      await p.goto(pathToFileURL(packaged).href);
      const check=async saved=>{
        const r=await p.evaluate(measureStart,insets);
        assert.deepEqual(r.errors,[],width+' '+JSON.stringify(r));
        assert.equal(r.controls,14);
        assert.ok(r.timer>=minTimer&&r.rush>=minTimer&&r.world>=minBook&&r.skin>=minBook&&r.caption>=12);
        assert.ok(r.title.includes(saved?'Everything Town':'Farm city'));
        assert.ok(r.selection.includes(saved?skin:'Skins'));
        if(process.env.LAUNCH_SHOTS)await p.screenshot({path:join(process.env.LAUNCH_SHOTS,width+'-menu-'+(saved?'saved':'initial')+'.jpg'),quality:94});
      };
      await check(false);
      await p.evaluate(selected=>{
        localStorage.setItem('twisty-loop-v1','6');
        localStorage.setItem('twisty-skins-v1',JSON.stringify({selected,combo:25,planets:100}));
      },skin);
      await p.reload();
      for(const mode of ['quick','long','normal']){
        const choice=p.locator('[data-timer='+mode+']');
        await choice.tap({force:true});
        assert.equal(await choice.getAttribute('aria-pressed'),'true');
      }
      await p.locator('#rush-pick').focus();await p.keyboard.press('Space');
      assert.equal(await p.locator('#rush-pick').getAttribute('aria-pressed'),'true');
      assert.equal(await p.evaluate(()=>__app.running),false);
      await check(true);
      await p.locator('#play-beach').tap({force:true});
      assert.deepEqual(await p.evaluate(()=>[__app.G.theme,!!__app.G.rush]),['beach',true]);
      await p.close();
    }
  }finally{await browser.close();await rm(dir,{recursive:true,force:true});}
});
