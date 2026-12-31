"""模拟首装快结束时断网，在游戏手册里重试，确认只补缺失和损坏的素材。"""
import hashlib
from pathlib import Path
import sys
from urllib.parse import urlsplit

from browser import Game, serve
from offline import browser, game_server, wait_cache
from package_game import site_files


def run(engine):
    files=site_files()
    assets=[k for k in files if k.startswith("assets/")]
    missing,broken=assets[-1],assets[10]
    class Site(serve.Game):
        block=True
        requests=set()
        faults=0

        def do_GET(self):
            key=urlsplit(self.path).path[1:] or "index.html"
            if key not in files:return self.send_error(404)
            if key==missing and self.block:
                Site.faults+=1
                return self.send_error(503)
            if key in assets:Site.requests.add(key)
            data=files[key]
            self.send_response(200)
            self.send_header("Content-Type",serve.MIME[Path(key).suffix])
            self.send_header("Content-Length",str(len(data)))
            self.send_header("Cache-Control","no-cache")
            self.end_headers()
            self.wfile.write(data)

    with game_server(Site) as url,browser(engine) as ctx:
        g=Game(ctx,url,engine,844,True)
        p=g.p
        g.start();g.move("yard");g.click("tutorial");g.until("s.harvests===1")
        g.click("menu")
        p.wait_for_selector('#cacheNote[data-ready="no"]',timeout=60000)
        assert Site.faults and p.evaluate("!!navigator.serviceWorker.controller")
        previous=p.evaluate("""async url=>{
          const names=await caches.keys(),store=await caches.open(names[0]);
          const saved=(await store.keys()).map(r=>r.url);
          if(!saved.includes(url))throw Error('未保存预定素材');
          await store.put(url,new Response('incomplete'));
          return saved;
        }""",url+broken)
        assert url+missing not in previous
        Site.block=False
        Site.requests.clear()
        g.click("repairCache")
        wait_cache(p)
        p.wait_for_selector('#cacheNote[data-ready="yes"]',timeout=60000)
        needed={k for k in assets if url+k not in previous}|{broken}
        assert Site.requests==needed,(Site.requests-needed,needed-Site.requests)
        assert len(needed)<len(assets)//2
        digests=p.evaluate("""async keys=>{
          const names=await caches.keys(),store=await caches.open(names[0]),out={};
          for(const k of keys){
            const r=await store.match(k);
            const h=await crypto.subtle.digest('SHA-256',await r.arrayBuffer());
            out[k]=Array.from(new Uint8Array(h),b=>b.toString(16).padStart(2,'0')).join('');
          }
          return out;
        }""",assets)
        assert digests=={k:hashlib.sha256(files[k]).hexdigest() for k in assets}
        ctx.set_offline(True)
        p.reload();g.click("start")
        g.until("s.harvests===1&&s.bag.tomato===2&&Warehouse.fresh(s,'tomato')===2")
        assert not [x for x in g.errors if isinstance(x,tuple)]
        print(engine,"断点重试只补",len(needed),"项，已逐项核对",len(assets),"个素材，断网重开保留收成。")


if __name__=="__main__":run(sys.argv[1] if len(sys.argv)>1 else "edge")
