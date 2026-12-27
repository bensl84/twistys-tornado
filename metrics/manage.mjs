import { existsSync } from 'node:fs';
import { openStore, setCollectionPaused } from './server.mjs';

const action=process.argv[2], path=process.env.METRICS_DB_PATH;
if(!['status','pause','resume'].includes(action)||!path||!existsSync(path)){
  console.error('Set METRICS_DB_PATH to an existing collector database and pass status, pause, or resume.');
  process.exit(1);
}
const db=openStore(path);
try{
  if(action!=='status')setCollectionPaused(db,action==='pause');
  const paused=db.prepare('SELECT paused FROM collection_control WHERE id=1').get().paused===1;
  console.log(JSON.stringify({paused}));
}finally{db.close();}
