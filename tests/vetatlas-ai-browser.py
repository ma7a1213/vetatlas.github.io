"""Isolated browser regression test. No network, production records or provider credits."""
from pathlib import Path
from urllib.parse import urlsplit, unquote
from playwright.sync_api import sync_playwright
import mimetypes, os, json

ROOT = Path(__file__).resolve().parents[1]
ORIGIN = "https://vetatlas-test.local"
MOCK = """
globalThis.SUPABASE_CONFIG = {url:'https://fixture.supabase.co',anonKey:'fixture-publishable'};
globalThis.mock = { loads:0, posts:[], results: ['fail','success','slow','success'] };
let auth;
const adminMock = location.search==='?admin=1';
globalThis.vetSupabase = { auth: {
  onAuthStateChange(fn) { auth=fn; queueMicrotask(()=>fn('INITIAL_SESSION',null)); },
  getSession: async()=>({data:{session:adminMock?{access_token:'fixture-admin'}:null}})
}};
globalThis.dispatchTestSignout=()=>auth('SIGNED_OUT',null);
globalThis.fetch = async (url, options) => {
  if (String(url)!=='https://fixture.supabase.co/functions/v1/vetatlas-ai') throw new Error('Unexpected network request');
  if (options.method==='GET') {
    mock.loads++;
    if(mock.loads===1) throw new TypeError('Fixture network failure');
    return Response.json({enabled:false, images:false, personal:true, personalCustom:false});
  }
  const {turns,action,model,provider}=JSON.parse(options.body);
  if(adminMock) {
    if(action!=='settings') throw new Error('Unexpected admin mutation');
    mock.loads++;
    if(mock.loads===1) throw new TypeError('Fixture network failure');
    return Response.json({config:{enabled:false,provider:'gemini',model:'fixture-model',endpoint:'',instructions:'',images:true,streaming:true,maxOutput:600,perMinute:5,dailyRequests:100,dailyUnits:500000,rateMicros:10000,dailyMicros:5000000},keySaved:true,revision:1,usage:{},guestConfigured:true});
  }
  mock.posts.push({turns,action,model,provider});
  const next = mock.results.shift();
  if(next==='slow') {
    return new Promise((resolve,reject)=>options.signal.addEventListener('abort',()=>reject(new DOMException('Fixture stopped','AbortError')),{once:true}));
  }
  if(next==='fail') return new Response('{"error":"provider_unavailable"}',{status:503,headers:{'Content-Type':'application/json'}});
  const frames=[{sources:[{animal:'dog',id:'dog-test',name:'Related fixture'}]},{delta:'A complete fixture answer.'},{done:true}];
  return new Response(frames.map(frame=>JSON.stringify(frame)+'\\n').join(''),{headers:{'Content-Type':'application/x-ndjson'}});
};
"""
HTML = """<!doctype html><html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1"><link rel="stylesheet" href="/style.css"></head>
<body><main id="main"><div class="container inner-page ai-page"><header class="page-head"><h1>AI Assistant</h1></header></div></main>
<script>"""+MOCK+"""</script>
<script type="module">import {assistant,admin} from '/ai.js'; window.dispose=(location.search==='?admin=1'?admin:assistant)(document.querySelector('.ai-page'),'en');</script>
</body></html>"""
def route_handler(route):
    url=urlsplit(route.request.url)
    if url.netloc != "vetatlas-test.local":
        raise AssertionError("Unexpected external request")
    rel=unquote(url.path).lstrip("/")
    if not rel:
        return route.fulfill(status=200,content_type="text/html",body=HTML)
    f=(ROOT/rel).resolve()
    if f.is_relative_to(ROOT) and f.is_file():
        return route.fulfill(status=200,content_type=mimetypes.guess_type(f)[0] or "application/octet-stream",body=f.read_bytes())
    return route.fulfill(status=404,body="no fixture")
with sync_playwright() as p:
    path=os.environ.get("VETATLAS_CHROMIUM", "/tmp/chromium")
    browser=p.chromium.launch(executable_path=path,headless=True,args=['--no-sandbox','--disable-dev-shm-usage','--single-process','--no-zygote','--disable-gpu'])
    page=browser.new_page(viewport={'width':390,'height':844})
    errors=[]
    page.on("pageerror",lambda error:errors.append(str(error)))
    page.route("**/*",route_handler)
    page.goto(ORIGIN+"/")
    retry_connection=page.get_by_role("button",name="Retry connection")
    retry_connection.wait_for()
    assert page.get_by_text("Could not load the connection settings",exact=False).is_visible()
    retry_connection.click()
    key=page.get_by_label("Your API key",exact=True).and_(page.locator(":visible"))
    key.wait_for()
    key.fill("fixture-local-personal-key")
    message=page.get_by_label("Message",exact=True)
    send=page.get_by_role("button",name="Send",exact=True)
    message.fill("First mock question")
    send.click()
    retry=page.get_by_role("button",name="Retry message",exact=True)
    retry.wait_for()
    assert message.input_value()=="First mock question"
    assert page.get_by_text("Retrying sends",exact=False).is_visible()
    assert page.evaluate("mock.posts.length")==1
    retry.click()
    answer=page.get_by_text("A complete fixture answer.",exact=True)
    answer.wait_for()
    assert page.get_by_role("link",name="Related fixture").get_attribute("href")=="#/disease/dog/dog-test"
    assert page.evaluate("mock.posts.length")==2
    assert page.evaluate("sessionStorage.getItem('vetatlas.ai.tab-history.v1')")==None
    page.get_by_label("Keep text history in this tab").check()
    saved=json.loads(page.evaluate("sessionStorage.getItem('vetatlas.ai.tab-history.v1')"))
    assert "fixture-local-personal-key" not in json.dumps(saved)
    assert saved[1]['sources'][0]['id']=="dog-test"
    # A follow-up has bounded same-provider context. Stopping does not keep partial content.
    message.fill("Second mock question")
    send.click()
    stop=page.get_by_role("button",name="Stop",exact=True)
    stop.wait_for()
    page.wait_for_function("mock.posts.length===3")
    stop.click()
    retry.wait_for()
    assert message.input_value()=="Second mock question"
    assert page.evaluate("mock.posts[2].turns.length")==3
    assert page.get_by_text("Response stopped.",exact=True).is_visible()
    assert page.locator(".ai-message").count()==2
    # An account switch while a request is in flight must not restore the previous draft.
    page.evaluate("mock.results.unshift('slow')")
    retry.click()
    stop.wait_for()
    page.wait_for_function("mock.posts.length===4")
    page.evaluate("dispatchTestSignout()")
    page.wait_for_function("document.querySelector('.ai-chat-input').value===''")
    page.wait_for_timeout(50)
    assert page.locator(".ai-message").count()==0
    assert page.evaluate("sessionStorage.getItem('vetatlas.ai.tab-history.v1')")==None
    assert not retry.is_visible()
    assert not errors,errors
    assert page.evaluate("document.documentElement.scrollWidth<=innerWidth+1")
    # A stale history owned by another account in the same tab is not revealed or adopted.
    page.evaluate("""() => {
      sessionStorage.setItem('vetatlas.ai.keep-tab-history.v1','yes');
      sessionStorage.setItem('vetatlas.ai.tab-history-owner.v1','account:other-fixture');
      sessionStorage.setItem('vetatlas.ai.tab-history.v1',JSON.stringify([{role:'user',text:'PRIVATE OTHER ACCOUNT'}]));
    }""")
    page.reload()
    page.get_by_role('button',name='Retry connection').wait_for()
    assert page.get_by_text('PRIVATE OTHER ACCOUNT').count()==0
    assert page.evaluate("sessionStorage.getItem('vetatlas.ai.tab-history.v1')")==None
    assert not page.get_by_label('Keep text history in this tab').is_checked()
    # An initial settings load failure also offers a real retry (not hidden inside the settings form).
    page.goto(ORIGIN+'/?admin=1')
    retry_admin=page.get_by_role('button',name='Retry connection')
    retry_admin.wait_for()
    retry_admin.click()
    page.get_by_role('button',name='Save settings').wait_for()
    assert page.get_by_text('Saved ••••••••').is_visible()
    assert page.evaluate("mock.loads===2")
    assert not errors,errors
    browser.close()
    print("PASS: isolated mobile, config+admin retry, chat retry, source links, optional history, stop, account switching and stored-history partition, bounded context and zero JS errors.")
