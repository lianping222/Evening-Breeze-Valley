"""在同一回环地址从 1.5.0 或 1.5.1 升级到当前网站，验证断点重试和 .6 到 .7 的保留式迁移。"""
import argparse
from io import BytesIO
import json
from pathlib import Path
import subprocess
import tarfile
from urllib.parse import unquote, urlsplit
from zipfile import ZipFile

from browser import ROOT, Game, serve
from offline import browser, game_server, wait_cache
import package_game


BASES={
    "1.5.0":("e8c80222287fbaba0fe8551c3921237b1d0af059","1.5","150b"),
    "1.5.1":("72d5d7f54f5a9cc0f75d209b444a89d18e15c459","1.5.1","151c"),
}
OLD="evening-breeze.valley.save.6"
SAVE="evening-breeze.valley.save.7"
SEAFOOD=dict.fromkeys(("pomfret","prawn","blueCrab"),0)
MISSING="assets/garden-spring.webp"


def published(commit):
    # 只读已发布的本地 Git 对象，不切分支、不访问网络，也不把旧版解压到工程。
    raw=subprocess.check_output(["git","archive","--format=tar",commit],cwd=ROOT)
    with tarfile.open(fileobj=BytesIO(raw)) as files:
        return {f.name:files.extractfile(f).read() for f in files if f.isfile()}


def seed(p):
    # 初始资料由旧版规则创建。海鹦已吃过一天，仍有四天口粮和一份未卖的海玻璃。
    return p.evaluate("""()=>{
      const s=Farm.create('girl','晚霞','杏子');
      if(!Farm.travel(s,'coast',786,698)||!Tide.find(s,0)||!Tide.find(s,2)||
         !Rare.adopt(s,'puffin','小桔子'))throw Error('旧版赶海或领养失败');
      s.bag.minnow=8;
      if(!Farm.reserve(s,'minnow',2)||!Rare.feed(s,'puffin',5))throw Error('备粮失败');
      const b=Sailing.launch(0);
      Sailing.steer(b,Sailing.stops[0].lane);
      for(let i=0;i<600&&!b.arrived;i++)Sailing.sail(b,1/60);
      if(!Sailing.stamp(s,b))throw Error('第一枚航印没有盖上');
      Farm.advance(s,1440);
      s.stamp=Date.now();Crown.clock(s,s.stamp);Ledger.observe(s);
      const raw=JSON.stringify(Farm.validate(JSON.parse(JSON.stringify(s))));
      localStorage.setItem(Farm.key,raw);
      localStorage.setItem(Farm.key+'.audio','0');
      return raw;
    }""")


def check_cover(p,raw,new):
    # 封面只预读旧档。真正进游戏后才建立新版存档。
    assert p.evaluate("Farm.key")==(SAVE if new else OLD)
    assert p.evaluate("key=>localStorage.getItem(key)",OLD)==raw
    assert p.evaluate("key=>localStorage.getItem(key)",SAVE) is None
    if new:
        assert p.evaluate("Farm.coastKey")==OLD
        assert p.locator("#enterText").inner_text()=="回到山谷"


def check_state(g,raw,meals=0):
    p=g.p
    before=json.loads(raw)
    p.wait_for_selector("#world:visible")
    g.until("s.place==='coast'&&s.v===7&&Tide.count(s)===2&&Sailing.count(s)===1")
    s=g.state()
    for key in ("name","dog","role","coast","tide","sailing","coins","visited","diary","haul"):
        assert s[key]==before[key],key
    for key in ("bag","kept"):
        assert s[key]=={**before[key],**SEAFOOD},key
    rare_keys=p.evaluate("Rare.ids.map(k=>Rare.animals[k].key)")
    box=before["warehouse"]
    assert s["warehouse"]=={
        **box,
        "stock":{**box["stock"],**SEAFOOD,**dict.fromkeys(rare_keys,0)},
        "carry":{**box["carry"],**SEAFOOD},
        "fresh":{"seaGlass":meals} if meals else {},
    }
    assert s["fleet"]==dict(boat=1,net=1,trips=0)
    assert s["day"]==2+meals
    assert s["rare"]["puffin"]==dict(since=1,name="小桔子",food=4-meals,days=1+meals,stock=1+meals)
    assert s["bag"]["minnow"]==3 and s["kept"]["minnow"]==2
    assert p.locator(".music").get_attribute("aria-label")=="开启声音"
    assert p.evaluate("Farm.key")==SAVE
    assert p.evaluate("localStorage.getItem(Farm.coastKey)")==raw
    assert p.evaluate("localStorage.getItem(Farm.coastKey+'.audio')")=="0"
    assert p.evaluate("localStorage.getItem(Farm.key+'.audio')") is None
    assert p.evaluate("s=>Farm.validate(s).v===7",s)


def cached(p,files,scope=None):
    scope=scope or p.url
    name,urls=p.evaluate("""async()=>{
        const keys=await caches.keys();
        if(keys.length!==1)throw Error('缓存未正常替换 '+JSON.stringify(keys));
        const cache=await caches.open(keys[0]);
        return [keys[0],(await cache.keys()).map(r=>r.url)];
    }""")
    assert name.endswith("-"+scope),name
    expected={scope+k for k in files if k not in ("sw.js",".nojekyll")}|{scope}
    assert expected==set(urls),(name,len(urls),sorted(expected^set(urls))[:5])
    return name


def update(observer,url,blocked):
    # 观察页不在游戏 scope 中，旧标签关闭后仍能等到激活完成。
    observer.evaluate("""async([url,blocked])=>{
      const reg=await navigator.serviceWorker.getRegistration(url);
      const wait=(worker,target)=>new Promise((resolve,reject)=>{
        const timer=setTimeout(()=>finish(Error('等待 '+target+' 超时，当前 '+worker.state)),65000);
        function finish(error){
          clearTimeout(timer);worker.removeEventListener('statechange',check);
          if(error)reject(error);else resolve();
        }
        function check(){
          if(worker.state===target)finish();
          else if(worker.state==='redundant'||blocked&&worker.state==='installed')
            finish(Error('意外的安装状态 '+worker.state));
        }
        worker.addEventListener('statechange',check);check();
      });
      const found=new Promise((resolve,reject)=>{
        const timer=setTimeout(()=>reject(Error('没有发现新版本')),20000);
        reg.addEventListener('updatefound',()=>{clearTimeout(timer);resolve(reg.installing)},{once:true});
      });
      await reg.update();
      const worker=await found;
      await wait(worker,blocked?'redundant':'installed');
      window.activated=()=>wait(worker,'activated');
    }""",[url,blocked])


def check_direct(ctx,url,engine,edition,raw):
    direct=Game(ctx,url+"play.html",engine,844,True)
    assert direct.p.locator(".edition").inner_text().endswith(edition)
    check_cover(direct.p,raw,edition==package_game.VERSION)
    assert not direct.errors,direct.errors
    direct.p.close()


def run(engine,source="1.5.0",drop=False,immediate=False):
    if drop:
        source="1.5.1"
    commit,edition,cache=BASES[source]
    target=package_game.VERSION
    prefix="/s/demo/" if drop else "/Evening-Breeze-Valley/"
    if drop:
        cache+="-drop"
        folder=package_game.DROP.parent
        name="晚风谷-花生壳Drop-"+source+".zip"
        prior=folder/"回退"/name
        with ZipFile(prior if prior.exists() else folder/name) as z:
            old={k:z.read(k) for k in z.namelist()}
        package_game.verify(package_game.DROP,package_game.drop_files())
        with ZipFile(package_game.DROP) as z:
            new={k:z.read(k) for k in z.namelist()}
        assert "manifest.json" in new and ".nojekyll" not in new
    else:
        old=published(commit)
        new=package_game.site_files()
    assert MISSING in new and old["sw.js"]!=new["sw.js"]
    assert ("play.html" in old)==(source=="1.5.1")

    class Site(serve.Game):
        files=old
        broken=False
        failed=0

        def do_GET(self):
            path=unquote(urlsplit(self.path).path)
            if path=="/ready.html":
                name,data="ready.html",b"<!doctype html><title>Upgrade</title>"
            elif path.startswith(prefix):
                name=path[len(prefix):] or "index.html"
                if self.broken and name==MISSING:
                    Site.failed+=1
                    return self.send_error(503)
                data=self.files.get(name)
                if data is None:return self.send_error(404)
            else:return self.send_error(404)
            self.send_response(200)
            self.send_header("Content-Type",serve.MIME.get(Path(name).suffix,"application/json" if name=="manifest.json" else "application/octet-stream"))
            self.send_header("Content-Length",str(len(data)))
            self.send_header("Cache-Control","no-cache")
            self.end_headers()
            self.wfile.write(data)

    with game_server(Site) as host,browser(engine) as ctx:
        url=host+prefix[1:]
        g=Game(ctx,url,engine,844,True)
        p=g.p
        wait_cache(p)
        assert p.locator(".edition").inner_text().endswith(edition)
        assert p.evaluate("Farm.key")==OLD
        original=cached(p,old)
        assert original=="evening-breeze-yard-"+cache+"-"+url
        raw=seed(p)
        assert json.loads(raw)["v"]==6
        observer=ctx.new_page()
        observer.goto(host+"ready.html")
        Site.files=new
        Site.broken=True
        update(observer,url,True)
        assert Site.failed>0 and cached(p,old)==original
        ctx.set_offline(True)
        p.reload(wait_until="load")
        p.wait_for_selector(".begin:enabled[data-act=start]")
        assert p.locator(".edition").inner_text().endswith(edition)
        check_cover(p,raw,False)
        print(engine,"缺图中断后",source,"仍可离线重开，旧档逐字节一致",flush=True)

        Site.broken=False
        ctx.set_offline(False)
        update(observer,url,False)
        assert p.locator(".edition").inner_text().endswith(edition)
        # 150b 没有收录直达页，联网会拿到新页面。151c 缓存了两个入口，旧标签关闭前两者都沿用旧版。
        if "play.html" in old:
            ctx.set_offline(True)
            check_direct(ctx,url,engine,edition,raw)
            ctx.set_offline(False)
            print(engine,"旧首页还在时，断网直达页仍为",source,"并读到原档",flush=True)
        else:
            check_direct(ctx,url,engine,target,raw)
            print(engine,"旧首页还在时，联网直达页已是",target,"并读到原档",flush=True)
        p.close()
        observer.evaluate("()=>activated()")
        if not immediate:
            ready=cached(observer,new,url)
            assert ready!=original
            print(engine,"新缓存已激活，离线清单完整",ready,flush=True)
        observer.close()
        ctx.set_offline(True)
        g=Game(ctx,url,engine,844,True)
        p=g.p
        assert p.locator(".edition").inner_text().endswith(target)
        bundles=[k for k in new if k.startswith("valley-") and k.endswith(".js")]
        assert len(bundles)==1 and p.locator("script[src]").count()==1
        assert p.locator("script[src]").get_attribute("src")==bundles[0]
        assert not p.locator('link[rel="stylesheet"]').count() and p.locator("style").count()
        check_cover(p,raw,True)
        installed=cached(p,new)
        assert installed!=original
        assert installed==new["sw.js"].decode().split("const version='",1)[1].split("'",1)[0]+url
        check_direct(ctx,url,engine,target,raw)
        print(engine,"已按实际网站清单核对",len(new)-int(".nojekyll" in new),"个离线缓存地址，两个入口均已切换到",target,flush=True)
        g.click("start")
        check_state(g,raw)
        g.click("context");g.click("rare","sea");g.click("rareCare","puffin");g.page("rareCare")
        assert p.locator("#panel h2").inner_text()=="小桔子"
        g.click("close")
        g.tomorrow()
        check_state(g,raw,1)
        p.reload(wait_until="load")
        g.click("start")
        check_state(g,raw,1)
        assert not g.errors,g.errors
        print(engine,source,"→",target,"离线接管、角色与静音、潮池与航印、海鹦口粮 4 → 3、海玻璃 1 → 2 和再次离线重开通过",installed,flush=True)


if __name__=="__main__":
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument("engine",nargs="?",default="edge")
    parser.add_argument("--from-1.5.1",dest="source",action="store_const",const="1.5.1",default="1.5.0",
                        help="从已缓存 play.html 的 1.5.1 升级，默认从 1.5.0 升级")
    parser.add_argument("--drop",action="store_true",help="仅在回环地址用本机两份花生壳 ZIP 测试升级")
    parser.add_argument("--immediate",action="store_true",help="激活后直接断网重开，再核对完整缓存")
    args=parser.parse_args()
    run(args.engine,args.source,args.drop,args.immediate)
