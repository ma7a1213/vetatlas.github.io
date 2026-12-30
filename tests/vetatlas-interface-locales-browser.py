"""Isolated mobile browser localization regression. No real network, API quota or writes."""
import asyncio, json, mimetypes, os, re
from pathlib import Path
from urllib.parse import urlsplit,unquote
from playwright.async_api import async_playwright
ROOT=Path(__file__).resolve().parents[1]
ORIGIN='https://vetatlas-i18n.test'
FAKE='https://unit-test.supabase.co'
LANGS={
 'ku':{'home':'VetAtlas — ئینسایکڵۆپیدیای نەخۆشییە ئاژەڵییەکان','species':'گەڕان بەپێی جۆری ئاژەڵ','load':'ڕێنماییەکە بار دەکرێت…','brief':'ڕێڕەوی گەشتکردن','symptoms':'نیشانە کلینیکییەکان','diagnosis':'دەستنیشانکردنی نەخۆشی','print':'چاپی نەخۆشی / PDF','disclaimer':'تەنها بۆ فێربوون. پرسیار لە ڤێتەرینەرێکی مۆڵەتدار بکە.','compare':'بەراوردکردنی دوو نەخۆشی','checker':'پشکنینی نیشانە','ai':'یاریدەدەری ژیری دەستکرد','aiIntro':'پرسیاری گشتی دەربارەی سەگ و پشیلە','case':'فۆڕمی کەیسی کلینیکی'},
 'ar':{'home':'VetAtlas — موسوعة الأمراض البيطرية','species':'تصفّح حسب نوع الحيوان','load':'جارٍ تحميل الدليل…','brief':'مسار التنقل','symptoms':'العلامات السريرية والأعراض','diagnosis':'التشخيص','print':'طباعة المرض / PDF','disclaimer':'للتعليم فقط. استشر طبيباً بيطرياً مرخّصاً.','compare':'قارن بين مرضين','checker':'فاحص الأعراض','ai':'مساعد الذكاء الاصطناعي','aiIntro':'اطرح أسئلة عامة عن الكلاب والقطط','case':'استمارة الحالة السريرية'}
}
async def main():
 async with async_playwright() as p:
  for lang,t in LANGS.items():
   browser=await p.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH','/tmp/chromium'),headless=True,args=['--no-sandbox','--disable-dev-shm-usage','--single-process','--no-zygote','--disable-gpu'])
   page=await browser.new_page(viewport={'width':320,'height':760},is_mobile=True,has_touch=True,service_workers='block')
   errors=[];page.on('pageerror',lambda err:errors.append(str(err)))
   release=asyncio.Event(); writes=[]; provider=[]
   await page.add_init_script(f'localStorage.setItem("vetatlas.lang",{json.dumps(lang)}); window.print=()=>{{window.printed=true;}};')
   headers={'access-control-allow-origin':ORIGIN,'access-control-allow-headers':'*','access-control-allow-methods':'GET,OPTIONS','content-type':'application/json'}
   async def router(route):
    u=urlsplit(route.request.url)
    if route.request.url.startswith(FAKE+'/'):
     if route.request.method=='OPTIONS':return await route.fulfill(status=204,headers=headers,body='')
     if route.request.method!='GET':writes.append((route.request.method,u.path));return await route.fulfill(status=403,headers=headers,body='{}')
     if u.path=='/rest/v1/conditions':return await route.fulfill(status=200,headers=headers,body='[]')
     if u.path=='/functions/v1/vetatlas-ai':
      provider.append('status');return await route.fulfill(status=200,headers=headers,body=json.dumps({'enabled':False,'personal':False,'images':False}))
     return await route.fulfill(status=404,headers=headers,body='{}')
    if not route.request.url.startswith(ORIGIN+'/'):return await route.abort()
    rel=unquote(u.path).lstrip('/') or 'index.html'
    if rel=='supabase-config.js':return await route.fulfill(status=200,content_type='application/javascript',body="window.SUPABASE_CONFIG={url:'https://unit-test.supabase.co',anonKey:'sb_publishable_isolated_fixture'};")
    f=(ROOT/rel).resolve()
    if rel in ('data.compact.json','data.json'):await release.wait()
    if f.is_relative_to(ROOT) and f.is_file():return await route.fulfill(status=200,content_type=mimetypes.guess_type(rel)[0] or 'application/octet-stream',body=f.read_bytes())
    return await route.fulfill(status=404,body='not found')
   await page.route('**/*',router)
   await page.goto(ORIGIN+'/',wait_until='domcontentloaded')
   await page.locator('html[dir=rtl]').wait_for();assert await page.locator('#journal-title').inner_text()==t['home']
   assert await page.locator('.journal-shell .home-species').get_attribute('aria-label')==t['species']
   assert await page.locator('.journal-shell [data-i18n=loading]').inner_text()==t['load']
   release.set();await page.locator('#home-search').wait_for(timeout=20000)
   assert await page.locator('#journal-title').inner_text()==t['home']
   assert 'VetAtlas' in await page.locator('#brand-about-title').inner_text()
   assert len(await page.locator('#brand-about-title + p').inner_text())>100
   assert await page.locator('.footer-disclaimer .disclaimer-english').inner_text()==t['disclaimer']
   assert await page.locator('html').get_attribute('lang')==lang
   assert await page.evaluate('document.documentElement.scrollWidth<=innerWidth+1')
   await page.locator('.animal-card[data-species=dog]').click()
   await page.locator('#list-search').wait_for()
   assert await page.locator('.breadcrumbs').get_attribute('aria-label')==t['brief']
   assert await page.locator('.disease-card').count()>0
   await page.locator('#list-search').fill('atopic')
   await page.locator('.disease-card').filter(has_text=re.compile('atopic',re.I)).first.wait_for(timeout=10000)
   await page.evaluate("location.hash='/disease/dog/dog-atopic-dermatitis'")
   await page.locator('#symptoms-title').wait_for(state='attached')
   assert await page.locator('#symptoms-title').inner_text()==t['symptoms']
   assert await page.locator('#diagnosis-title').inner_text()==t['diagnosis']
   assert t['print'] in await page.locator('[data-study-print]').first.inner_text()
   assert await page.locator('.print-disclaimer').inner_text()==t['disclaimer']+' — VetAtlas'
   assert await page.locator('.detail-figure img').count()==0
   await page.locator('[data-study-print]').first.click();assert await page.evaluate('window.printed===true')
   await page.locator('.case-sheet').wait_for(timeout=20000)
   assert t['case'] in await page.locator('.case-sheet').inner_text()
   assert await page.locator('.case-sheet').get_attribute('dir')=='rtl'
   await page.evaluate("location.hash='/compare'");await page.locator('#compare-left').wait_for()
   assert await page.locator('main h1').inner_text()==t['compare']
   assert await page.locator('.breadcrumbs').get_attribute('aria-label')==t['brief']
   await page.locator('#compare-left').select_option('dog:dog-atopic-dermatitis')
   await page.locator('#compare-right').select_option('cat:cat-periodontal-disease')
   await page.locator('.compare-column').first.wait_for()
   await page.evaluate("location.hash='/checker'");await page.locator('#checker-filter').wait_for()
   assert await page.locator('main h1').inner_text()==t['checker']
   await page.locator('[data-checker-animal=dog]').click()
   await page.locator('input[data-symptom]').first.check()
   await page.evaluate("location.hash='/account'");await page.locator('#login-user').wait_for()
   assert re.search('[\u0600-\u06ff]',await page.locator('label[for=login-user]').inner_text())
   await page.evaluate("location.hash='/assistant'");await page.locator('main h1').wait_for()
   await page.get_by_text(t['aiIntro'],exact=False).wait_for(timeout=20000)
   assert await page.locator('main h1').inner_text()==t['ai']
   assert await page.evaluate('document.documentElement.scrollWidth<=innerWidth+1')
   await page.evaluate("location.hash='/'");await page.locator('#home-search').wait_for()
   await page.locator('#language-select').select_option('en')
   assert await page.locator('html').get_attribute('dir')=='ltr'
   assert await page.locator('#journal-title').inner_text()=='VetAtlas — Veterinary Disease Encyclopedia'
   assert not errors,errors;assert not writes,writes
   print(f'PASS {lang}: delayed shell, localized nav/ARIA/footer, mobile no overflow, species search, disease symptoms/diagnosis headings, gated photos, study print, Case Sheet RTL, compare, checker, admin login, AI status and locale switch. External requests/writes: 0. AI provider generation: 0.')
   await browser.close()
asyncio.run(main())
