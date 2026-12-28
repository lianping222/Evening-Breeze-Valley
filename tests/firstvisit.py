"""首次联网只下到部分画面，继续种地，然后在手册中重试。"""
from urllib.parse import urlsplit
import sys
from browser import Game, serve, ROOT
from offline import browser, game_server, wait_cache, check_cache


def play(engine):
    class Missing(serve.Game):
        offline_art=True
        missed=0

        def do_GET(self):
            if self.offline_art and urlsplit(self.path).path=="/assets/fishing-pool-spring.webp":
                Missing.missed+=1
                return self.send_error(503)
            super().do_GET()

    with game_server(Missing) as url, browser(engine) as ctx:
        g=Game(ctx,url,engine,844,True)
        p=g.p
        g.start()
        g.move("yard")
        g.click("context")
        g.click("plant","maize")
        g.until("s.plots[1]?.id==='maize'")
        g.click("menu")
        p.wait_for_selector('#cacheNote[data-ready="no"]',timeout=55000)
        assert Missing.missed and not p.evaluate("!!navigator.serviceWorker.controller")
        print(engine,"首次安装缺图，手册保留重试入口，仍可播种",flush=True)
        Missing.offline_art=False
        g.click("repairCache")
        wait_cache(p)
        p.wait_for_selector('#cacheNote[data-ready="yes"]',timeout=55000)
        check_cache(p)
        ctx.set_offline(True)
        p.reload(wait_until="load")
        g.click("start")
        p.wait_for_selector("#world:visible")
        g.until("s.place==='yard'&&s.plots[1]?.id==='maize'&&s.seeds.maize===1")
        for name in [k for k in serve.FILES if k.endswith(".mp3")]:
            segment=p.evaluate("""async name=>{
                const r=await fetch(name,{headers:{'Range':'bytes=12-45'}});
                return [r.status,Array.from(new Uint8Array(await r.arrayBuffer()))]
            }""",name)
            assert segment==[206,list((ROOT/name).read_bytes()[12:46])], name
        assert not any(isinstance(err,tuple) for err in g.errors),g.errors
        print(engine,"重试后离线重开玉米仍在，四种动物音效分段读取无误",flush=True)


if __name__=="__main__":
    play(sys.argv[1] if len(sys.argv)>1 else "edge")
