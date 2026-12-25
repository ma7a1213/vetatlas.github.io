"""Isolated actual-browser test of source-bound clinical localization. No production records/writes."""
import asyncio,base64,hashlib,io,json,mimetypes,os
from pathlib import Path
from urllib.parse import urlsplit,unquote
from PIL import Image
from playwright.async_api import async_playwright
ROOT=Path(__file__).resolve().parents[1];ORIGIN='https://vetatlas-locale.test'
base=json.loads((ROOT/'data.json').read_text());source=next(d for d in base['diseases'] if d['animal']=='dog')
a={**source,'id':'locale-fixture-a','animal':'dog','name':{'en':'Locale fixture A','ku':'نەخۆشیی تاقیکردنەوە A','ar':'مرض تجريبي A'},'summary':{'en':'Recorded summary.','ku':'پوختەی تاقیکردنەوە','ar':'ملخص تجريبي'},'diagnosis':'Recorded diagnosis from examination.','treatment':'Current cautious treatment (no changed dose).','symptoms':['Recorded sign A','Recorded sign B'],'emergencySigns':['Urgent clinical assessment.'],'differentials':['Locale fixture B','Unlinked diagnosis'],'diagnosisFooter':{'en':'Existing footer','ku':'تێبینیی کۆن','ar':'ملاحظة موجودة'},'image':'images/locale-fixture.png','imageAlt':'Color fixture','imageCredit':{'graphic':False,'source':'https://example.org/photo','author':'Test fixture','license':'CC BY 4.0','licenseUrl':'https://creativecommons.org/licenses/by/4.0/'}}
b={**source,'id':'locale-fixture-b','animal':'dog','name':{'en':'Locale fixture B','ku':'نەخۆشیی تاقیکردنەوە B','ar':'مرض تجريبي B'},'diagnosis':'Untranslated comparison diagnosis.','image':''}
base['diseases'] += [a,b]
def digest(value):return hashlib.sha256(json.dumps(value,ensure_ascii=False,separators=(',',':')).encode()).hexdigest()
def entry(field,text):return {'source':digest(a[field]),'text':text}
def overlay(lang):
 return {'version':1,'lang':lang,'animal':'dog','id':a['id'],'fields':{
  'diagnosis':entry('diagnosis','دەستنیشانکردن لە پشکنینەوە' if lang=='ku' else 'التشخيص من الفحص المسجل'),
  'symptoms':entry('symptoms',['نیشانەی یەکەم','نیشانەی دووەم'] if lang=='ku' else ['العلامة الأولى','العلامة الثانية']),
  'emergencySigns':entry('emergencySigns',['پشکنینی کلینیکیی پەلەدار'] if lang=='ku' else ['تقييم سريري عاجل']),
  'differentials':entry('differentials',['هەڵبژاردەی B','ناوی بێ بەستەر'] if lang=='ku' else ['التشخيص B','تشخيص غير مرتبط']),
  'treatment':{'source':digest('Older treatment'), 'text':'MUST NOT DISPLAY STALE'}
 }}
bio=io.BytesIO();Image.new('RGB',(64,48),(30,110,62)).save(bio,'PNG');png=bio.getvalue()
async def main():
 async with async_playwright() as p:
  engine=os.environ.get('LOCALE_TEST_ENGINE','chromium')
  browser=await (p.webkit.launch(headless=True) if engine=='webkit' else p.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH','/tmp/chromium'),headless=True,args=['--no-sandbox','--disable-dev-shm-usage','--single-process','--no-zygote','--disable-gpu']))
  page=await browser.new_page(viewport={'width':390,'height':844},service_workers='block',is_mobile=True,has_touch=True)
  errors=[];page.on('pageerror',lambda error:errors.append(str(error)));calls=[];assets=[];release=asyncio.Event();requested=asyncio.Event()
  async def router(route):
   url=urlsplit(route.request.url)
   if not route.request.url.startswith(ORIGIN+'/'):return await route.abort()
   path=unquote(url.path).lstrip('/') or 'index.html'
   if path=='supabase-config.js':return await route.fulfill(status=200,content_type='application/javascript',body='window.SUPABASE_CONFIG=null;')
   if path in ('data.json','data.compact.json'):return await route.fulfill(status=200,content_type='application/json',body=json.dumps(base))
   if path=='images/locale-fixture.png':
    assets.append(path);return await route.fulfill(status=200,content_type='image/png',body=png)
   if path.startswith('clinical-locales/'):
    calls.append(path)
    if path=='clinical-locales/index.json':d={'version':1,'records':{'ku':['dog/locale-fixture-a'],'ar':['dog/locale-fixture-a']}}
    elif path=='clinical-locales/ku/dog/locale-fixture-a.json':
     requested.set();await release.wait();d=overlay('ku')
    elif path=='clinical-locales/ar/dog/locale-fixture-a.json':d=overlay('ar')
    else:raise AssertionError('Unexpected locale fetch '+path)
    return await route.fulfill(status=200,content_type='application/json',body=json.dumps(d,ensure_ascii=False))
   if path=='clinical-localization.js':calls.append(path)
   f=(ROOT/path).resolve()
   if f.is_relative_to(ROOT) and f.is_file():return await route.fulfill(status=200,content_type=mimetypes.guess_type(path)[0] or 'application/octet-stream',body=f.read_bytes())
   return await route.fulfill(status=404,body='not found')
  await page.route('**/*',router)
  await page.goto(ORIGIN+'/#/disease/dog/'+a['id'])
  diagnosis=page.locator('#main [data-clinical-field="diagnosis"]');await diagnosis.wait_for(state='attached')
  assert a['diagnosis']==await diagnosis.text_content();assert calls==[] and assets==[],(calls,assets)
  assert await page.locator('.clinical-translation-note').count()==0
  await page.locator('#language-select').evaluate("(el)=>{el.value='ku';el.dispatchEvent(new Event('change'))}")
  await asyncio.wait_for(requested.wait(),timeout=15)
  assert a['diagnosis'] in await diagnosis.text_content()
  assert await diagnosis.get_attribute('lang')=='en'
  assert await diagnosis.locator('.clinical-translation-note').count()==1
  # Explicit click on photo while translation record is delayed; translation must never reset its DOM.
  photo=page.locator('.catalog-graphic > summary');await photo.click()
  image=page.locator('.detail-figure img');await image.wait_for(timeout=20000);await image.evaluate("(i)=>{i.dataset.fixtureIdentity='keep'}")
  await image.evaluate('(i)=>i.decode()');assert len(assets)==1
  release.set()
  await page.locator('[data-clinical-field="diagnosis"][data-clinical-translated="true"]').wait_for(state='attached')
  assert await diagnosis.text_content()=='دەستنیشانکردن لە پشکنینەوە'
  assert await diagnosis.get_attribute('lang')=='ku' and await diagnosis.get_attribute('dir')=='rtl'
  assert await image.get_attribute('data-fixture-identity')=='keep' and len(assets)==1
  assert await page.locator('[data-clinical-field="treatment"] .clinical-translation-note').count()==1
  assert a['treatment'] in await page.locator('[data-clinical-field="treatment"]').text_content()
  assert 'MUST NOT DISPLAY STALE' not in await page.locator('body').text_content()
  dd=page.locator('[data-clinical-field="differentials"]');assert await dd.get_attribute('lang')=='ku'
  link=dd.locator('a');assert await link.get_attribute('href')=='#/disease/dog/locale-fixture-b'
  assert 'هەڵبژاردەی B' in await link.text_content()
  assert await page.locator('[data-clinical-field="diagnosisFooter"]').text_content()=='تێبینیی کۆن'
  # Print is same DOM: translated current and marked stale values remain available.
  await page.emulate_media(media='print');assert 'دەستنیشانکردن لە پشکنینەوە' in await page.locator('.study-printable').text_content();await page.emulate_media(media='screen')
  # Compare updates localized selected field, leaves unlisted original explicit; no 404/fetch for unlisted.
  await page.evaluate("location.hash='#/compare?left=dog%3Alocale-fixture-a&right=dog%3Alocale-fixture-b'")
  cols=page.locator('.compare-column');await cols.nth(1).wait_for()
  await cols.nth(0).locator('[data-clinical-field="diagnosis"][data-clinical-translated="true"]').wait_for(state='attached')
  assert 'دەستنیشانکردن' in await cols.nth(0).locator('[data-clinical-field="diagnosis"]').text_content()
  assert 'Untranslated comparison diagnosis.' in await cols.nth(1).locator('[data-clinical-field="diagnosis"]').text_content()
  assert await cols.nth(1).locator('[data-clinical-field="diagnosis"] .clinical-translation-note').count()==1
  # Switch Arabic; no KU text wrongly remaining and the original compare dropdowns remain usable.
  await page.locator('#language-select').evaluate("(el)=>{el.value='ar';el.dispatchEvent(new Event('change'))}")
  await cols.nth(0).locator('[data-clinical-field="diagnosis"][lang="ar"]').wait_for(state='attached')
  assert 'التشخيص من الفحص المسجل'==await cols.nth(0).locator('[data-clinical-field="diagnosis"]').text_content()
  assert await page.locator('html').get_attribute('dir')=='rtl'
  assert 'clinical-locales/ar/dog/locale-fixture-a.json' in calls
  assert not any('locale-fixture-b.json' in c for c in calls)
  # English switch restores exact original and no more locale requests.
  before=list(calls);await page.locator('#language-select').evaluate("(el)=>{el.value='en';el.dispatchEvent(new Event('change'))}")
  assert a['diagnosis']==await cols.nth(0).locator('[data-clinical-field="diagnosis"]').text_content()
  assert await page.locator('.clinical-translation-note').count()==0;assert calls==before
  assert not errors,errors
  print(f'PASS {engine}: lazy KU/AR detail/compare, stale field marked English, original differential target, native footer, print text, preserved opened photo DOM, no English/unlisted requests, RTL and language switch; no errors or writes.')
  await browser.close()
asyncio.run(main())
