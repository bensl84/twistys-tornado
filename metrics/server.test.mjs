import test from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { openStore, ingest, summary, createServer, validateEvent, cleanup, setCollectionPaused } from './server.mjs';

test('the loaded game build and service-worker cache build agree',()=>{
  const html=readFileSync(join(dirname(fileURLToPath(import.meta.url)),'..','index.html'),'utf8');
  const worker=readFileSync(join(dirname(fileURLToPath(import.meta.url)),'..','sw.js'),'utf8');
  const game=html.match(/name="twisty-build" content="([^"]+)"/)?.[1];
  const cache=worker.match(/const BUILD = '([^']+)'/)?.[1];
  assert.ok(game);assert.equal(game,cache);
});

const build='2026-09-17-twister-v13-metrics-local';
const today=new Date().toISOString().slice(0,10);
function event(visitId,runId,seq,type,stage='town',options={}) {return {schema:1,id:randomUUID(),visitId,runId,seq,type,build,day:today,elapsed:options.elapsed||0,stage:type==='load'?null:stage,tier:type==='load'?null:options.tier||1,partial:options.partial||false};}
function fixture(){const dir=mkdtempSync(join(tmpdir(),'twisty-metrics-'));const db=openStore(join(dir,'test.sqlite'));return {db,done(){db.close();rmSync(dir,{recursive:true,force:true});}};}

test('ten measured runs count five goals and three real replays, once each',()=>{
  const f=fixture();try {
    const all=[];
    for(let i=0;i<10;i++){
      const visit=randomUUID(),run=randomUUID();let seq=1;
      all.push(event(visit,null,seq++,'load'));
      all.push(event(visit,run,seq++,'run_start'));
      all.push(event(visit,run,seq++,'stage'));
      all.push(event(visit,run,seq++,'first_absorb'));
      if(i<5){for(const stage of ['town','solar','galaxy','universe']){all.push(event(visit,run,seq++,'goal',stage));if(stage!=='universe')all.push(event(visit,run,seq++,'stage',({town:'solar',solar:'galaxy',galaxy:'universe'})[stage]));}all.push(event(visit,run,seq++,'results','universe'));}
      if(i<3){all.push(event(visit,run,seq++,'replay_click','town'));const replay=randomUUID();all.push(event(visit,replay,seq++,'run_start'));all.push(event(visit,replay,seq++,'replay_start'));}
    }
    const before=all.map(x=>x.id);ingest(f.db,all.slice(0,64));ingest(f.db,all.slice(64));ingest(f.db,all.slice(0,64));
    const s=summary(f.db);assert.equal(s.recent.starts,13);assert.equal(s.recent.finalGoals,5);assert.equal(s.recent.results,5);assert.equal(s.recent.replayClicks,3);assert.equal(s.recent.actualReplays,3);assert.equal(s.recent.eligibleLoads,10);assert.deepEqual(all.map(x=>x.id),before);
  } finally{f.done();}
});

test('strict event schema, time bounds and privacy fields',()=>{
  const v=randomUUID(),r=randomUUID();const e=event(v,r,1,'run_start');
  assert.equal(validateEvent(e),true);
  assert.equal(validateEvent({...e,email:'child@example.com'}),false);
  assert.equal(validateEvent({...e,day:'2020-01-01'}),false);
  assert.equal(validateEvent({...e,elapsed:Infinity}),false);
  assert.equal(validateEvent({...e,runId:null}),false);
});

test('a goal delivered the next day belongs to its original run cohort',()=>{
  const f=fixture();try{
    const visit=randomUUID(),run=randomUUID(),yesterday=new Date(Date.now()-86400000).toISOString().slice(0,10);
    const start=event(visit,run,1,'run_start');start.day=yesterday;
    const goal=event(visit,run,2,'goal','universe');
    ingest(f.db,[goal,start]);
    const rows=summary(f.db).daily;
    assert.equal(rows.find(x=>x.day===yesterday).goal_universe,1);
    assert.equal(rows.some(x=>x.day===today&&x.goal_universe>0),false);
  }finally{f.done();}
});

test('admin read is private, origin is restricted and server kill switch stops ingestion',async()=>{
  const f=fixture();const app=createServer({db:f.db,allowedOrigins:['http://127.0.0.1:8000'],adminUser:'ben',adminPassword:'secret'});
  await new Promise(resolve=>app.server.listen(0,'127.0.0.1',resolve));
  const url='http://127.0.0.1:'+app.server.address().port;
  try{
    const e=event(randomUUID(),randomUUID(),1,'run_start');const payload=JSON.stringify({events:[e]});
    let res=await fetch(url+'/api/summary');assert.equal(res.status,401);
    res=await fetch(url+'/v1/events',{method:'POST',headers:{Origin:'https://evil.example','Content-Type':'application/json'},body:payload});assert.equal(res.status,403);
    res=await fetch(url+'/v1/events',{method:'POST',headers:{Origin:'http://127.0.0.1:8000','Content-Type':'application/json'},body:payload});assert.equal(res.status,200);assert.deepEqual((await res.json()).acked,[e.id]);
    res=await fetch(url+'/api/summary',{headers:{Authorization:'Basic '+Buffer.from('ben:secret').toString('base64')}});assert.equal(res.status,200);assert.equal((await res.json()).recent.starts,1);
    res=await fetch(url+'/api/collection',{method:'POST',headers:{Authorization:'Basic '+Buffer.from('ben:secret').toString('base64'),'X-Twisty-Admin':'pause'}});assert.equal(res.status,200);assert.equal((await res.json()).collecting,false);
    res=await fetch(url+'/v1/events',{method:'POST',headers:{Origin:'http://127.0.0.1:8000','Content-Type':'application/json'},body:payload});assert.equal(res.status,503);
  }finally{await new Promise(resolve=>app.server.close(resolve));f.done();}
});

test('raw identifiers expire while daily totals remain, then totals expire',()=>{
  const f=fixture();try{
    const now=Date.now(),old=new Date(now-16*86400000).toISOString().slice(0,10);
    const start=event(randomUUID(),randomUUID(),1,'run_start');start.day=old;
    // Insert an old validated row directly to exercise scheduled retention.
    f.db.prepare('INSERT INTO events VALUES(?,?,?,?,?,?,?,?,?,?,?,?)').run(start.id,start.visitId,start.runId,start.seq,start.type,start.build,start.day,start.elapsed,start.stage,start.tier,0,now-16*86400000);
    cleanup(f.db,now);assert.equal(f.db.prepare('SELECT count(*) n FROM events').get().n,0);assert.equal(summary(f.db,now).daily.find(x=>x.day===old).run_start,1);
    cleanup(f.db,now+100*86400000);assert.equal(f.db.prepare('SELECT count(*) n FROM daily_rollups').get().n,0);
  }finally{f.done();}
});

test('retention retires a whole run, merges rollups, and ignores later orphan milestones',()=>{
  const f=fixture();try{
    const now=Date.now(),old=new Date(now-16*86400000).toISOString().slice(0,10);
    const insert=f.db.prepare('INSERT INTO events VALUES(?,?,?,?,?,?,?,?,?,?,?,?)');
    for(let i=0;i<2;i++){
      const visit=randomUUID(),run=randomUUID();
      const start=event(visit,run,1,'run_start');start.day=old;
      insert.run(start.id,start.visitId,start.runId,start.seq,start.type,start.build,start.day,start.elapsed,start.stage,start.tier,0,now-16*86400000);
      const goal=event(visit,run,2,'goal','universe');
      insert.run(goal.id,goal.visitId,goal.runId,goal.seq,goal.type,goal.build,goal.day,goal.elapsed,goal.stage,goal.tier,0,now-13*86400000);
      cleanup(f.db,now);
      assert.equal(f.db.prepare('SELECT count(*) n FROM events').get().n,0);
      const row=summary(f.db,now).daily.find(x=>x.day===old);
      assert.equal(row.run_start,i+1);assert.equal(row.goal_universe,i+1);
      assert.equal(summary(f.db,now).daily.some(x=>x.day===today&&x.goal_universe>0),false);
      const late=event(visit,run,3,'results','universe');
      ingest(f.db,[late],now);
      assert.equal(f.db.prepare('SELECT count(*) n FROM events').get().n,0);
    }
  }finally{f.done();}
});

test('server startup enforces retention before any dashboard read',async()=>{
  const f=fixture();try{
    const now=Date.now(),start=event(randomUUID(),randomUUID(),1,'run_start');
    start.day=new Date(now-16*86400000).toISOString().slice(0,10);
    f.db.prepare('INSERT INTO events VALUES(?,?,?,?,?,?,?,?,?,?,?,?)').run(start.id,start.visitId,start.runId,start.seq,start.type,start.build,start.day,start.elapsed,start.stage,start.tier,0,now-16*86400000);
    const app=createServer({db:f.db,allowedOrigins:['http://127.0.0.1:8000'],adminUser:'ben',adminPassword:'secret',now:()=>now});
    assert.equal(f.db.prepare('SELECT count(*) n FROM events').get().n,0);
    await new Promise(resolve=>{app.server.listen(0,'127.0.0.1',()=>app.server.close(resolve));});
  }finally{f.done();}
});

test('observed time uses maximum per run, challenges deduplicate, and rollups preserve both',()=>{
  const f=fixture();try{
    const v=randomUUID(),r=randomUUID(),r2=randomUUID();
    const events=[event(v,r,1,'run_start'),event(v,r,2,'stage'),event(v,r,3,'checkpoint','town',{elapsed:15}),
      event(v,r,4,'challenge_leaf','town',{elapsed:23}),event(v,r,5,'challenge_leaf','town',{elapsed:25}),
      event(v,r,6,'stage','solar',{elapsed:31}),event(v,r,7,'checkpoint','solar',{elapsed:47}),
      event(v,r2,8,'run_start')];
    ingest(f.db,events);ingest(f.db,events);
    const row=summary(f.db).daily[0];
    assert.equal(row.play_seconds,47);assert.equal(row.timed_runs,1);assert.equal(row.run_start,2);
    assert.equal(row.challenge_leaf,1);assert.equal(row.stage_solar,1);
    assert.equal(validateEvent({...events[0],type:'challenge_private_name'}),false);
    cleanup(f.db,Date.now()+15*86400000);
    const rolled=summary(f.db,Date.now()+15*86400000).daily[0];
    assert.equal(rolled.play_seconds,47);assert.equal(rolled.timed_runs,1);assert.equal(rolled.challenge_leaf,1);
  }finally{f.done();}
});

test('native ingress is explicit and admin metrics remain private',async()=>{
  const f=fixture(),app=createServer({db:f.db,allowedOrigins:[],allowNative:true,adminUser:'ben',adminPassword:'test'});
  await new Promise(resolve=>app.server.listen(0,'127.0.0.1',resolve));
  const url='http://127.0.0.1:'+app.server.address().port;
  const e=event(randomUUID(),randomUUID(),1,'run_start'),payload=JSON.stringify({events:[e]});
  const headers={'Content-Type':'application/json','X-Twisty-Client':'ios'};
  try{
    for(const origin of ['null','https://other.example']){
      const res=await fetch(url+'/v1/events',{method:'POST',headers:{...headers,Origin:origin},body:payload});
      assert.equal(res.status,403);
    }
    let res=await fetch(url+'/v1/events',{method:'POST',headers:{'Content-Type':'application/json'},body:payload});
    assert.equal(res.status,403);
    res=await fetch(url+'/v1/events',{method:'POST',headers,body:payload});
    assert.equal(res.status,200);assert.deepEqual((await res.json()).acked,[e.id]);
    assert.equal((await fetch(url+'/api/summary')).status,401);
  }finally{await new Promise(resolve=>app.server.close(resolve));f.done();}
});

test('hosted pilot uses a distinct ingress, access key, and persistent pause',async()=>{
  const f=fixture(),token='a'.repeat(43);
  let app=createServer({db:f.db,allowedOrigins:[],allowNative:true,pilotToken:token,adminUser:'ben',adminPassword:'test'});
  const listen=async listener=>{await new Promise(resolve=>listener.listen(0,'127.0.0.1',resolve));return 'http://127.0.0.1:'+listener.address().port;};
  const close=async listener=>{if(listener.listening)await new Promise(resolve=>listener.close(resolve));};
  const authorization='Basic '+Buffer.from('ben:test').toString('base64');
  const e=event(randomUUID(),randomUUID(),1,'run_start'),body=JSON.stringify({events:[e]});
  const headers={'Content-Type':'application/json','X-Twisty-Client':'ios'};
  const post=(url,access)=>fetch(url+'/v1/events',{method:'POST',headers:{...headers,...(access?{'X-Twisty-Pilot':access}:{})},body});
  try{
    let publicURL=await listen(app.ingress),privateURL=await listen(app.server);
    assert.equal((await fetch(publicURL+'/health')).status,200);
    for(const path of ['/','/api/summary','/api/collection']){
      assert.equal((await fetch(publicURL+path,{headers:{Authorization:authorization}})).status,404);
    }
    assert.equal((await post(publicURL)).status,403);
    assert.equal((await post(publicURL,'wrong')).status,403);
    assert.equal((await post(publicURL,token)).status,200);
    assert.equal((await fetch(privateURL+'/api/summary')).status,401);
    assert.equal((await fetch(privateURL+'/api/summary',{headers:{Authorization:authorization}})).status,200);
    assert.equal((await fetch(privateURL+'/api/collection',{method:'POST',headers:{Authorization:authorization}})).status,403);
    assert.equal((await fetch(privateURL+'/api/collection',{method:'POST',headers:{Authorization:authorization,'X-Twisty-Admin':'pause'}})).status,200);
    assert.equal((await post(publicURL,token)).status,503);
    await close(app.ingress);await close(app.server);
    app=createServer({db:f.db,allowedOrigins:[],allowNative:true,pilotToken:token,adminUser:'ben',adminPassword:'test'});
    publicURL=await listen(app.ingress);privateURL=await listen(app.server);
    assert.equal((await post(publicURL,token)).status,503);
    setCollectionPaused(f.db,false);
    assert.equal((await post(publicURL,token)).status,200);
    assert.equal(summary(f.db).recent.starts,1,'retry is idempotent');
  }finally{await close(app.ingress);await close(app.server);f.done();}
});

test('opt-in Rush rounds and fixed combo thresholds stay separate through retries and retention',async()=>{
  const {runInNewContext}=await import('node:vm');
  const storage=new Map();
  const window={addEventListener(){},twistyHost:{metricsAvailable:true,storage:{
    getItem:k=>storage.get(k),setItem:(k,v)=>storage.set(k,v),removeItem:k=>storage.delete(k)
  }}};
  runInNewContext(readFileSync(new URL('../metrics-client.js',import.meta.url),'utf8'),{
    window,crypto:{randomUUID},document:{querySelector:()=>({content:build})},setTimeout:()=>1,clearTimeout(){}
  });
  const m=window.TwistyMetrics;
  m.rush('start');
  m.rush('complete');
  assert.equal(storage.size,0);
  m.setPreference(true);
  m.start();
  m.rush('combo','town',1,7);
  m.rush('start');
  m.rush('start');
  m.tick(1,'town',2);
  m.gameEvent({kind:'dust'},{stage:'town',tier:2});
  for(const count of [5,2,5,27,28])m.rush('combo','town',1,count);
  m.rush('complete');
  m.rush('replay');
  m.rush('start');
  m.rush('exit');
  const events=JSON.parse(storage.get('twisty-metrics-pending-v1')).map(x=>x.event);
  assert.deepEqual(events.map(e=>e.type).filter(t=>/^(rush|combo)/.test(t)),
    ['combo_5','rush_start','combo_5','combo_10','combo_25','rush_complete','rush_replay','rush_start']);
  for(const extra of [{type:'combo_27'},{type:'rush_name'},{score:27},{name:'player'}]){
    assert.equal(validateEvent({...events.at(-1),...extra}),false);
  }
  m.setPreference(false);
  m.rush('start');
  assert.equal(storage.size,0);
  const f=fixture();
  try{
    ingest(f.db,events);
    ingest(f.db,events);
    for(const days of [0,15]){
      const [row]=summary(f.db,Date.now()+days*86400000).daily;
      assert.deepEqual([row.rush_seconds,row.rush_timed,row.rush_first],[1,1,1]);
      assert.deepEqual([row.run_start,row.combo_5,row.combo_10,row.rush_start,row.rush_complete,row.rush_replay,
        row.rush_combo_5,row.rush_combo_10,row.rush_combo_25],[1,1,0,2,1,1,1,1,1]);
    }
  }finally{f.done();}
});

test('dashboard handles pre-Rush rollups and filters combo counts by build',async()=>{
  const {runInNewContext}=await import('node:vm');
  const html=readFileSync(new URL('./dashboard.html',import.meta.url),'utf8');
  const elements=new Map();
  const element=()=>({value:'',addEventListener(){},append(...nodes){this.children=nodes;},replaceChildren(...nodes){this.children=nodes;}});
  const document={createElement:element,getElementById(id){
    if(!elements.has(id))elements.set(id,element());
    return elements.get(id);
  }};
  const script=html.split('<script>')[1].split('</script>')[0].replace('load();setInterval(load,30000);','');
  const context={document,rows:[{build:'old',run_start:1},{build:'new',run_start:2,combo_5:1,rush_start:4,rush_complete:3,rush_replay:1,rush_combo_25:2}]};
  runInNewContext(script+';data={daily:rows};draw()',context);
  const count=(id,index)=>elements.get(id).children[index].children[0].textContent;
  assert.equal(count('combos',0),'1 / 3 (33%)');
  assert.equal(count('rush',1),'3 / 4 (75%)');
  assert.equal(count('rush',2),'1 / 3 (33%)');
  assert.equal(count('rush',5),'2 / 4 (50%)');
  elements.get('build').value='old';
  context.draw();
  assert.equal(count('rush',0),'0');
  assert.equal(count('combos',0),'0 / 1 (0%)');
});
