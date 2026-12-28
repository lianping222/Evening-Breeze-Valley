from playwright.sync_api import sync_playwright
from pathlib import Path
import sys,threading,urllib.request,urllib.error,json
sys.path.insert(0,str(Path.cwd()))
import serve
with serve.ThreadingHTTPServer(('127.0.0.1',0),serve.Game) as server:
 thread=threading.Thread(target=server.serve_forever,daemon=True);thread.start()
 url='http://127.0.0.1:%d/'%server.server_port
 try:
    for f in serve.FILES:
        assert urllib.request.urlopen(url+f).read()==Path(f).read_bytes()
    for f in ['serve.py','.git/config','README.md','assets/../serve.py','../app.js','tests/farm.test.cjs','%2e%2e']:
        try: urllib.request.urlopen(url+f);assert False
        except urllib.error.HTTPError as e: assert e.code==404
    print('16 routes ok, 7 denied as intended')
    with sync_playwright() as pw:
        b=pw.chromium.launch(channel='msedge',headless=True)
        ctx=b.new_context(is_mobile=True,has_touch=True,viewport={'width':844,'height':390})
        p=ctx.new_page();p.set_default_timeout(6000)
        p.on('pageerror',lambda e:print('ERROR',e))
        p.on('console',lambda e:print('CONSOLE',e.text) if e.type=='error' else None)
        p.goto(url)
        p.wait_for_function("!!navigator.serviceWorker.controller")
        ctx.set_offline(True)
        p.reload(wait_until='load')
        p.wait_for_timeout(550)
        p.locator('.begin').tap();p.locator('[data-act=confirm]').tap()
        assert p.evaluate("JSON.parse(localStorage.getItem(Farm.key)).dog==='六一'")
        print('cache offline entry + local save ok')
        b.close()
 finally: server.shutdown();thread.join()
