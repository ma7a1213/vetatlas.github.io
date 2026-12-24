'use strict';
// The checked-in outputs make GitHub Pages deployment buildless.
// No network, credentials, live data or provider calls are needed for this build.
const { transformSync } = require('esbuild');
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
for (const [source,target,loader] of [['app.js','app.min.js','js'],['style.css','style.min.css','css']]) {
  const input = fs.readFileSync(path.join(root,source),'utf8');
  const out = transformSync(input,{loader,minify:true,target:'es2022',legalComments:'inline',charset:'utf8'}).code;
  fs.writeFileSync(path.join(root,target),out);
  console.log(source,Buffer.byteLength(input),'→',target,Buffer.byteLength(out),'bytes');
}
const input = fs.readFileSync(path.join(root,'data.json'),'utf8');
const compact = JSON.stringify(JSON.parse(input));
fs.writeFileSync(path.join(root,'data.compact.json'),compact);
console.log('data.json',Buffer.byteLength(input),'→ data.compact.json',Buffer.byteLength(compact),'bytes');
