"""只在回环地址测试发布文件。模拟程序包迟到、504 和所有外部 WebP 都无法下载。"""
import gzip
import sys
import threading
from pathlib import Path
from urllib.parse import urlsplit
from browser import Game, serve
from offline import browser, game_server
from package_game import site_files

site=site_files()
program=next(k for k in site if k.startswith('valley-') and k.endswith('.js'))
sizes=[len(site[k]) for k in ('index.html',program)]
compressed={k:gzip.compress(site[k]) for k in ('index.html',program)}
seen=[]
class Slow(serve.Game):
    delay=False
    fail=False
    again=threading.Event()
    def do_GET(self):
        k=urlsplit(self.path).path[1:] or "index.html"
        seen.append(k)
        if k==program:
            if self.fail:return self.send_error(504)
            if self.delay:self.again.wait(26)
        if k not in site or k.endswith(('.webp','.mp3')):return self.send_error(503)
        self.send_response(200)
        self.send_header('Cache-Control','no-store')
        self.send_header('Content-Type',serve.MIME[Path(k).suffix])
        if k in compressed:self.send_header('Content-Encoding','gzip')
        data=compressed.get(k,site[k])
        self.send_header('Content-Length',str(len(data)))
        self.end_headers()
        try:self.wfile.write(data)
        except (BrokenPipeError,ConnectionResetError,ConnectionAbortedError):pass

def play(engine):
    with game_server(Slow) as url,browser(engine,service_workers="block") as ctx:
        p=ctx.new_page()
        p.set_viewport_size({'width':390,'height':844})
        errors=[]
        p.on('pageerror',lambda err:errors.append(str(err)))
        g=Game.__new__(Game)
        g.p=p;g.touch=True;g.url=url;g.prefix=engine+'-151-'
        Slow.delay=True
        p.goto(url,wait_until='commit')
        p.wait_for_selector('#openingBar:visible')
        p.wait_for_function("document.querySelector('#openingBar').value===9")
        assert p.locator('#openingBar').evaluate('bar=>bar.max===10')
        p.wait_for_selector('#retryOpen:visible',timeout=16000)
        assert p.locator('.begin').is_disabled()
        assert '网络有点慢' in p.locator('#motto').inner_text()
        Slow.delay=False;Slow.fail=True
        with p.expect_navigation(wait_until="load"):p.locator('#retryOpen').tap()
        Slow.again.set()
        p.wait_for_function("document.querySelector('#enterText').textContent==='重新打开'")
        assert p.evaluate('localStorage.length===0')
        seen.clear();Slow.fail=False
        with p.expect_navigation(wait_until="domcontentloaded"):p.locator('.begin').tap()
        p.wait_for_selector('.begin[data-act="start"]:enabled')
        g.shot('fast')
        assert not any(k.endswith('.webp') for k in seen),seen
        assert set(seen)-{'assets/icon.png','manifest.webmanifest','favicon.ico'}=={'index.html',program},seen
        print('入口文件',sizes,'合计',sum(sizes),'本地 gzip',sum(map(len,compressed.values())),flush=True)
        assert sum(sizes)<1800000 and sum(map(len,compressed.values()))<850000
        g.start();g.shot('room');g.move('yard');g.shot('garden')
        g.click('tutorial');g.until('s.harvests===1')
        g.move('coast');g.shot('beach');g.click('context');g.click('tide');g.page('tide')
        g.raw('.tide-shore .glint');g.raw('[data-tide=keep]');g.until('Tide.count(s)===1')
        g.click('close');p.reload(wait_until="domcontentloaded");g.click('start')
        p.wait_for_selector('#world:visible');g.until("s.place==='coast'&&s.harvests===1&&Tide.count(s)===1")
        assert not errors,errors
        print(engine,'慢网提示、主动重试、504 恢复、全部外部图片失败仍可进屋、收番茄、赶海、重开通过',flush=True)

if __name__=='__main__':
    play(sys.argv[1] if len(sys.argv)>1 else "webkit")
