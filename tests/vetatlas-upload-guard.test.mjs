import test from 'node:test';import assert from 'node:assert/strict';
import {rasterMime,validateRasterUpload} from '../upload-guard.js';
const png=new Uint8Array([137,80,78,71,13,10,26,10,0,0,0,0,0,0,0,0]);
const file=(v,type='image/png')=>new Blob([v],{type});
const decode=async()=>({width:100,height:100});
test('raster upload verifies actual signature and decodable bounded dimensions instead of trusting MIME alone',async()=>{
 assert.equal(rasterMime(png),'image/png');assert.equal(await validateRasterUpload(file(png),decode),true);
 await assert.rejects(validateRasterUpload(file('<svg onload="alert(1)">'),decode),/type/);
 await assert.rejects(validateRasterUpload(file(png,'image/jpeg'),decode),/type/);
 await assert.rejects(validateRasterUpload(file(png,'image/svg+xml'),decode),/type/);
 await assert.rejects(validateRasterUpload(file(new Uint8Array(5*1024*1024+1)),decode),/size/);
 await assert.rejects(validateRasterUpload(file(png),async()=>{throw Error('corrupt')}),/type/);
 await assert.rejects(validateRasterUpload(file(png),async()=>({width:100000,height:100000})),/dimensions/);
});
