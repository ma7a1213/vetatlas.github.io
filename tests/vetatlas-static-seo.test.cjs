'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const { resolve }=require('node:path');
const {buildPages,fetchPublicRows,mergeCatalog,safeURL,selectPublicRecords}=require('../scripts/generate-disease-directory.cjs');
const base=JSON.parse(fs.readFileSync(resolve(__dirname,'../data.json'),'utf8'));
const fresh={
 id:'example-new-record',animal:'poultry',name:{en:'A & B test',ku:'تاقیکردنەوە',ar:'اختبار'},
 summary:{en:'Existing clinical overview with <script> tags escaped.',ku:'پوختە',ar:'ملخص'},
 type:'complex',systems:['digestive'], symptoms:['<img src=x onerror=alert(1)>'],references:[
   {title:'Good source',url:'https://example.org/source?q=1&foo=2'},
   {title:'Reject credentials',url:'https://username:secret@example.org/'},
   {title:'Reject injection',url:'javascript:alert(1)'}
 ]
};
test('individual published pages and directory URLs are real paths, self canonical, and preserve interactive links',()=>{
 const {pages,selected}=buildPages(base,[...base.diseases,fresh]);
 const html=pages.get('disease/poultry/example-new-record/index.html');
 assert(html);
 assert.match(html,/<h1>A &amp; B test<\/h1>/);
 assert.match(html,/rel="canonical" href="https:\/\/vetatlas\.dpdns\.org\/disease\/poultry\/example-new-record\/"/);
 assert.match(html,/property="og:url" content="https:\/\/vetatlas\.dpdns\.org\/disease\/poultry\/example-new-record\/"/);
 assert.match(html,/href="\/#\/disease\/poultry\/example-new-record"/);
 assert.match(html,/lang="ku" dir="rtl"/);
 assert.match(html,/lang="ar" dir="rtl"/);
 assert.doesNotMatch(html,/hreflang=/);
 assert.doesNotMatch(html,/<img src=x|<script> tags|javascript:alert|username:secret/);
 assert.match(html,/https:\/\/example.org\/source\?q=1&amp;foo=2/);
 assert.match(pages.get('poultry-diseases.html'),/href="\/disease\/poultry\/example-new-record\/"/);
 assert.match(pages.get('diseases.html'),/href="\/disease\/poultry\/example-new-record\/"/);
 for(const id of ['dog','cat','cattle','sheep','poultry']) assert.match(pages.get('diseases.html'),new RegExp('href="#'+id+'"'));
 assert.match(pages.get('diseases.html'),/across 5 animal species/);
 const sitemap=pages.get('sitemap.xml');
 assert.equal((sitemap.match(/<loc>/g)||[]).length,selected.length+7);
 assert.doesNotMatch(sitemap,/#/);
 assert.match(sitemap, /<loc>https:\/\/vetatlas\.dpdns\.org\/<\/loc><lastmod>2026-12-30T22:21:58Z<\/lastmod>/);
 assert.equal((sitemap.match(/<lastmod>/g)||[]).length,1);
 assert.equal(pages.has('disease/poultry/unknown/index.html'),false);
});
test('does not synthesize missing localized content or unsafe clinical images',()=>{
 const d={...fresh,name:{en:'Only English'},summary:{en:'Existing overview'},image:'https://outside.invalid/pic.png',imageAlt:'Not verified',imageCredit:{graphic:false}};
 const html=buildPages(base,[d]).pages.get('disease/poultry/example-new-record/index.html');
 assert.doesNotMatch(html,/lang="ku"|lang="ar"|<figure>|outside\.invalid/);
});
test('rejects duplicate keys, path escape, missing titles/summaries',()=>{
 assert.throws(()=>selectPublicRecords(base,[fresh,fresh]),/Duplicate/);
 for(const d of [{...fresh,id:'../../bad'},{...fresh,name:''},{...fresh,summary:''}]) assert.throws(()=>selectPublicRecords(base,[d]),/Missing or unsafe/);
});
test('cloud published overlay replaces stale body, moved records and tombstones, never adds non-disease kinds',()=>{
 const existing=base.diseases[0];
 const rows=[{...fresh}, {...existing,deleted:true}, {...base.diseases[1],animal:'poultry'}, {id:'anything',animal:'dog',kind:'private',name:'Do not publish',summary:'Never'}];
 const merged=mergeCatalog(base,rows);
 assert(!merged.some(x=>x.id===existing.id));
 assert(merged.some(x=>x.id===fresh.id));
 assert(!merged.some(x=>x.id==='anything'));
 const moved=merged.filter(x=>x.id===base.diseases[1].id);
 assert.equal(moved.length,1);assert.equal(moved[0].animal,'poultry');
});
test('network uses only public projected fields, rejects privileged key and failed pages',async()=>{
 const cfg="url: 'https://publiccatalog.supabase.co', anonKey: 'sb_publishable_example'";
 const rows=await fetchPublicRows(cfg,async(url,options)=>{
   const projection=url.searchParams.get('select');
   assert.match(projection,/name:data->name/);
   assert.doesNotMatch(projection,/image:data|diagnosis:data|treatment:data|_vetatlas_rev/);
   assert.equal(options.redirect,'error');
   assert.equal(options.headers.apikey,'sb_publishable_example');
   return {ok:true,json:async()=>[fresh]};
 });
 assert.deepEqual(rows,[fresh]);
 await assert.rejects(fetchPublicRows(cfg,async()=>({ok:false,status:403})),/HTTP 403/);
 await assert.rejects(fetchPublicRows(cfg,async()=>({ok:true,json:async()=>[]})),/no disease rows/);
 const privileged='header.'+Buffer.from(JSON.stringify({role:'service_role'})).toString('base64url')+'.sig';
 await assert.rejects(fetchPublicRows(cfg.replace('sb_publishable_example',privileged),()=>assert.fail('Never fetch')),/anon role/);
 assert.equal(safeURL('doi:10.1000/example'),'https://doi.org/10.1000/example');
});

test('static differential links use only unique same-species exact titles and aliases',()=>{
 const mk=(id,animal,name,aliases=[])=>({...fresh,id,animal,name:{en:name},aliases,summary:{en:'Clinical overview of '+name}});
 const current={...mk('current','dog','Current disease'),differentials:[' Target disorder ','Known Alias','Cat-only disorder','Shared alias','Current disease','Target','<img src=x onerror=alert(1)>','Long name']};
 const records=[current,mk('target','dog','Target disorder',['Known Alias']),mk('cat-only','cat','Cat-only disorder'),
   mk('cat-target','cat','Target disorder'),mk('a','dog','Different diagnosis A',['Shared alias']),
   mk('b','dog','Different diagnosis B',['Shared alias']),mk('long-name','dog','Long name (special form)')];
 const {pages}=buildPages(base,records);
 const html=pages.get('disease/dog/current/index.html');
 const body=html.match(/<h2>Differential diagnoses<\/h2>([\s\S]*?)<\/section>/)[1];
 assert.match(body,/<a href="\/disease\/dog\/target\/">Target disorder<\/a>/);
 assert.match(body,/<a href="\/disease\/dog\/target\/">Known Alias<\/a>/);
 for(const label of ['Cat-only disorder','Shared alias','Current disease','Target','Long name']) assert(body.includes('<li>'+label+'</li>'));
 assert.equal((body.match(/<a href=/g)||[]).length,2);
 assert.match(body,/&lt;img src=x onerror=alert\(1\)&gt;/);
 assert.doesNotMatch(body,/<img src=x/);
 for(const href of [...body.matchAll(/href="([^"]+)"/g)].map(m=>m[1])) assert(pages.has(href.slice(1)+'index.html'));
});
test('only duplicate meta descriptions are disambiguated, without changing visible summaries',()=>{
 const mk=(id,animal,name,summary)=>({...fresh,id,animal,name:{en:name},summary:{en:summary}});
 const rows=[mk('shared-one','dog','Dog example','Shared clinical summary.'),mk('shared-two','cat','Cat example','Shared clinical summary.'),mk('unique','dog','Unique example','Unique clinical summary.')];
 const {pages}=buildPages(base,rows);
 const a=pages.get('disease/dog/shared-one/index.html'), b=pages.get('disease/cat/shared-two/index.html'), c=pages.get('disease/dog/unique/index.html');
 assert.match(a,/<meta name="description" content="Dog example · Dogs: Shared clinical summary.".*?>/);
 assert.match(b,/<meta name="description" content="Cat example · Cats: Shared clinical summary.".*?>/);
 assert.match(c,/<meta name="description" content="Unique clinical summary.".*?>/);
 for(const page of [a,b]) assert.match(page,/<p class="standfirst">Shared clinical summary.<\/p>/);
});

test('eligible static clinical photos are inert until opened; graphic photos remain excluded from static preview',()=>{
 const picture={...fresh,image:'images/valid-photo.webp',imageAlt:'Verified clinical fixture',imageCredit:{graphic:false,source:'https://example.org/source',author:'Fixture Author',license:'CC BY 4.0',licenseUrl:'https://creativecommons.org/licenses/by/4.0/'}};
 const get=d=>buildPages(base,[d]).pages.get('disease/poultry/example-new-record/index.html');
 const nonGraphic=get(picture);
 assert.match(nonGraphic,/<details data-vet-static-photo><summary>Show clinical image<\/summary><template><figure><img data-vet-photo-src="\/images\/valid-photo.webp"/);
 assert.match(nonGraphic,/<\/figure><\/template><noscript><p><a href="\/images\/valid-photo.webp">Open clinical image<\/a>/);
 assert.match(nonGraphic,/static-photo\.js\?v=20261225-all-photo-gate/);
 assert.doesNotMatch(nonGraphic.replace(/<template>[\s\S]*?<\/template>/g,''),/<figure><img/);
 assert.doesNotMatch(get({...picture,imageCredit:{...picture.imageCredit,graphic:true}}),/valid-photo\.webp|data-vet-static-photo/);
});
