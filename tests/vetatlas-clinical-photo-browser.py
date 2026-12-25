"""Isolated mobile clinical-photo disclosure/regression. No live DB or writes."""
import asyncio,base64,io,json,mimetypes,os,re,subprocess
from pathlib import Path
from urllib.parse import urlsplit,unquote,parse_qs
from PIL import Image
from playwright.async_api import async_playwright
ROOT=Path(__file__).resolve().parents[1];ORIGIN='https://vetatlas-photo.test';FAKE='https://unit-test.supabase.co'
base=json.loads((ROOT/'data.json').read_text());source=next(d for d in base['diseases'] if d['animal']=='dog')
b=io.BytesIO();Image.new('RGB',(64,48),(30,110,62)).save(b,'PNG');png=b.getvalue();img='data:image/png;base64,'+base64.b64encode(png).decode()
def fixture(kind,graphic,bundled=False):
 ident=f'isolated-{kind}-photo'; name=f'Isolated fixture {kind} photo'
 return {**source,'id':ident,'animal':'dog','name':{'en':name,'ku':name,'ar':name},'image':f'images/{ident}.png' if bundled else img,'imageAlt':f'Isolated {kind} color fixture','imageCredit':{'graphic':graphic,'source':'https://example.org/photo','author':'Fixture','license':'CC BY 4.0','licenseUrl':'https://creativecommons.org/licenses/by/4.0/','width':64,'height':48}}
cloud=[fixture('normal',False),fixture('graphic',True)]
bundled=[fixture('bundled-normal',False,True),fixture('bundled-graphic',True,True)]
base['diseases']+=bundled
static=fixture('static',False,True)
static_html=subprocess.check_output(['node','-e',"const fs=require('fs');const gen=require('./scripts/generate-disease-directory.cjs');const base=JSON.parse(fs.readFileSync('data.json'));const d=JSON.parse(fs.readFileSync(0,'utf8'));process.stdout.write(gen.buildPages(base,[d]).pages.get('disease/dog/'+d.id+'/index.html'));"],cwd=ROOT,input=json.dumps(static).encode())
async def main():
 async with async_playwright() as p:
  engine=os.environ.get('PHOTO_TEST_ENGINE','chromium')
  browser=await (p.webkit.launch(headless=True) if engine=='webkit' else p.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH','/tmp/chromium'),headless=True,args=['--no-sandbox','--disable-dev-shm-usage','--single-process','--no-zygote','--disable-gpu']))
  page=await browser.new_page(viewport={'width':390,'height':844},service_workers='block',is_mobile=True,has_touch=True)
  errors=[];page.on('pageerror',lambda error:errors.append(str(error)));photos=[];assets=[];mode={'fail':True};methods=[]
  headers={'access-control-allow-origin':ORIGIN,'access-control-allow-headers':'*','access-control-allow-methods':'GET,OPTIONS','content-type':'application/json'}
  async def router(route):
   url=urlsplit(route.request.url)
   if route.request.url.startswith(FAKE+'/'):
    methods.append(route.request.method)
    if route.request.method=='OPTIONS':return await route.fulfill(status=204,headers=headers,body='')
    if route.request.method!='GET':return await route.fulfill(status=403,headers=headers,body='{}')
    if url.path!='/rest/v1/conditions':return await route.fulfill(status=404,headers=headers,body='{}')
    params=parse_qs(url.query);select=params.get('select',[''])[0]
    if select=='image:data->>image':
     ident=params.get('id',[''])[0].removeprefix('eq.');photos.append(ident)
     assert ident in {d['id'] for d in cloud},ident
     if mode['fail'] and ident==cloud[1]['id']:
      mode['fail']=False;return await route.fulfill(status=403,headers=headers,body='{"message":"simulated image failure"}')
     return await route.fulfill(status=200,headers=headers,body=json.dumps({'image':img}))
    if select=='id':result=[{'id':d['id']} for d in cloud]
    else:
     result=[]
     for d in cloud:
      row={'id':d['id'],'animal':'dog'}
      for alias,key in re.findall(r'(f\d+):data->(\w+)',select):row[alias]=d.get(key)
      result.append(row)
    return await route.fulfill(status=200,headers=headers,body=json.dumps(result))
   if not route.request.url.startswith(ORIGIN+'/'):return await route.abort()
   path=unquote(url.path).lstrip('/') or 'index.html'
   if path=='supabase-config.js':return await route.fulfill(status=200,content_type='application/javascript',body="window.SUPABASE_CONFIG={url:'https://unit-test.supabase.co',anonKey:'sb_publishable_isolated_fixture'};")
   if path in ('data.json','data.compact.json'):return await route.fulfill(status=200,content_type='application/json',body=json.dumps(base))
   if path=='disease/dog/isolated-static-photo/':return await route.fulfill(status=200,content_type='text/html',body=static_html)
   if path in {d['image'] for d in bundled+[static]}:
    assets.append(path);return await route.fulfill(status=200,content_type='image/png',body=png)
   f=(ROOT/path).resolve()
   if f.is_relative_to(ROOT) and f.is_file():return await route.fulfill(status=200,content_type=mimetypes.guess_type(path)[0] or 'application/octet-stream',body=f.read_bytes())
   return await route.fulfill(status=404,body='not found')
  await page.route('**/*',router)
  # Explicit legacy opt-in must no longer bypass the gate.
  await page.add_init_script("localStorage.setItem('vetatlas.showGraphicPhotos','true')")
  await page.goto(ORIGIN+'/#/dog?q=isolated%20fixture')
  cards={d['id']:page.locator('.disease-card').filter(has_text=d['name']['en']) for d in cloud+bundled}
  await cards[cloud[0]['id']].wait_for(timeout=30000)
  for d in cloud+bundled:
   card=cards[d['id']];await card.locator('summary').wait_for()
   assert ('Show graphic clinical image' if d['imageCredit']['graphic'] else 'Show clinical image') in await card.locator('summary').inner_text()
   assert await card.locator('img').count()==0
  assert await page.locator('#show-graphic-photos').count()==0
  await page.wait_for_timeout(500);assert photos==[] and assets==[],(photos,assets)
  # Opening one normal cloud photo may not load any other image.
  async def opened(selector,d):
   await selector.wait_for(timeout=20000);await selector.evaluate('(i)=>i.decode()')
   assert await selector.evaluate('(i)=>i.naturalWidth')==64
   assert await selector.get_attribute('alt')==d['imageAlt']
  d=cloud[0];card=cards[d['id']];await card.locator('summary').click();await opened(card.locator('img'),d);assert photos==[d['id']] and assets==[]
  # Graphic retry scoped to the explicitly opened card.
  d=cloud[1];card=cards[d['id']];await card.locator('summary').click();await card.get_by_role('button',name='Try again').wait_for(timeout=10000)
  assert photos==[cloud[0]['id'],d['id']]
  await card.get_by_role('button',name='Try again').click();await opened(card.locator('img'),d)
  assert photos==[cloud[0]['id'],d['id'],d['id']]
  # Bundled normal and graphic image URLs were never requested until each click.
  for d in bundled:
   card=cards[d['id']];await card.locator('summary').click();await opened(card.locator('img'),d)
  assert assets==[d['image'] for d in bundled]
  # Both article kinds start closed, even with image cache and previous opt-in.
  for d in cloud+bundled:
   await page.evaluate('(id)=>location.hash="/disease/dog/"+id',d['id'])
   summary=page.locator('.catalog-graphic[data-vet-reveal] > summary');await summary.wait_for(timeout=20000)
   assert ('Show graphic clinical image' if d['imageCredit']['graphic'] else 'Show clinical image') in await summary.inner_text()
   assert await page.locator('.detail-figure img').count()==0
   old_photos=list(photos);old_assets=list(assets);await page.wait_for_timeout(200);assert photos==old_photos and assets==old_assets
   await summary.click();image=page.locator('.detail-figure img');await opened(image,d)
   assert await image.get_attribute('loading')=='eager' and await image.get_attribute('fetchpriority')=='high'
   assert await page.locator('.detail-figure figcaption').get_by_text('Fixture',exact=True).count()==1
   assert photos==old_photos
   # The cloud cache reuses the same decoded bytes; bundled URLs may use HTTP cache.
  # Fresh direct article route independently has zero cloud photo requests until click.
  await page.goto(ORIGIN+'/?fresh=1#/disease/dog/'+cloud[0]['id']);await page.locator('.catalog-graphic > summary').wait_for(timeout=20000)
  old=list(photos);await page.wait_for_timeout(300);assert photos==old and await page.locator('.detail-figure img').count()==0
  await page.locator('.catalog-graphic > summary').click();await opened(page.locator('.detail-figure img'),cloud[0]);assert photos==old+[cloud[0]['id']]
  # Localized labels, no auto request even after language re-render.
  for lang,normal,graphic in [('ku','وێنەی کلینیکی پیشان بدە','وێنەی کلینیکی توند پیشان بدە'),('ar','عرض الصورة السريرية','عرض صورة سريرية قد تكون مزعجة')]:
   await page.evaluate('(lang)=>localStorage.setItem("vetatlas.lang",lang)',lang);await page.goto(ORIGIN+'/?language='+lang+'#/dog?q=isolated%20fixture');await cards[cloud[0]['id']].wait_for(timeout=30000)
   assert normal in await cards[cloud[0]['id']].locator('summary').inner_text()
   assert graphic in await cards[cloud[1]['id']].locator('summary').inner_text()
   assert await page.locator('.disease-card img').count()==0
  # Static non-graphic fixture uses an inert template; real network request only on click.
  before_assets=list(assets);await page.goto(ORIGIN+'/disease/dog/isolated-static-photo/')
  await page.locator('details[data-vet-static-photo] > summary').wait_for()
  assert await page.locator('figure img').count()==0;await page.wait_for_timeout(300);assert assets==before_assets
  await page.locator('details[data-vet-static-photo] > summary').click();await opened(page.locator('figure img'),static);assert assets==before_assets+[static['image']]
  assert not errors,errors;assert all(x in ('GET','OPTIONS') for x in methods),methods
  print(f'PASS {engine}: four cloud/bundled normal+graphic cards and detail disclosures, zero automatic photo requests, ignored legacy opt-in, scoped retry, cache, explicit direct detail, priority, alt/credit, KU/AR, static template no hidden request, no errors/writes.')
  await browser.close()
asyncio.run(main())
