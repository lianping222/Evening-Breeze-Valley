"""只在独立浏览器中模拟缺文件、双窗口和存储配额异常。"""
from browser import Game, serve
from offline import browser, game_server
import json
import sys


def provide(g, obj):
    g.p.locator("#file").set_input_files({
        "name": "晚风谷.json", "mimeType": "application/json",
        "buffer": json.dumps(obj, ensure_ascii=False).encode(),
    })
    g.page("restore")


def retry(engine):
    with game_server(serve.Game) as url, browser(engine, service_workers="block") as ctx:
        seen=[]
        def missing(route):
            seen.append(route.request.url)
            route.fulfill(status=404, body="missing")
        ctx.route("**/air.js", missing)
        p=ctx.new_page()
        p.goto(url)
        p.wait_for_function("document.querySelector('#enterText').textContent==='重新打开'")
        assert seen and p.evaluate("localStorage.length===0")
        ctx.unroute("**/air.js")
        with p.expect_navigation(wait_until="load"):
            p.locator(".begin").tap()
        p.wait_for_function("document.querySelector('#enterText')?.textContent==='走进山谷'")
        assert not p.evaluate("openingError")
        p.close()
        print("启动文件缺失时可重试，成功重载前未写入新进度", flush=True)
        g=Game(ctx,url,engine,844,True)
        p=g.p
        g.start()
        # 网络中断时，已导入的数据要等场景加载完才替换当前小院。
        seen.clear()
        ctx.route("**/assets/brook.webp", missing)
        imported=g.state()
        imported.update(name="小鹿",coins=46,place="brook",x=618,y=682,visited=["cottage","brook"])
        g.click("menu")
        provide(g,imported)
        g.click("restore")
        p.wait_for_function("document.querySelector('#notice').textContent.includes('现有进度没有变化')")
        assert seen and g.state()["name"]=="小禾" and g.state()["coins"]==20
        p.wait_for_selector('#panel[data-page="restore"]')
        ctx.unroute("**/assets/brook.webp")
        p.wait_for_timeout(2600)
        g.click("restore")
        g.until("s.name==='小鹿'&&s.coins===46&&s.place==='brook'")
        assert not any(isinstance(err,tuple) for err in g.errors),g.errors
        g.errors.clear()
        print("缺少存档目的地时保留原小院，恢复网络后可再次确认", flush=True)
        # 第二个标签页更新后，旧页面不能用自己的旧内容覆盖它。
        g.click("menu")
        two=Game(ctx,url,engine,844,True)
        two.click("start")
        two.p.wait_for_selector("#world:visible")
        two.click("menu");two.click("change")
        two.p.fill("#yourName","第二户")
        two.click("confirm")
        two.until("s.name==='第二户'")
        p.bring_to_front()
        g.click("close")
        g.click("menu")
        assert "无法自动保存" in p.locator("#panel").inner_text()
        assert two.state()["name"]=="第二户"
        with p.expect_download() as ev:g.click("export")
        assert json.loads(ev.value.path().read_text(encoding="utf-8"))["name"]=="小鹿"
        two.p.close()
        p.reload();g.click("start")
        p.wait_for_selector("#world:visible")
        assert g.state()["name"]=="第二户"
        print("两个窗口的进度冲突已拦截，旧窗口可单独导出，重新打开读取新进度",flush=True)
        # 失去写权限后仍能玩和导出。
        p.evaluate("""()=>{Storage.prototype.setItem=()=>{throw new DOMException('full','QuotaExceededError')}}""")
        g.click("menu")
        assert "无法自动保存" in p.locator("#panel").inner_text()
        g.click("change");p.fill("#yourName","没写进去");g.click("confirm")
        g.click("menu")
        with p.expect_download() as ev:g.click("export")
        assert json.loads(ev.value.path().read_text(encoding="utf-8"))["name"]=="没写进去"
        assert g.state()["name"]=="第二户"
        p.reload()
        p.wait_for_selector(".begin:enabled")
        # 留有完整的 .2 旧档时，损坏的 .4 也需要恢复，不能悄悄回退再覆盖。
        previous=dict(imported,v=2)
        previous.pop("garden")
        previous.pop("pasture")
        raw='{"v": 4, "role": "girl"'
        p.evaluate("""([raw,old])=>{
            localStorage.setItem(Farm.previousKey,JSON.stringify(old));
            localStorage.setItem(Farm.key,raw)
        }""",[raw,previous])
        p.reload()
        g.click("start");g.page("bad")
        assert p.evaluate("localStorage.getItem(Farm.key)")==raw
        provide(g,imported)
        g.click("restore")
        p.wait_for_selector("#world:visible")
        g.until("s.name==='小鹿'&&s.coins===46")
        assert p.evaluate("JSON.parse(localStorage.getItem(Farm.previousKey))")==previous
        assert not g.errors and not two.errors,(g.errors,two.errors)
        print("存储空间不足时可导出，残缺存档受保护，完整文件可恢复",flush=True)


if __name__=="__main__":
    engine=sys.argv[1] if len(sys.argv)>1 else "edge"
    retry(engine)
    print("PASS", engine)
