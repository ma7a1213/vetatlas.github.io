"""Isolated clinical photo presentation regression: no live database or writes."""
import asyncio,base64,io,json,mimetypes,os,re
from pathlib import Path
from urllib.parse import urlsplit,unquote,parse_qs
from PIL import Image
from playwright.async_api import async_playwright
ROOT=Path(__file__).resolve().parents[1];ORIGIN='https://vetatlas-photo.test';FAKE='https://unit-test.supabase.co'
source=next(d for d in json.loads((ROOT/'data.json').read_text())['diseases'] if d['animal']=='dog')
b=io.BytesIO();Image.new('RGB',(64,48),(30,110,62)).save(b,'PNG');img='data:image/png;base64,'+base64.b64encode(b.getvalue()).decode()
ident='isolated-photo-example';fixture={**source,'id':ident,'animal':'dog','name':{'en':'Anal sac photo (isolated fixture)'},'image':img,'imageAlt':'Isolated color fixture','imageCredit':{'graphic':True,'source':'https://example.org/photo','author':'Fixture','license':'Test','licenseUrl':'https://example.org/license'}}
async def main():
 async with async_playwright() as p:
  engine=os.environ.get('PHOTO_TEST_ENGINE','chromium'); browser=await (p.webkit.launch(headless=True) if engine=='webkit' else p.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH','/tmp/chromium'),headless=True,args=['--no-sandbox','--disable-dev-shm-usage','--single-process','--no-zygote','--disable-gpu'])); page=await browser.new_page(viewport={'width':390,'height':844},service_workers='block'); errors=[];page.on('pageerror',lambda error:errors.append(str(error)));photorequests=[];mode={'fail':True}; methods=[]
  headers={'access-control-allow-origin':ORIGIN,'access-control-allow-headers':'*','access-control-allow-methods':'GET,OPTIONS','content-type':'application/json'}
  async def router(route):
   url=urlsplit(route.request.url)
   if route.request.url.startswith(FAKE+'/'):
    methods.append(route.request.method)
    if route.request.method=='OPTIONS':return await route.fulfill(status=204,headers=headers,body='')
    if route.request.method!='GET':return await route.fulfill(status=403,headers=headers,body='{}')
    if url.path!='/rest/v1/conditions':return await route.fulfill(status=404,headers=headers,body='{}')
    params=parse_qs(url.query); select=params.get('select',[''])[0]
    if select=='image:data->>image':
     photorequests.append(params.get('id'))
     if mode['fail']:mode['fail']=False;return await route.fulfill(status=403,headers=headers,body='{"message":"simulated image failure"}')
     return await route.fulfill(status=200,headers=headers,body=json.dumps({'image':img}))
    if select=='id':result=[{'id':ident}]
    else:
     result={'id':ident,'animal':'dog'}
     for alias,key in re.findall(r'(f\d+):data->(\w+)',select):result[alias]=fixture.get(key)
     result=[result]
    return await route.fulfill(status=200,headers=headers,body=json.dumps(result))
   if not route.request.url.startswith(ORIGIN+'/'):return await route.abort()
   path=unquote(url.path).lstrip('/') or 'index.html'
   if path=='supabase-config.js':return await route.fulfill(status=200,content_type='application/javascript',body="window.SUPABASE_CONFIG={url:'https://unit-test.supabase.co',anonKey:'sb_publishable_isolated_fixture'};")
   f=(ROOT/path).resolve()
   if f.is_relative_to(ROOT) and f.is_file():return await route.fulfill(status=200,content_type=mimetypes.guess_type(path)[0] or 'application/octet-stream',body=f.read_bytes())
   return await route.fulfill(status=404,body='not found')
  await page.route('**/*',router);await page.goto(ORIGIN+'/#/dog?q=isolated%20fixture'); card=page.locator('.disease-card').filter(has_text='Anal sac photo (isolated fixture)');await card.wait_for(timeout=30000)
  assert await card.locator('summary').is_visible();assert await card.locator('img').count()==0;assert photorequests==[],photorequests
  await card.locator('summary').click();
  try: await card.get_by_role('button',name='Try again').wait_for(timeout=10000)
  except Exception: print('DEBUG',photorequests,await card.inner_text(),await card.locator('details').get_attribute('open'),errors);raise
  assert len(photorequests)==1
  await card.get_by_role('button',name='Try again').click();await card.locator('img').wait_for(timeout=20000);await card.locator('img').evaluate('(i)=>i.decode()');assert await card.locator('img').evaluate('(i)=>i.naturalWidth')==64
  assert len(photorequests)==2
  await page.locator('#show-graphic-photos').check();await card.locator('img').wait_for();await card.locator('img').evaluate('(i)=>i.decode()');assert await card.locator('details').count()==0;assert len(photorequests)==2
  await card.get_by_role('link',name='View full entry').click();await page.locator('.detail-figure img').wait_for(timeout=20000);await page.locator('.detail-figure img').evaluate('(i)=>i.decode()');assert await page.locator('.detail-figure img').get_attribute('loading')=='eager';assert await page.locator('.detail-figure img').get_attribute('fetchpriority')=='high';assert len(photorequests)==2
  assert await page.get_by_text('Fixture',exact=True).count()>0;assert await page.evaluate("localStorage.getItem('vetatlas.showGraphicPhotos')")=='true'
  await page.goto(ORIGIN+'/#/dog?q=isolated%20fixture');await page.locator('#show-graphic-photos').wait_for();assert await page.locator('#show-graphic-photos').is_checked();await page.locator('#show-graphic-photos').uncheck();assert await card.locator('summary').is_visible();assert not await card.locator('img').is_visible() if await card.locator('img').count() else True
  assert not errors,errors; assert all(m in ('GET','OPTIONS') for m in methods),methods
  print('PASS: default graphic disclosure, no hidden fetch, explicit reveal, retry on image failure, decoded image, opt-in persistent, exact detail cache reuse and priority, source credit, no errors or writes.')
  await browser.close()
asyncio.run(main())
