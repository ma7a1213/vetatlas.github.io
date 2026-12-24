from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from threading import Thread
from urllib.parse import urlsplit
from pathlib import Path
import os, json, re
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parents[1]
os.chdir(ROOT)
version={'bump':False}
RELEASE=re.search(r"const RELEASE = '([^']+)';", (ROOT/'sw.js').read_text()).group(1)
UPDATED_RELEASE=RELEASE+'-test-update'
class H(SimpleHTTPRequestHandler):
    def log_message(self,*a):pass
    def send_blob(self,status,body,kind='text/plain',extra=None):
        self.send_response(status);self.send_header('Content-Type',kind);self.send_header('Content-Length',str(len(body)))
        for k,v in (extra or {}).items(): self.send_header(k,v)
        self.end_headers();self.wfile.write(body)
    def do_GET(self):
        url=urlsplit(self.path); p=url.path
        if p=='/supabase-config.js':
            return self.send_blob(200,b'window.SUPABASE_CONFIG = null;', 'text/javascript')
        if p=='/sw.js':
            data=(ROOT/'sw.js').read_text()
            if version['bump']:data=data.replace(RELEASE,UPDATED_RELEASE)
            return self.send_blob(200,data.encode(),'text/javascript',{'Cache-Control':'no-cache'})
        if p in ('/data.json','/data.compact.json') and (self.headers.get('Authorization') or url.query=='private=token-fixture'):
            return self.send_blob(200,b'PRIVATE FIXTURE DO NOT CACHE','application/json',{'Cache-Control':'no-store'})
        if p=='/rest/v1/private' or p=='/auth/v1/user':
            return self.send_blob(200,b'PRIVATE TEST ONLY','application/json',{'Cache-Control':'private'})
        if p=='/static-seo.css':
            return self.send_blob(200,b'body{color:#333}', 'text/css')
        if p=='/disease/poultry/test-public-fixture/':
            return self.send_blob(200,b'<!doctype html><html><head><link rel="stylesheet" href="/static-seo.css"></head><body><h1>Public cached fixture</h1></body></html>','text/html')
        if p=='/disease/dog/uncached-fixture/':
            return self.send_blob(200,b'<h1>Uncached fixture</h1>','text/html')
        if p=='/not-found-fixture/':
            return self.send_blob(404,(ROOT/'404.html').read_bytes(),'text/html')
        return super().do_GET()
    def do_POST(self):
        return self.send_blob(200,b'POST PRIVATE FIXTURE','application/json')
server=ThreadingHTTPServer(('127.0.0.1',0), H)
Thread(target=server.serve_forever,daemon=True).start()
base=f'http://127.0.0.1:{server.server_port}'
with sync_playwright() as p:
    chromium=os.environ.get('CHROMIUM_PATH')
    browser=p.chromium.launch(**({'executable_path':chromium} if chromium else {}),headless=True,args=['--no-sandbox'])
    context=browser.new_context(viewport={'width':390,'height':844},service_workers='allow')
    page=context.new_page()
    page.on('pageerror', lambda e: print('PAGE ERROR:',e))
    page.goto(base+'/#/')
    page.wait_for_selector('.journal-cover',timeout=20000)
    page.wait_for_function('()=>!!navigator.serviceWorker.controller',timeout=30000)
    print('worker active; homepage loaded', page.title())
    print('cache keys',page.evaluate('caches.keys()'))
    keys=page.evaluate('''async()=>{let out=[]; for(const n of await caches.keys())for(const r of await (await caches.open(n)).keys())out.push(new URL(r.url).pathname);return out}''')
    assert '/data.compact.json' in keys and '/index.html' in keys and '/supabase-config.js' not in keys
    assert '/diseases.html' in keys
    assert page.evaluate('fetch("/data.compact.json", {cache:"reload",headers: {authorization:"Bearer fixture"}}).then(r=>r.text())')=='PRIVATE FIXTURE DO NOT CACHE'
    assert page.evaluate('fetch("/data.compact.json?private=token-fixture").then(r=>r.text())')=='PRIVATE FIXTURE DO NOT CACHE'
    assert page.evaluate('fetch("/rest/v1/private").then(r=>r.text())')=='PRIVATE TEST ONLY'
    assert page.evaluate('fetch("/auth/v1/user").then(r=>r.text())')=='PRIVATE TEST ONLY'
    assert page.evaluate('fetch("/data.json", {method:"POST",body:"test"}).then(r=>r.text())')=='POST PRIVATE FIXTURE'
    storage=page.evaluate('''async()=>{let out=[];for(const n of await caches.keys()){for(const r of await (await caches.open(n)).keys()){let body=await (await(await caches.open(n)).match(r)).text();out.push({url:r.url,private:body.includes("PRIVATE FIXTURE DO NOT CACHE")||body.includes("PRIVATE TEST ONLY")||body.includes("POST PRIVATE FIXTURE")})}}return out}''')
    assert not any(r['private'] for r in storage)
    assert not any('supabase-config.js' in r['url'] or 'private=token-fixture' in r['url'] or '/rest/' in r['url'] or '/auth/' in r['url'] for r in storage)
    print('auth, query, API and POST not cached; bundled data not overwritten')
    # visit a public canonical route; response and SEO style become available offline
    page.goto(base+'/disease/poultry/test-public-fixture/')
    page.get_by_role('heading',name='Public cached fixture').wait_for()
    page.wait_for_function('''async()=>!!(await caches.match("/disease/poultry/test-public-fixture/"))''')
    page.wait_for_function('''async()=>!!(await caches.match("/static-seo.css"))''')
    context.set_offline(True)
    page.reload()
    page.get_by_role('heading',name='Public cached fixture').wait_for(timeout=10000)
    print('previously visited canonical public article offline success')
    response=page.goto(base+'/disease/dog/uncached-fixture/')
    assert response.status==503
    page.get_by_role('heading',name='This page is unavailable offline').wait_for()
    print('uncached canonical route gives explicit offline 503 page')
    page.goto(base+'/#/')
    page.wait_for_selector('.journal-cover',timeout=20000)
    assert 'Offline:' in page.locator('.vetatlas-pwa-status').inner_text()
    print('offline startup and indicator success')
    page.goto(base+'/diseases.html')
    assert page.locator('h1').count()==1
    print('offline public directory success')
    context.set_offline(False)
    page.goto(base+'/not-found-fixture/')
    assert page.locator('h1').inner_text()=='Page not found'
    print('404 behavior verified')
    page.goto(base+'/#/')
    page.wait_for_selector('.journal-cover')
    old_keys=page.evaluate('caches.keys()')
    page.evaluate('''async()=>{await (await caches.open('not-vetatlas-unrelated')).put('/test',new Response('unrelated'))}''')
    version['bump']=True
    page.evaluate('''async()=>{const reg=await navigator.serviceWorker.getRegistration();await reg.update()}''')
    page.wait_for_function('''async()=>!!(await navigator.serviceWorker.getRegistration()).waiting''',timeout=25000)
    page.wait_for_selector('.vetatlas-pwa-status button:not([hidden])')
    page.goto(base+'/#/account')
    page.wait_for_function("()=>document.querySelector('.vetatlas-pwa-status button').hidden")
    page.goto(base+'/#/')
    page.wait_for_function("()=>!document.querySelector('.vetatlas-pwa-status button').hidden")
    page.locator('.vetatlas-pwa-status button').click()
    page.wait_for_function('''async(r)=>{const keys=await caches.keys();return keys.some(x=>x.endsWith(r[1]))&&!keys.some(x=>x.endsWith(r[0]))&&keys.includes('not-vetatlas-unrelated')}''',arg=[RELEASE,UPDATED_RELEASE],timeout=25000)
    page.wait_for_selector('.journal-cover',timeout=20000)
    print('explicit update activation and cache isolation success')
    browser.close()
server.shutdown()
