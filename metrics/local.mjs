// Run a private playtest without serving the repository or its database.
import {createServer as serve} from 'node:http';
import {randomBytes} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {openStore,createServer} from './server.mjs';

const host='127.0.0.1';
const db=openStore(fileURLToPath(new URL('./playtest.sqlite',import.meta.url)));
const adminPassword=randomBytes(18).toString('base64url');
const {server}=createServer({db,allowedOrigins:['http://127.0.0.1:8000'],adminUser:'tester',adminPassword,dataLabel:'Local playtest'});
const files=new Map(['index.html','sw.js','metrics-client.js','metrics-config.js','manifest.webmanifest',
  'icon-180.png','icon-192.png','icon-512.png'].map(name=>['/'+name,readFileSync(new URL('../'+name,import.meta.url))]));
const game=serve((req,res)=>{
  const path=req.url==='/'?'/index.html':req.url;
  if(req.method!=='GET'||!files.has(path)){res.writeHead(404);res.end();return;}
  const type=path.endsWith('.js')?'text/javascript':path.endsWith('.png')?'image/png':path.endsWith('.webmanifest')?'application/manifest+json':'text/html';
  res.writeHead(200,{'Content-Type':type,'Cache-Control':'no-store'});
  res.end(files.get(path));
});
server.listen(8787,host,()=>game.listen(8000,host,()=>{
  console.log('Play at http://127.0.0.1:8000 and opt in under Local test metrics.');
  console.log('Dashboard at http://127.0.0.1:8787 · tester · session password '+adminPassword);
  console.log('Press Control-C to stop both servers.');
}));
function stop(){game.close();server.close(()=>db.close());}
process.once('SIGINT',stop);
process.once('SIGTERM',stop);
