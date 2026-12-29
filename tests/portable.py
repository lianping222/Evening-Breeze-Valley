"""从已核对清单的离线包重新解压，断网运行，不借用开发目录的游戏资源。"""
from tempfile import TemporaryDirectory
from pathlib import Path
from zipfile import ZipFile

from browser import Game, QA, sync_playwright
from package_game import BUNDLE, CONTENTS, FOLDER, verify


def check():
    print("交付包逐个文件和目录校验通过",verify(BUNDLE),flush=True)
    with TemporaryDirectory(prefix="试玩版 ",dir=QA) as target:
        with ZipFile(BUNDLE) as z:
            z.extractall(target)
        folder=Path(target)/FOLDER
        assert all((folder/item).is_file() for item in CONTENTS)
        with sync_playwright() as pw:
            browser=pw.chromium.launch(channel="msedge")
            ctx=browser.new_context(viewport={"width":1280,"height":720},offline=True)
            requests=[]
            ctx.on("request",lambda r:requests.append(r.url))
            g=Game(ctx,(folder/"index.html").as_uri(),"edge",1280,False)
            g.start("girl")
            g.move("yard")
            g.click("tutorial")
            g.until("s.bag.tomato===2")
            g.move("village")
            g.click("context")
            g.page("market-sell")
            g.click("close")
            g.move("wood")
            g.click("context")
            g.click("fish","pool")
            g.p.wait_for_selector("#fishing[data-phase=ready]")
            g.raw("[data-fish=exit]")
            g.p.reload(wait_until="load")
            g.click("start")
            g.p.wait_for_selector("#world:visible")
            assert g.state()["bag"]["tomato"]==2 and g.state()["place"]=="wood"
            g.move("garden")
            g.click("context");g.click("plantTree")
            g.p.fill("#gardenName","小小田园");g.click("sowTree")
            g.until("s.garden.planted===1")
            g.click("friends");g.click("pasture","");g.click("pasture","cat")
            g.click("pastureBuy","cat");g.until("s.pasture.cat===1")
            g.p.reload(wait_until="load");g.click("start")
            g.p.wait_for_selector("#world:visible")
            assert g.state()["pasture"]["cat"]==1 and g.state()["garden"]["name"]=="小小田园"
            g.move("wheat")
            g.click("context");g.page("wheat");g.click("close")
            g.move("lake");g.click("context");g.page("lake");g.click("close")
            g.click("journal");g.click("daily");g.page("daily");g.click("close")
            g.click("journal");g.click("crown");g.page("crown");g.click("close")
            g.move("ranch");g.click("context");g.page("ranch");g.click("close")
            g.click("bag");g.click("warehouse");g.page("warehouse");g.click("close")
            g.move("works");g.click("context");g.page("works");g.click("close")
            g.click("journal");g.click("ledger");g.page("ledger");g.click("close")
            g.click("journal");g.click("kingsHome");g.page("kingsHome")
            assert g.p.evaluate("document.querySelector('.king-wall img').naturalWidth===3160")
            g.click("kingVisit","kingdom")
            g.p.wait_for_function("KingVisit.active()&&!KingVisit.pose().loading")
            g.raw('[data-tour="exit"]')
            g.until("s.place==='works'&&!s.crown.royal&&s.v===5")
            assert not g.errors,g.errors
            local=folder.as_uri()+"/"
            assert all(url.startswith((local,"blob:","data:")) for url in requests),requests
            print("断网解压启动、收番茄、逛集、下竿、种树、领养橘猫和两次重进存档通过",flush=True)
            ctx.close()
            browser.close()


if __name__=="__main__":
    check()
