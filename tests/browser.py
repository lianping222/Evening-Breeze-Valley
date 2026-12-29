"""仅对临时浏览器上下文操作。自带临时端口的白名单服务，不读取真实玩家存档。"""
from pathlib import Path
import contextlib
import sys
import threading

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))
import serve

QA = ROOT / ".qa"
QA.mkdir(exist_ok=True)


@contextlib.contextmanager
def session(engine="edge", width=1366, height=768, localfile=False, density=1):
    with serve.ValleyServer(("127.0.0.1", 0), serve.Game) as server:
        thread = threading.Thread(target=server.serve_forever, daemon=True)
        thread.start()
        url = (ROOT / "index.html").as_uri() if localfile else "http://127.0.0.1:%s/" % server.server_port
        try:
            with sync_playwright() as pw:
                if engine == "edge":
                    browser = pw.chromium.launch(channel="msedge", headless=True)
                else:
                    browser = getattr(pw, engine).launch(headless=True)
                touch = width <= 1024
                ctx = browser.new_context(viewport=dict(width=width, height=height), device_scale_factor=density,
                                          is_mobile=touch, has_touch=touch, accept_downloads=True)
                g = Game(ctx, url, engine, width, touch)
                try:
                    yield g
                    assert not g.errors, g.errors
                except BaseException:
                    print("出错前的页面", g.p.locator("body").inner_text()[-600:])
                    print("浏览器异常", g.errors)
                    g.shot("error", 10)
                    raise
                finally:
                    ctx.close()
                    browser.close()
        finally:
            server.shutdown()
            thread.join()


class Game:
    def __init__(self, ctx, url, engine, width, touch):
        self.p = p = ctx.new_page()
        self.url, self.touch, self.prefix = url, touch, f"{engine}-{width}-"
        self.errors = []
        p.set_default_timeout(12000)
        p.on("pageerror", lambda e: self.errors.append((str(e), e.stack[:350])))
        p.on("console", lambda m: self.errors.append(m.text[:350]) if m.type == "error" else None)
        p.goto(url, wait_until="load")
        p.wait_for_selector(".begin:enabled")

    def elapse(self, minutes):
        """只给隔离页推进系统钟。游戏仍通过实际前后台路径补算，不向产品注入快捷键。"""
        self.p.evaluate("""n=>{
          const saved=JSON.parse(localStorage.getItem(Farm.key));
          window.__testOffset=(window.__testOffset||0)+Math.max(0,saved.stamp-Date.now())+Math.round(n*20000);
          window.__nativeNow??=Date.now.bind(Date);
          Date.now=()=>window.__nativeNow()+window.__testOffset;
          window.dispatchEvent(new Event('pagehide'));
          window.dispatchEvent(new Event('pageshow'));
        }""",minutes)
        self.p.wait_for_timeout(90)

    def tomorrow(self):
        self.elapse(1440-self.state()["minute"]+390)

    def raw(self, selector):
        locator = self.p.locator(selector).last
        if self.touch:
            locator.tap()
        else:
            locator.click()

    def click(self, action, key=None):
        sel = "button[data-act=\"%s\"]" % action
        if key is not None:
            sel += '[data-id="%s"]' % key
        if self.p.locator("#modal").is_visible():
            sel = "#panel " + sel
        self.raw(sel + ":visible")

    def tap(self, x, y):
        xy = self.p.evaluate("""([x,y])=>{
          const [a,b,w,h]=Scene.position;
          return [(x-a)*innerWidth/w,(y-b)*innerHeight/h];
        }""", [x, y])
        if self.touch:
            self.p.touchscreen.tap(*xy)
        else:
            self.p.mouse.click(*xy)

    def until(self, expr):
        self.p.wait_for_function("()=>{const s=JSON.parse(localStorage.getItem(Farm.key));return s&&(" + expr + ")}")

    def shot(self, label, ms=350):
        self.p.wait_for_timeout(ms)
        self.p.screenshot(path=str(QA / (self.prefix + label + ".png")), timeout=12000)

    def state(self):
        return self.p.evaluate("JSON.parse(localStorage.getItem(Farm.key))")

    def start(self, role="girl"):
        self.click("start")
        self.click("role", role)
        self.p.fill("#yourName", "小禾")
        self.click("confirm")
        self.until("s.place==='cottage'")
        self.p.wait_for_function("document.querySelector('#modal').hidden")

    def move(self, place):
        self.click("map")
        self.click("travel", place)
        self.until(f"s.place==='{place}'&&!document.querySelector('#fade').className")
        self.p.wait_for_selector("#modal", state="hidden")

    def fixture(self, js):
        """局部创建场景，不修改游戏脚本或存档规则。加载后再由真实界面操作。"""
        self.p.evaluate("""()=>{const s=Farm.create('girl','小禾','六一');s.flow=false;""" + js +
                        """;localStorage.setItem(Farm.key,JSON.stringify(Farm.validate(s)))}""")
        self.p.reload(wait_until="load")
        self.click("start")
        self.p.wait_for_selector("#world:visible")
        self.p.wait_for_selector("#modal", state="hidden")

    def fit(self):
        overflow = self.p.evaluate("""()=>Array.from(document.querySelectorAll('#panel,#baitBox,#fishResult')).filter(
          n=>n.clientWidth>0&&n.scrollWidth>n.clientWidth+2).map(n=>[n.id,n.scrollWidth,n.clientWidth,n.innerText.slice(0,50)])""")
        assert not overflow, overflow

    def page(self, name):
        self.p.wait_for_selector('#panel[data-page="'+name+'"]:visible')
        self.fit()
