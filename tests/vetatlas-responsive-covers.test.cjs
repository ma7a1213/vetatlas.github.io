'use strict';
const fs=require('node:fs');const path=require('node:path');const test=require('node:test');const assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..');const read=(file)=>fs.readFileSync(path.join(root,file),'utf8');
test('decorative narrow-screen species covers use smaller matching WebPs without unconditional route preloads and remain offline-safe',()=>{
 const html=read('index.html'),css=read('style.css'),min=read('style.min.css'),worker=read('sw.js');
 for (const sp of ['dog','cat','cattle','sheep','poultry']){
  const orig=`images/journal/${sp}.webp`,small=`images/journal/${sp}-mobile.webp`;
  const original=fs.readFileSync(path.join(root,orig)),mobile=fs.readFileSync(path.join(root,small));
  assert.equal(mobile.subarray(8,12).toString(),'WEBP');assert(mobile.length<original.length*.8);
  assert(!html.includes(`href="${small}"`));assert(!html.includes(`href="${orig}"`));
  assert(css.includes(small));assert(min.includes(small));assert(worker.includes(`'/${small}'`));assert(worker.includes(`'/${orig}'`));
 }
 assert(worker.includes("2026-12-25-clinical-locales-1"));assert(html.includes('20261225-clinical-locales'));
});
