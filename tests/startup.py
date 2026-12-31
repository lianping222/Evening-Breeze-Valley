"""对比 1.5.0 和本地版的首屏。仅使用回环地址、临时测试档和独立浏览器。"""
from contextlib import contextmanager
import json
import re
import subprocess
import sys
import tarfile
from tempfile import TemporaryDirectory
from pathlib import Path
from urllib.parse import urlsplit, unquote

from playwright.sync_api import TimeoutError as BrowserTimeout
from browser import ROOT, QA, serve, sync_playwright
from offline import game_server


BASE="faebde1"
OUT=QA/"startup"
REMOTE_ART=re.compile(r"/assets/(?:craftspeople|castle|worksites|works(?:-spring|-autumn|-winter)?)\.webp(?:\?.*)?$")
# 在开始按钮真正可用的那个微任务取样，不以 load 或网络空闲当作首屏完成。
WATCH="""(()=>{
  performance.setResourceTimingBufferSize(1000);
  const obs=new MutationObserver(()=>{
    const entry=document.querySelector('.begin:enabled[data-act="start"]');
    if(!entry)return;
    window.firstStart=performance.now();
    obs.disconnect();
  });
  obs.observe(document,{attributes:true,attributeFilter:['disabled','data-act'],childList:true,subtree:true});
})()"""


@contextmanager
def source(old):
    if not old:
        yield ROOT
        return
    # 只还原旧提交中属于运行清单的文件，不切分支，不覆盖当前目录。
    files=subprocess.check_output(["git","ls-tree","-r","--name-only",BASE],cwd=ROOT).decode().splitlines()
    wanted=sorted(set(serve.FILES).intersection(files))
    previous=serve.ROOT
    with TemporaryDirectory(dir=OUT) as temp:
        folder=Path(temp)
        with subprocess.Popen(["git","archive","--format=tar",BASE,"--",*wanted],cwd=ROOT,
                              stdout=subprocess.PIPE) as proc:
            with tarfile.open(fileobj=proc.stdout,mode="r|") as archive:
                for part in archive:
                    if part.isfile() and part.name in wanted:
                        target=folder/part.name
                        target.parent.mkdir(exist_ok=True,parents=True)
                        target.write_bytes(archive.extractfile(part).read())
            proc.stdout.read()
            assert proc.wait()==0
        serve.ROOT=folder
        try:yield folder
        finally:serve.ROOT=previous


def snapshot(p,local,mode):
    sample=p.evaluate("""()=>{
      const cutoff=window.firstStart||performance.now();
      const responses=[...performance.getEntriesByType('navigation'),...performance.getEntriesByType('resource')]
        .filter(e=>e.responseEnd>0&&e.responseEnd<=cutoff)
        .map(e=>[e.name,e.encodedBodySize||0,e.responseEnd]);
      return {ready:!!window.firstStart,ms:Math.round(cutoff),responses,
              button:document.querySelector('.begin')?.innerText};
    }""")
    items=[]
    # file:// 不提供完整的 Resource Timing 明细，不能把一个入口文件当作整页下载量。
    if local:
        sample.pop("responses")
        return sample
    for url,n,ms in sample.pop("responses"):
        path=unquote(urlsplit(url).path.lstrip('/')) or "index.html"
        if path not in serve.FILES:continue
        source="browser"
        if mode=="fail" and REMOTE_ART.search(url):n=len(b"unavailable");source="503"
        items.append(dict(path=path,bytes=n,ms=round(ms),source=source))
    return dict(sample,requests=len(items),bytes=sum(v['bytes'] for v in items),files=items)


def home(p,version,resume=False):
    p.locator(".begin[data-act=start]").tap()
    if not resume:
        p.locator('[data-act="role"][data-id="girl"]').tap()
        p.locator("#yourName").fill("海风")
        p.locator("#dogName").fill("杏子")
        p.locator('[data-act="confirm"]').tap()
    p.wait_for_selector("#world:visible")
    p.wait_for_selector("#modal",state="hidden")
    p.wait_for_function("""version=>{
      const s=JSON.parse(localStorage.getItem(Farm.key));
      return s&&s.place==='cottage'&&s.name==='海风'&&s.dog==='杏子'&&s.role==='girl'&&s.coins===20&&
        s.v===version&&Farm.validate(s).v===version&&Air.imageFor(s).naturalWidth>0;
    }""",arg=version)


def run(b,engine,url,folder,old,mode):
    local=mode=="file"
    ctx=b.new_context(viewport={"width":390,"height":844},has_touch=True,is_mobile=True,
                      device_scale_factor=2,service_workers="block")
    held=[]
    def release():
        while held:held.pop().abort()
    try:
        p=ctx.new_page()
        p.set_default_timeout(13000)
        p.add_init_script(WATCH)
        errors=[];hits=[]
        p.on("pageerror",lambda e:errors.append(str(e)))
        def withhold(route):
            hits.append(urlsplit(route.request.url).path)
            if mode=="hold":held.append(route)
            else:route.fulfill(status=503,body="unavailable")
        if mode in ("hold","fail"):
            p.route(REMOTE_ART,withhold)
            # 新版首屏不再请求这三张图，故障场景专门提前发出请求，使其在点击前已被拦截。
            # 正常首屏和旧版故障复现不加探针，统计不混入模拟流量。
            if not old:
                p.add_init_script("""(()=>{
                    window.slowExamples=['craftspeople','worksites','castle'].map(name=>{
                      const img=new Image();img.src='assets/'+name+'.webp';return img;
                    });
                })()""")
        p.goto((folder/"index.html").as_uri() if local else url,wait_until="domcontentloaded")
        try:
            p.wait_for_function("""()=>window.firstStart||
                document.querySelector('.begin:enabled:not([data-act="start"])')!==null""",
                timeout=4000 if old and mode=="hold" else 13000)
        except BrowserTimeout:
            if not (old and mode=="hold"):raise
        report=snapshot(p,local,mode)
        which=BASE if old else "local"
        report.update(version=which,engine=engine,mode=mode,blocked=hits.copy())
        (OUT/f"{engine}-{which}-{mode}.json").write_text(
            json.dumps(report,ensure_ascii=False,indent=2),encoding="utf-8")
        if not local:
            count=sum(v["path"].endswith(".webp") and v["source"]!="503" for v in report["files"])
            print(engine,which,mode,report["button"],report["requests"],"个已完成响应，",
                  report["bytes"],"字节，",count,"张 WebP，",report["ms"],"ms，阻断",hits,flush=True)
            if mode=="normal":
                art=[v["path"] for v in report["files"] if REMOTE_ART.search("/"+v["path"])]
                assert bool(art)==old,art
        if old and mode in ("hold","fail"):
            assert hits and not report["ready"] and p.evaluate("localStorage.getItem(Farm.key)===null")
            if mode=="hold":assert p.locator(".begin").is_disabled()
            else:assert report["button"]=="重新打开"
            return report
        assert report["ready"],report["button"]
        if mode in ("hold","fail"):assert len(set(hits))>=3,hits
        home(p,6 if old else 7)
        release()
        p.reload(wait_until="domcontentloaded")
        home(p,6 if old else 7,True)
        assert not errors,errors
        print(engine,which,mode,"触屏选人、进小屋、刷新并读回玩家和金毛名字通过",flush=True)
        return report
    finally:
        release()
        ctx.close()


def test(engine):
    OUT.mkdir(parents=True,exist_ok=True)
    result=[]
    with sync_playwright() as pw:
        b=pw.chromium.launch(channel="msedge") if engine=="edge" else getattr(pw,engine).launch()
        try:
            for old in (True,False):
                if old and "--current-only" in sys.argv or not old and "--baseline-only" in sys.argv:continue
                with source(old) as folder,game_server(serve.Game) as url:
                    result.append(run(b,engine,url,folder,old,"normal"))
                    for mode in ("hold","fail"):run(b,engine,url,folder,old,mode)
                    if not old and "--file" in sys.argv:run(b,engine,url,folder,False,"file")
        finally:b.close()
    if len(result)==2:
        a,z=result
        print(engine,"首次可点前完成的响应体",a["bytes"],"→",z["bytes"],"字节",
              f'减少 {1-z["bytes"]/a["bytes"]:.1%}',flush=True)


if __name__=="__main__":
    test(sys.argv[1] if len(sys.argv)>1 else "edge")
