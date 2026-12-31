"""验证网页白名单、音频分段、离线重进和 1.0～1.4 旧档升级。只使用临时端口和隔离的测试存档。"""
import contextlib
import json
import subprocess
import sys
import threading
from urllib.error import HTTPError
from urllib.request import urlopen, Request
from urllib.parse import urlsplit

from browser import ROOT, Game, serve, sync_playwright
from migration import archive, seed_13, verify_13, seed_14, verify_14, verify_16


def routes(url):
    for name in serve.FILES:
        with urlopen(url+name) as r:
            asset = ROOT/name
            assert r.headers["Content-Type"] == serve.MIME[asset.suffix], name
            assert r.read() == asset.read_bytes(), name
    assert len(serve.FILES)==len(set(serve.FILES))
    unused = ["serve.py", ".git/config", "README.md", "tests/play.py", ".qa/", "tests/browser.py",
              "assets/yard.png", "assets/", "%2e%2e", "assets/../serve.py", "save.json"]
    for name in unused:
        try:
            urlopen(url+name)
            raise AssertionError(name)
        except HTTPError as exc:
            assert exc.code == 404
    sound="assets/rooster.mp3"
    raw=(ROOT/sound).read_bytes()
    for first,last in [(0,1),(15,155),(125,None),(10,900000)]:
        with urlopen(Request(url+sound,headers={"Range": f"bytes={first}-{last or ''}"})) as r:
            end=min(len(raw)-1, last or len(raw)-1)
            assert r.status==206 and r.read()==raw[first:end+1]
            assert r.headers["Content-Range"]==f"bytes {first}-{end}/{len(raw)}"
    try:
        urlopen(Request(url+sound,headers={"Range": f"bytes={len(raw)}-"}))
        raise AssertionError("超出文件范围")
    except HTTPError as exc:
        assert exc.code==416
    print(f"全部 {len(serve.FILES)} 个运行文件逐字节匹配，{len(unused)} 个非公开路径关闭，音效 Range 通过",flush=True)


@contextlib.contextmanager
def game_server(handler):
    with serve.ValleyServer(("127.0.0.1",0),handler) as server:
        thread=threading.Thread(target=server.serve_forever,daemon=True)
        thread.start()
        try:yield "http://127.0.0.1:%s/" % server.server_port
        finally:
            server.shutdown()
            thread.join()


@contextlib.contextmanager
def browser(engine, **options):
    with sync_playwright() as pw:
        b=pw.chromium.launch(channel="msedge") if engine=="edge" else getattr(pw,engine).launch()
        ctx=b.new_context(is_mobile=True,has_touch=True,viewport={"width":844,"height":390},**options)
        try:yield ctx
        finally:
            ctx.close()
            b.close()


def wait_cache(p):
    assert p.evaluate("!!navigator.serviceWorker"),"这个模拟浏览器未提供 Service Worker"
    p.wait_for_function("!!navigator.serviceWorker.controller",timeout=55000)


def check_cache(p):
    contents = p.evaluate("""async()=>{
      const names=(await caches.keys()).filter(k=>k.startsWith('evening-breeze-yard-')&&k.endsWith('-'+location.href));
      const key=names[0];
      if(!key)return [names,[]];
      const cache=await caches.open(key);
      return [names,(await cache.keys()).map(x=>x.url.slice(location.href.length))];
    }""")
    expected={""}.union(serve.FILES)-{"sw.js"}
    if set(contents[1])!=expected:
        print("缓存诊断",p.url,contents[0],"读到",len(contents[1]),"个 URL，前六个",contents[1][:6],flush=True)
        print("缓存状态",p.evaluate("""async()=>{
           const keys=await caches.keys();
           const cache=await caches.open(keys[0]);
           const doc=await cache.match(location.href);
           const stats=await navigator.storage?.estimate?.();
           return [navigator.serviceWorker.controller?.state,(await cache.keys()).length,doc?.status,stats];
        }"""),flush=True)
    assert set(contents[1])==expected, (contents[0],set(contents[1])^expected)
    version=(ROOT/"sw.js").read_text(encoding="utf-8").split("const version='",1)[1].split("'",1)[0]
    assert contents[0]==[version+p.url],contents[0]
    print(f"已核对离线缓存中的 {len(expected)} 个 URL",flush=True)


def offline(engine):
    with game_server(serve.Game) as url, browser(engine) as ctx:
        routes(url)
        g=Game(ctx,url,engine,844,True)
        p=g.p
        wait_cache(p)
        check_cache(p)
        g.start("boy")
        g.click("menu")
        p.wait_for_selector('#cacheNote[data-ready="yes"]')
        g.fit()
        g.click("close")
        # 在隔离的浏览器中模拟系统收走一张画。手册应提示缺图，补齐前不能报成功。
        assert p.evaluate("""async()=>{
            const key=(await caches.keys()).find(k=>k.endsWith('-'+location.href));
            return (await caches.open(key)).delete(new URL('assets/fishing-pool-spring.webp',location.href));
        }""")
        g.click("menu")
        p.wait_for_selector('#cacheNote[data-ready="no"]')
        g.fit()
        g.click("repairCache")
        p.wait_for_selector('#cacheNote[data-ready="yes"]',timeout=55000)
        check_cache(p)
        g.click("close")
        ctx.set_offline(True)
        p.goto(url+"?from=share",wait_until="load")
        g.click("start")
        p.wait_for_selector("#world:visible")
        g.click("menu")
        p.wait_for_selector('#cacheNote[data-ready="yes"]')
        g.click("close")
        p.goto(url+"index.html?from=share",wait_until="load")
        g.click("start")
        p.wait_for_selector("#world:visible")
        assert g.state()["dog"]=="六一" and g.state()["role"]=="boy"
        print(f"{engine} 手册识别缺图并补齐，带参数的两种分享链接均能离线重开",flush=True)
        segment=p.evaluate("""async()=>{
            const res=await fetch('assets/rooster.mp3',{headers:{'Range':'bytes=10-21'}});
            return [res.status,Array.from(new Uint8Array(await res.arrayBuffer()))]
        }""")
        assert segment==[206,list((ROOT/"assets/rooster.mp3").read_bytes()[10:22])],segment
        for day in (1,8,16,23):
            g.fixture(f"s.day={day};s.weather='rain';s.bag.tomato=3;")
            assert g.state()["day"]==day
            for site in ("lake","wheat","terrace","ranch","works"):
                g.move(site)
                assert p.evaluate("""()=>{const s=JSON.parse(localStorage.getItem(Farm.key)),i=Air.imageFor(s);
                  return i.naturalWidth>1400&&i.src.endsWith(s.place+['','-autumn','-winter','-spring'][Farm.season(s.day)]+'.webp')}""")
            g.move("garden")
            assert p.evaluate("""()=>{
                const s=JSON.parse(localStorage.getItem(Farm.key)), i=Air.imageFor(s);
                return i.complete&&i.naturalWidth>0&&i.src.endsWith('garden'+['','-autumn','-winter','-spring'][Farm.season(s.day)]+'.webp')
            }""")
            g.move("brook")
            assert p.evaluate("()=>{const i=Air.imageFor(JSON.parse(localStorage.getItem(Farm.key)));return i.complete&&i.naturalWidth>1400}")
            g.click("context");g.click("fish","dock")
            p.wait_for_selector("#fishing[data-phase=ready]",timeout=15500)
            g.raw("[data-fish=exit]")
            assert g.state()["bag"]["tomato"]==3
        assert not g.errors,g.errors
        print(f"{engine} 断网重开、音效分段、四季、旅行、钓鱼与存档通过",flush=True)


def previous_files(from_11,from_12,from_13=False,from_14=False):
    if from_14:
        return archive("1.4.0")
    if from_13:
        return archive("1.3.0")
    if from_12:
        try:return archive("1.2.0")
        except FileNotFoundError:pass
        names=subprocess.check_output(["git","ls-tree","--name-only","-r","v1.2.0"],cwd=ROOT).decode().splitlines()
        return {"/"+k:subprocess.check_output(["git","show","v1.2.0:"+k],cwd=ROOT)
                for k in (*serve.FILES,"assets/map.webp") if k in names}
    if from_11:
        return archive("1.1.0")
    old_names=["index.html","app.js","style.css","sw.js","farm.js","nature.js","produce.js","scene.js",
               "actors.js","manifest.webmanifest"]+["assets/"+k+".png" for k in
                ["actors-animals","actors-people","cover","liuyi","produce","yard"]]
    return {"/"+k:subprocess.check_output(["git","show","v1.0.0:"+k],cwd=ROOT) for k in old_names}


def upgrade(engine, interrupted=False, from_11=False, from_12=False, from_13=False, from_14=False):
    # 在同一测试地址切到本次代码，验证已有页面不会半途换版。
    versions=[from_11,from_12,from_13,from_14]
    assert sum(versions)<=1,"每次只选择一个旧版"
    old=previous_files(*versions)
    minor=versions.index(True)+1 if any(versions) else 0
    old_version=f"1.{minor}.0"
    old_key=f"evening-breeze.valley.save.{minor+1}"
    old_cache=["001","110i","120b","130g","140h"][minor]
    old["/"]=old["/index.html"]
    prefix="/Evening-Breeze-Valley/"
    class Upgrade(serve.Game):
        current=False
        failed=0
        interrupted_install=False
        def do_GET(self):
            path=urlsplit(self.path).path
            # 与游戏同源但在其作用域之外，仅用于等待浏览器完成接管。
            if path=="/ready.html":
                self.send_response(200)
                self.send_header("Content-Type","text/html")
                self.end_headers()
                return self.wfile.write(b"<!doctype html><title>Upgrade</title>")
            if not path.startswith(prefix):return self.send_error(404)
            name=path[len(prefix)-1:]
            if self.current:
                if self.interrupted_install and name=="/assets/garden-spring.webp":
                    Upgrade.failed+=1
                    return self.send_error(503)
                self.path=name
                return super().do_GET()
            data=old.get(name)
            if data is None:return self.send_error(404)
            self.send_response(200)
            ext=".html" if name=="/" else "."+name.rsplit(".",1)[-1]
            self.send_header("Content-Type",serve.MIME[ext])
            self.send_header("Cache-Control","no-cache")
            self.send_header("Content-Length",str(len(data)))
            self.end_headers()
            self.wfile.write(data)
    with game_server(Upgrade) as host,browser(engine) as ctx:
        url=host+prefix[1:]
        p=ctx.new_page()
        p.goto(url)
        p.wait_for_selector(".begin:enabled")
        wait_cache(p)
        assert p.evaluate("Farm.key")==old_key
        legacy=seed_14(p) if from_14 else seed_13(p) if from_13 else p.evaluate("""()=>{
            const s=Farm.create('boy','阿禾','杏子');
            s.day=22;s.minute=938;s.coins=264;s.bag.egg=13;s.seeds.carrot=7;s.hens=4;s.decor=3;
            s.plots[1]={id:'carrot',age:11,watered:true};
            if(s.v>=2){
                s.flow=false;s.pace=.5;s.chicks=[2];s.pig=3;s.sty=true;
                s.granary.stock=6;s.granary.hen=['maize','grain'];s.granary.pig=['carrot'];
                s.visited=Farm.places.slice();s.bag.carrot=8;s.kept.carrot=6;
                s.flags=['timber','bridgeLights'];s.keepsakes=[7,15,0,0];s.recipes=['pie'];s.meals=1;
                s.fishBest.sunfish=21;s.fishCount=1;s.casts=1;s.released=1;
                s.bonds.vera=12;s.shared.vera=2;s.buildings=['well'];s.album=['lanternNight'];
                Farm.note(s,'桥上的灯已经亮了。');
                if(s.v===3){
                    Farm.travel(s,'garden',720,640);
                    Garden.plant(s,'老院子','明年一起回来看。');
                    s.pasture.cat=14;
                }
                Farm.validate(s);
                // 同源还留有更早的存档和相反的音量偏好，升级应优先选择 .2。
                localStorage.setItem(Farm.legacyKey,'{"v":1}');
                localStorage.setItem(Farm.legacyKey+'.audio','1');
            }
            localStorage.setItem(Farm.key,JSON.stringify(s));
            localStorage.setItem(Farm.key+'.audio','0');
            return JSON.stringify(s)
        }""")
        Upgrade.current=True
        if interrupted:
            # 在安装最后一批资源时断掉一张大图，不能让半套缓存接管旧玩家。
            Upgrade.interrupted_install=True
            p.evaluate("""async()=>{
                const reg=await navigator.serviceWorker.ready;
                const stopped=new Promise((resolve,reject)=>{
                  const wait=setTimeout(()=>reject(Error("缺图后安装没有停止")),55000);
                  reg.addEventListener("updatefound",()=>{
                    const installing=reg.installing;
                    const check=()=>{
                      if(installing.state==='redundant'){clearTimeout(wait);resolve()}
                      if(installing.state==='installed'){clearTimeout(wait);reject(Error("缺失文件时安装了新版本"))}
                    };
                    installing.addEventListener("statechange",check);check();
                  },{once:true});
                });
                await reg.update();await stopped;
            }""")
            assert Upgrade.failed>0
            keys=p.evaluate("caches.keys()")
            assert len(keys)==1 and keys[0].startswith("evening-breeze-yard-"+old_cache+"-"),keys
            ctx.set_offline(True)
            p.reload(wait_until="load")
            p.wait_for_selector(".begin:enabled")
            assert p.evaluate("Farm.key")==old_key and p.evaluate("localStorage.getItem(Farm.key)")==legacy
            assert p.evaluate("localStorage.getItem('evening-breeze.valley.save.7')===null")
            print(f"{engine} 升级缺图时，旧版仍可断网重开，存档逐字节保留",flush=True)
            ctx.set_offline(False)
            Upgrade.interrupted_install=False
        p.evaluate("async()=>{const r=await navigator.serviceWorker.ready;await r.update()}")
        # 观察旧版所在作用域的实际安装状态。脚本下载完成时，新版几十张画可能还在写入。
        observer=ctx.new_page()
        observer.goto(host+"ready.html")
        observer.evaluate("""async url=>{
            const reg=await navigator.serviceWorker.getRegistration(url);
            const next=reg.waiting||reg.installing;
            if(!next)throw Error('没有发现新版本');
            window.awaitState=want=>new Promise((resolve,reject)=>{
              const timer=setTimeout(()=>finish(new Error('等待 '+want+' 超时，当前 '+next.state)),55000);
              function finish(error){
                clearTimeout(timer);next.removeEventListener('statechange',check);
                if(error)reject(error);else resolve();
              }
              function check(){
                if(next.state===want)finish();
                else if(next.state==='redundant')finish(Error('安装未完成，旧版仍被保留'));
              }
              next.addEventListener('statechange',check);check();
            });
            await awaitState('installed');
        }""", url)
        assert p.evaluate("Farm.key")==old_key
        if interrupted:
            print("重试安装后，旧窗口内",p.evaluate("""async()=>Promise.all((await caches.keys()).map(async k=>[k,(await (await caches.open(k)).keys()).length]))"""),flush=True)
        p.close()
        observer.evaluate("()=>awaitState('activated')")
        g=Game(ctx,url,engine,844,True);p=g.p
        assert p.evaluate("Farm.key==='evening-breeze.valley.save.7'"), "旧页面关闭后未进入新版"
        assert p.evaluate("localStorage.getItem(Farm.key)===null")
        observer.close()
        check_cache(p)
        g.click("start")
        g.until("s.v===7&&s.name==='阿禾'&&s.dog==='杏子'&&s.day===22&&s.coins===264&&s.bag.egg===13&&s.hens===4&&s.plots.length===10&&s.plots[1].watered&&s.seeds.carrot===7&&s.decor===3")
        verify_16(p,g.state())
        assert p.evaluate("key=>localStorage.getItem(key)",old_key)==legacy
        assert p.locator(".music").get_attribute("aria-label")=="开启声音"
        ctx.set_offline(True)
        if from_14:
            verify_14(p,legacy,g.state())
            g.click("sound")
            assert p.evaluate("localStorage.getItem(Farm.key+'.audio')==='1'&&localStorage.getItem(Farm.millKey+'.audio')==='0'")
            g.move("coast")
        if from_13:
            verify_13(p,legacy,g.state())
            g.click("sound")
            assert p.evaluate("k=>localStorage.getItem(Farm.key+'.audio')==='1'&&localStorage.getItem(k+'.audio')==='0'",old_key)
            g.move("works")
        if from_11 or from_12:
            before=json.loads(legacy)
            after=g.state()
            for key in before:
                if key in ("bag","kept","fishBest"):
                    for k,v in before[key].items():assert after[key][k]==v
                elif key not in ("v","stamp","minute","plots","pace","flow","x","y"):
                    assert before[key]==after[key],key
            # 第七个地点写入后再重开，避免误判旧版 visited 长度溢出而退回 .2。
            g.move("lake" if from_12 else "garden")
            g.click("sound")
            assert p.evaluate("k=>localStorage.getItem(Farm.key+'.audio')==='1'&&localStorage.getItem(k+'.audio')==='0'",old_key)
        p.reload(wait_until="load");g.click("start")
        p.wait_for_selector("#world:visible")
        assert g.state()["coins"]==264 and g.state()["dog"]=="杏子"
        verify_16(p,g.state())
        assert p.evaluate("key=>localStorage.getItem(key)",old_key)==legacy
        if from_14:
            assert g.state()["place"]=="coast"
            assert p.locator(".music").get_attribute("aria-label")=="关闭声音"
            verify_14(p,legacy,g.state())
            assert p.evaluate("""()=>{const s=JSON.parse(localStorage.getItem(Farm.key)),i=Air.imageFor(s);
              return i.complete&&i.naturalWidth>0&&i.src.endsWith('coast-winter.webp')}""")
            print("1.4 常住名字、白鸭首获、鸭蛋留菜与仓储、工具、雇工翻倍、14 日账本、冬日海湾离线重开通过",flush=True)
        if from_13:
            assert g.state()["place"]=="works"
            g.until("Ranch.total(s)===42&&Works.ready(s)===0&&s.crown.parts.length===1&&s.warehouse.stock.wood===9")
            assert p.locator(".music").get_attribute("aria-label")=="关闭声音"
            assert p.evaluate("localStorage.getItem(Farm.lakeKey)===localStorage.getItem('evening-breeze.valley.save.4')")
            print("1.3 旧鸡猪、36 只满栏动物、名字、加餐、产物、留菜、仓库、默认工具、王城工期和工场起点通过",flush=True)
        if from_12:
            assert g.state()["place"]=="lake" and len(g.state()["visited"])==8
            assert g.state()["garden"]["letter"]=="明年一起回来看。" and g.state()["pasture"]["cat"]==14
        if from_11:
            assert g.state()["place"]=="garden" and len(g.state()["visited"])==7
            assert p.locator(".music").get_attribute("aria-label")=="关闭声音"
            assert p.evaluate("localStorage.getItem(Farm.previousKey)")==legacy
        assert not g.errors,g.errors
        print(f"{engine} 从真实 v{old_version} 页面升级、子目录访问、旧档保留、静音继承、断网重开通过",flush=True)


if __name__=="__main__":
    engine=sys.argv[1] if len(sys.argv)>1 else "edge"
    if "--upgrade-only" not in sys.argv:offline(engine)
    if "--upgrade" in sys.argv or "--upgrade-only" in sys.argv:
        upgrade(engine,"--interrupt" in sys.argv,*[f"--from-1.{i}" in sys.argv for i in range(1,5)])
