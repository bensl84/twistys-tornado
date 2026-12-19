import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, writeFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { chromium } from 'playwright';
import { build } from '../scripts/build.mjs';
import { createServer, openStore, summary } from './server.mjs';

// Exercise the actual packaged JS and collector, with the iOS storage and
// URLSession message interface represented by a test host.
test('packaged iOS analytics measures gameplay only after opt-in and persists outage queue', {timeout:90000}, async()=>{
  const directory=await mkdtemp(join(tmpdir(),'twisty-native-metrics-'));
  const db=openStore(join(directory,'data.sqlite'));
  const token='b'.repeat(43);
  const app=createServer({db,allowedOrigins:[],allowNative:true,pilotToken:token,adminUser:'ben',adminPassword:'secret'});
  const file=join(directory,'index.html');
  let browser, offline=false, sent=0;
  const saved=new Map();
  try{
    await writeFile(file,build('ios'));
    await new Promise(resolve=>app.server.listen(0,'127.0.0.1',resolve));
    await new Promise(resolve=>app.ingress.listen(0,'127.0.0.1',resolve));
    const endpoint='http://127.0.0.1:'+app.ingress.address().port+'/v1/events';
    browser=await chromium.launch({
      ...(process.env.BROWSER_EXECUTABLE?{executablePath:process.env.BROWSER_EXECUTABLE}:{}),
      args:['--use-angle=swiftshader','--enable-unsafe-swiftshader'],
    });
    const page=await browser.newPage({viewport:{width:390,height:844},deviceScaleFactor:0.5,hasTouch:true,offline:true,reducedMotion:'reduce'});
    const errors=[];page.on('pageerror',error=>errors.push(error.message));
    await page.exposeFunction('nativeSend',async payload=>{
      sent++;
      if(offline)return {status:503};
      const res=await fetch(endpoint,{method:'POST',headers:{'X-Twisty-Client':'ios','X-Twisty-Pilot':token,'Content-Type':'application/json'},body:payload});
      return {status:res.status,...await res.json()};
    });
    await page.exposeFunction('saveMetrics',(key,value)=>value===null?saved.delete(key):saved.set(key,value));
    const setup=initial=>{
      // Game state advances through explicit calls below rather than rendering
      // hundreds of software-WebGL frames during network assertions.
      window.requestAnimationFrame=()=>1;
      window.cancelAnimationFrame=()=>{};
      const storage=new Map(initial);
      window.twistyHost={
        metricsAvailable:true,paused:false,
        storage:{
          getItem:key=>storage.get(key)??null,
          setItem(key,value){storage.set(key,value);window.saveMetrics(key,value);},
          removeItem(key){storage.delete(key);window.saveMetrics(key,null);},
        },
        metricsSend:payload=>window.nativeSend(payload),
        open(action){if(action==='pause')this.setPaused(true);},
        setPaused(value){this.paused=value;document.dispatchEvent(new Event('twisty-pause'));},
      };
    };
    await page.addInitScript(setup,[]);
    await page.goto(pathToFileURL(file).href);
    await page.waitForFunction(()=>window.__app?.G&&window.TwistyMetrics,null,{polling:100,timeout:15000});
    assert.equal(await page.evaluate(()=>TwistyMetrics.enabled),false);
    assert.equal(sent,0);
    await page.evaluate(()=>TwistyMetrics.setPreference(true));
    await page.evaluate(()=>{
      document.querySelector('[data-color=blue]').click();
      document.querySelector('#c').dispatchEvent(new MouseEvent('mousedown',{button:0,buttons:1,clientX:130,clientY:250}));
    });
    await page.evaluate(()=>{
      const game=__app.G;
      for(const leaf of game.objs.filter(o=>o.type.id==='leaf').slice(0,4))TornadoGame.finishAbsorb(game,leaf);
      for(let i=0;i<32;i++)TwistyMetrics.tick(1,'town',game.tier);
      __finishStage();__nextStage();
      for(let i=0;i<18;i++)TwistyMetrics.tick(1,'solar',1);
      TwistyMetrics.checkpoint();
    });
    await page.waitForFunction(()=>JSON.parse(twistyHost.storage.getItem('twisty-metrics-pending-v1')||'[]').length===0,null,{polling:100,timeout:15000});
    let aggregate=summary(db);
    assert.equal(aggregate.recent.starts,1);
    assert.ok(aggregate.recent.playSeconds>=50);
    assert.equal(aggregate.daily[0].stage_solar,1);
    assert.equal(aggregate.daily[0].challenge_leaf,1);
    assert.ok(aggregate.daily[0].build.endsWith('-ios'));
    offline=true;
    await page.evaluate(()=>{for(let i=0;i<20;i++)TwistyMetrics.tick(1,'solar',1);TwistyMetrics.checkpoint();});
    await page.waitForFunction(()=>JSON.parse(twistyHost.storage.getItem('twisty-metrics-pending-v1')||'[]').some(x=>x.event.type==='checkpoint'),null,{polling:100,timeout:15000});
    await page.waitForTimeout(100);
    assert.ok(JSON.parse(saved.get('twisty-metrics-pending-v1')).length>0);
    const tab2=await browser.newPage({viewport:{width:390,height:844},deviceScaleFactor:0.5,offline:true,reducedMotion:'reduce'});
    tab2.on('pageerror',error=>errors.push(error.message));
    await tab2.exposeFunction('nativeSend',async payload=>{
      const res=await fetch(endpoint,{method:'POST',headers:{'X-Twisty-Client':'ios','X-Twisty-Pilot':token,'Content-Type':'application/json'},body:payload});
      return {status:res.status,...await res.json()};
    });
    await tab2.exposeFunction('saveMetrics',(key,value)=>value===null?saved.delete(key):saved.set(key,value));
    await page.close();
    await tab2.addInitScript(setup,[...saved]);
    await tab2.goto(pathToFileURL(file).href);
    await tab2.waitForFunction(()=>window.TwistyMetrics?.enabled&&JSON.parse(twistyHost.storage.getItem('twisty-metrics-pending-v1')||'[]').length===0,null,{polling:100,timeout:15000});
    aggregate=summary(db);
    assert.ok(aggregate.recent.playSeconds>=70);
    assert.equal(aggregate.recent.starts,1);
    await tab2.evaluate(()=>TwistyMetrics.setPreference(false));
    await tab2.waitForFunction(()=>!TwistyMetrics.enabled&&twistyHost.storage.getItem('twisty-metrics-pending-v1')===null,null,{polling:100,timeout:15000});
    await tab2.waitForTimeout(100);
    assert.equal(saved.has('twisty-metrics-pending-v1'),false);
    assert.equal(saved.has('twisty-metrics-preference-v1'),false);
    const dashboard=await browser.newPage({httpCredentials:{username:'ben',password:'secret'}});
    await dashboard.goto('http://127.0.0.1:'+app.server.address().port+'/');
    await dashboard.locator('#cards .card',{hasText:'Average observed playtime'}).waitFor();
    assert.match(await dashboard.locator('#cards .card',{hasText:'Average observed playtime'}).innerText(),/1m 1[0-9]s/);
    assert.match(await dashboard.locator('#challenges .card',{hasText:'Leaves'}).innerText(),/^1\s+Leaves/);
    assert.deepEqual(errors,[]);
  }finally{
    if(browser)await browser.close();
    if(app.ingress.listening)await new Promise(resolve=>app.ingress.close(resolve));
    if(app.server.listening)await new Promise(resolve=>app.server.close(resolve));
    db.close();await rm(directory,{recursive:true,force:true});
  }
});
