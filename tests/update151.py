"""在同一回环地址切换 1.5.0 和 1.5.1 网站，验证旧缓存、断点重试和共用 .6 存档。"""
from io import BytesIO
import json
from pathlib import Path
import subprocess
import sys
import tarfile
from urllib.parse import unquote, urlsplit

from browser import ROOT, Game, serve
from offline import browser, game_server, wait_cache
import package_game


BASE="e8c80222287fbaba0fe8551c3921237b1d0af059"
PREFIX="/Evening-Breeze-Valley/"
SAVE="evening-breeze.valley.save.6"
MISSING="assets/garden-spring.webp"


def published_150():
    # 只读已发布的本地 Git 对象，不切分支、不访问网络，也不把旧版解压到工程。
    raw=subprocess.check_output(["git","archive","--format=tar",BASE],cwd=ROOT)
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


def check_state(g,before,meals=0):
    p=g.p
    p.wait_for_selector("#world:visible")
    g.until("s.place==='coast'&&s.v===6&&Tide.count(s)===2&&Sailing.count(s)===1")
    s=g.state()
    for key in ("name","dog","role","coast","tide","sailing","coins","visited","bag","kept","diary"):
        assert s[key]==before[key],key
    assert s["day"]==2+meals
    assert s["rare"]["puffin"]==dict(since=1,name="小桔子",food=4-meals,days=1+meals,stock=1+meals)
    assert s["bag"]["minnow"]==3 and s["kept"]["minnow"]==2
    assert p.locator(".music").get_attribute("aria-label")=="开启声音"
    assert p.evaluate("Farm.key")==SAVE
    assert p.evaluate("localStorage.getItem(Farm.key+'.audio')")=="0"


def cached(p,files):
    name,urls=p.evaluate("""async()=>{
        const keys=await caches.keys();
        if(keys.length!==1)throw Error('缓存未正常替换 '+JSON.stringify(keys));
        const cache=await caches.open(keys[0]);
        return [keys[0],(await cache.keys()).map(r=>r.url)];
    }""")
    assert name.endswith("-"+p.url),name
    expected={p.url+k for k in files if k not in ("sw.js",".nojekyll")}|{p.url}
    assert expected==set(urls),(name,expected^set(urls))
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


def run(engine):
    old=published_150()
    new=package_game.site_files()
    assert MISSING in new and old["sw.js"]!=new["sw.js"]

    class Site(serve.Game):
        files=old
        broken=False
        failed=0

        def do_GET(self):
            path=unquote(urlsplit(self.path).path)
            if path=="/ready.html":
                name,data="ready.html",b"<!doctype html><title>Upgrade</title>"
            elif path.startswith(PREFIX):
                name=path[len(PREFIX):] or "index.html"
                if self.broken and name==MISSING:
                    Site.failed+=1
                    return self.send_error(503)
                data=self.files.get(name)
                if data is None:return self.send_error(404)
            else:return self.send_error(404)
            self.send_response(200)
            self.send_header("Content-Type",serve.MIME.get(Path(name).suffix,"application/octet-stream"))
            self.send_header("Content-Length",str(len(data)))
            self.send_header("Cache-Control","no-cache")
            self.end_headers()
            self.wfile.write(data)

    with game_server(Site) as host,browser(engine) as ctx:
        url=host+PREFIX[1:]
        g=Game(ctx,url,engine,844,True)
        p=g.p
        wait_cache(p)
        assert p.locator(".edition").inner_text().endswith("1.5")
        assert p.evaluate("Farm.key")==SAVE
        original=cached(p,old)
        assert original.startswith("evening-breeze-yard-150b-")
        raw=seed(p)
        before=json.loads(raw)
        observer=ctx.new_page()
        observer.goto(host+"ready.html")
        Site.files=new
        Site.broken=True
        update(observer,url,True)
        assert Site.failed>0 and cached(p,old)==original
        ctx.set_offline(True)
        p.reload(wait_until="load")
        p.wait_for_selector(".begin:enabled[data-act=start]")
        assert p.locator(".edition").inner_text().endswith("1.5")
        assert p.evaluate("localStorage.getItem(Farm.key)")==raw
        print(engine,"缺图中断后 1.5.0 仍可离线重开，旧档逐字节一致",flush=True)

        Site.broken=False
        ctx.set_offline(False)
        update(observer,url,False)
        assert p.locator(".edition").inner_text().endswith("1.5")
        # 此时旧标签仍被 150b 接管，直达页应读到新版本，存档键和值保持不变。
        direct=Game(ctx,url+"play.html",engine,844,True)
        assert direct.p.locator(".edition").inner_text().endswith("1.5.1")
        assert direct.p.evaluate("localStorage.getItem(Farm.key)")==raw
        assert not direct.errors,direct.errors
        direct.p.close()
        print(engine,"旧首页还在时，直达页能打开新版本并读到原档",flush=True)
        p.close()
        observer.evaluate("()=>activated()")
        observer.close()
        ctx.set_offline(True)
        g=Game(ctx,url,engine,844,True)
        p=g.p
        assert p.locator(".edition").inner_text().endswith("1.5.1")
        bundles=[k for k in new if k.startswith("valley-") and k.endswith(".js")]
        assert len(bundles)==1 and p.locator("script[src]").count()==1
        assert p.locator("script[src]").get_attribute("src")==bundles[0]
        assert not p.locator('link[rel="stylesheet"]').count() and p.locator("style").count()
        assert p.evaluate("Farm.key")==SAVE and p.evaluate("localStorage.getItem(Farm.key)")==raw
        installed=cached(p,new)
        assert installed!=original
        print(engine,"已按实际网站清单核对",len(new)-1,"个离线缓存地址，脚本和内联样式已载入",flush=True)
        g.click("start")
        check_state(g,before)
        g.click("context");g.click("rare","sea");g.click("rareCare","puffin");g.page("rareCare")
        assert p.locator("#panel h2").inner_text()=="小桔子"
        g.click("close")
        g.tomorrow()
        check_state(g,before,1)
        p.reload(wait_until="load")
        g.click("start")
        check_state(g,before,1)
        assert not g.errors,g.errors
        print(engine,"1.5.0 → 1.5.1 离线接管、角色与静音、潮池与航印、海鹦口粮 4 → 3、海玻璃 1 → 2 和再次离线重开通过",installed,flush=True)


if __name__=="__main__":
    run(sys.argv[1] if len(sys.argv)>1 else "edge")
