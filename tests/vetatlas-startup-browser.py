"""Isolated browser integration: preserve the search element during delayed public
metadata sync and verify the explicitly stale public session cache. No external
HTTP, authentication or writes. Requires Playwright Chromium."""
import asyncio, json, mimetypes, os, re
from pathlib import Path
from urllib.parse import urlsplit,unquote,parse_qs
from playwright.async_api import async_playwright

ROOT=Path(__file__).resolve().parents[1]
ORIGIN="https://vetatlas-startup.test"
FAKE="https://unit-test.supabase.co"
BUNDLE=json.loads((ROOT/"data.json").read_text())
SOURCE=next(d for d in BUNDLE["diseases"] if d["id"]=="mastitis")
TEST={**SOURCE,"name":{"en":"Mastitis (isolated test fixture)"},"id":"isolated-test-disease","animal":"cattle","image":"data:image/png;base64,TESTIMAGE","_vetatlas_rev":"test-revision-not-for-cache"}

async def main():
 async with async_playwright() as p:
  browser=await p.chromium.launch(executable_path=os.environ.get("CHROMIUM_PATH","/tmp/chromium"),headless=True,args=["--no-sandbox","--disable-dev-shm-usage","--single-process","--no-zygote","--disable-gpu"])
  page=await browser.new_page(viewport={"width":390,"height":844},service_workers="block")
  errors=[];page.on("pageerror",lambda error:errors.append(str(error)))
  release=asyncio.Event(); mode={"offline":False}; requests=[]
  headers={"access-control-allow-origin":ORIGIN,"access-control-allow-headers":"*","access-control-allow-methods":"GET,OPTIONS","content-type":"application/json"}
  async def router(route):
   url=urlsplit(route.request.url)
   if route.request.url.startswith(FAKE+"/"):
    requests.append((route.request.method,url.path))
    if route.request.method=="OPTIONS":return await route.fulfill(status=204,headers=headers,body="")
    if route.request.method!="GET":return await route.fulfill(status=403,headers=headers,body="{}")
    if mode["offline"]:return await route.abort("internetdisconnected")
    if url.path!="/rest/v1/conditions":return await route.fulfill(status=404,headers=headers,body="{}")
    params=parse_qs(url.query); select=params.get("select",[""])[0]
    if select!="id":await release.wait()
    if select=="id":result=[{"id":TEST["id"]}]
    else:
     result={"id":TEST["id"],"animal":TEST["animal"]}
     for alias,key in re.findall(r"(f\d+):data->(\w+)",select):result[alias]=TEST.get(key)
     result=[result]
    return await route.fulfill(status=200,body=json.dumps(result),headers=headers)
   if not route.request.url.startswith(ORIGIN+"/"):return await route.abort()
   path=unquote(url.path).lstrip("/") or "index.html"
   if path=="supabase-config.js":return await route.fulfill(status=200,content_type="application/javascript",body="window.SUPABASE_CONFIG={url:'https://unit-test.supabase.co',anonKey:'sb_publishable_isolated_fixture'};")
   f=(ROOT/path).resolve()
   if f.is_relative_to(ROOT) and f.is_file():
    return await route.fulfill(status=200,content_type=mimetypes.guess_type(path)[0] or "application/octet-stream",body=f.read_bytes())
   return await route.fulfill(status=404,body="not found")
  await page.route("**/*",router)
  await page.goto(ORIGIN+"/")
  await page.wait_for_selector("#home-search",timeout=20000)
  await page.get_by_text(re.compile("Checking the live catalog")).wait_for(timeout=20000)
  assert await page.locator(".journal-tools-section + [role=status]").count()==1
  pending_y=(await page.locator(".journal-tools-section").bounding_box())["y"]
  input=page.locator("#home-search")
  await input.fill("mastitis");await input.focus()
  await input.evaluate("(e)=>{window.originalVetSearch=e;e.setSelectionRange(3,3);e.dispatchEvent(new CompositionEvent('compositionstart'));}")
  release.set()
  await page.locator(".hero-stats").get_by_text("133",exact=True).wait_for(timeout=20000)
  assert abs((await page.locator(".journal-tools-section").bounding_box())["y"]-pending_y)<=1
  assert await page.get_by_text(re.compile("Checking the live catalog")).count()==0
  assert await input.evaluate("(e)=>window.originalVetSearch===e && e.value==='mastitis' && e.selectionStart===3 && document.activeElement===e")
  await input.evaluate("(e)=>e.dispatchEvent(new CompositionEvent('compositionend'))")
  await page.wait_for_selector('#home-search-results .result-link[href="#/disease/cattle/isolated-test-disease"]',timeout=10000)
  await page.wait_for_function("!!sessionStorage.getItem('vetatlas.public-catalog-preview-v1')",timeout=10000)
  raw=await page.evaluate("sessionStorage.getItem('vetatlas.public-catalog-preview-v1')")
  assert "test-revision-not-for-cache" not in raw and "TESTIMAGE" not in raw
  cache=json.loads(raw);assert len(cache["rows"])==1
  mode["offline"]=True
  await page.reload();await page.wait_for_selector(".journal-home:not(.journal-shell)",timeout=20000)
  await page.locator(".hero-stats").get_by_text("133",exact=True).wait_for(timeout=10000)
  await page.get_by_text(re.compile("Showing a saved public catalog")).wait_for(timeout=20000)
  assert await page.locator(".journal-cover + [role=status]").count()==1
  assert not any(method not in ("GET","OPTIONS") for method,_ in requests),requests
  assert not errors,errors
  print("PASS delayed refresh preserves search identity, selection and composition; cached public preview has no image or revision, explicitly stale after network loss.")
  await browser.close()
asyncio.run(main())
