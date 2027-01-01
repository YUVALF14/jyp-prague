import {stampRelease} from './runtime-fingerprint.mjs';
import {readFileSync,writeFileSync} from 'node:fs';
const assets={html:stampRelease(readFileSync('worker/page.html','utf8'))};
for(const name of ['prague.webp','omer.jpg','share-launch-v1.jpg','share-network-v2.jpg','share-networking-v3.jpg','share-networking-brunch-2027-01-30.jpg','brand-icon.png','favicon.png','apple-touch-icon.png']){
  assets['/'+name]=readFileSync('worker/'+name,'base64');
}
const worker=readFileSync('worker/index.js','utf8').replace('/*ASSETS*/ {}',()=>JSON.stringify(assets));
writeFileSync('dist/server/index.js',worker);
