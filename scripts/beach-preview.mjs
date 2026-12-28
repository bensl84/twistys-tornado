// A disposable local preview. Leave the normal game's start world, local
// records, server configuration and service-worker cache untouched.
import {mkdirSync,writeFileSync,copyFileSync} from 'node:fs';
import {resolve,join} from 'node:path';
import {build} from './build.mjs';
const dest=resolve('../Preview-Beach');
mkdirSync(dest,{recursive:true});
for(const asset of ['icon-180.png','icon-192.png','icon-512.png','manifest.webmanifest','metrics-client.js','metrics-config.js']) copyFileSync(asset,join(dest,asset));
const preview=build()
  .replace('app.loop = app.unlocked;', 'app.loop = Discoveries.beach;')
  .replace('localStorage.getItem(k)', 'sessionStorage.getItem("beach-preview-"+k)')
  .replace('localStorage.setItem(k, v)', 'sessionStorage.setItem("beach-preview-"+k, v)')
  .replace("if ('serviceWorker' in navigator", "if (false && 'serviceWorker' in navigator");
writeFileSync(join(dest,'index.html'),preview);

// The second entry point supplies a synthetic completed book of skin
// requirements in a separate session namespace. No existing save is read.
const starter=JSON.stringify({buildings:100,planets:100,combo:25,selected:'Fire',
  wins:[null,'animals','dinos','candy','snow','castle','all']});
const powers=preview.replaceAll('beach-preview-', 'power-preview-')
  .replace("readStore(key, '{}')","readStore(key, "+JSON.stringify(starter)+")");
writeFileSync(join(dest,'Powers.html'),powers);
