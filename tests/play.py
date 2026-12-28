"""新玩家从起床走到睡前，用真实按钮操作。运行例子见 README。"""
from browser import session, QA
import sys
import json

def play(g, wide):
    p, click, until = g.p, g.click, g.until
    g.start()
    g.shot("morning",2700)
    click("journal");click("mail");click("openMail","welcome");until("s.bag.milk===1")
    click("close");click("tutorial");until("s.place==='yard'")
    g.shot("greeting",1150)
    if wide: g.tap(781,477)
    else: click("tutorial")
    until("s.bag.tomato===2")
    if wide:g.tap(781,522)
    else:click("context")
    click("plant","strawberry");until("s.plots[0]?.id==='strawberry'")
    if wide:
        g.tap(781,505);until("s.plots[0].watered")
    click("friends");click("dog");click("pat");until("s.pet===1")
    click("friends");click("dog");click("ball");until("s.pet===2")
    click("friends");click("seeCoop");click("feed");click("collect");until("s.bag.egg===5")
    click("bag");click("keep","tomato");click("keep","egg");click("keep","milk");g.fit()
    click("close")
    print("种菜、摸金毛、扔球、母鸡和预留食材通过", flush=True)
    if wide:
        click("way","travel-brook");until("s.place==='brook'")
        g.shot("walk")
        click("way","travel-village");until("s.place==='village'")
        click("way","shop-sell")
    else:
        click("bag");click("toMarket","sell");until("s.place==='village'")
    g.page("market-sell")
    click("sellOne","tomato");until("s.bag.tomato===1&&s.coins===25")
    click("sellCheck");g.page("sellCheck");click("sell","all")
    until("s.bag.egg===1&&s.bag.milk===1&&s.bag.tomato===1&&s.coins===45")
    click("tab","buy");click("buy","strawberry");until("s.seeds.strawberry===1&&s.coins===37")
    click("tab","store");click("buy","flour");until("s.bag.flour===1&&s.coins===34")
    click("tab","livestock");click("adopt","baby");until("s.chicks[0]===3&&s.coins===20")
    click("tab","build");g.fit();click("build","wheelbarrow");until("s.buildings.includes('wheelbarrow')&&s.coins===2")
    click("close")
    print("过桥、赶集、分批卖出、留菜、种子、雏鸡和花车通过", flush=True)
    g.move("wood")
    click("places");g.page("places");click("find","wood-0");until("s.bag.mushroom===1")
    click("friends");click("dog");click("sniff");until("s.dogFound")
    g.move("meadow");click("context");click("clear");click("hoe");until("s.cleared===1")
    g.shot("newPlot")
    click("context");click("seeds");click("plant","carrot");until("s.plots[6]?.id==='carrot'")
    g.move("cottage")
    click("context");g.page("cook");click("recipe","scrambled");g.page("recipe")
    for _ in range(3):click("cookStep")
    g.page("dishEnd");g.shot("meal")
    until("s.meals===1&&s.bag.tomato===0&&s.bag.egg===0&&s.recipes.includes('scrambled')")
    click("close");click("weather");click("waitUntil","1050");until("s.minute>=1050")
    g.move("yard");click("view");g.shot("dusk",2000);click("leaveView")
    click("weather");click("bed");click("sleep");until("s.day===2&&s.weather==='rain'");p.wait_for_timeout(900)
    assert g.state()["chicks"]==[2]
    g.move("yard");g.shot("rain",1700)
    if wide:g.tap(781,493)
    else:click("places");click("close");click("next");p.wait_for_timeout(650);g.tap(781,515)
    until("s.bag.strawberry>=3")
    print("采集、开荒、下厨、过夜、雨天和收成通过",flush=True)
    click("menu")
    backup=QA/(g.prefix+"backup.json")
    with p.expect_download() as ev:click("export")
    ev.value.save_as(str(backup))
    assert json.loads(backup.read_text(encoding="utf-8"))["dog"]=="六一"
    click("close");click("menu");click("change");p.fill("#dogName","麦穗");click("confirm");until("s.dog==='麦穗'")
    p.reload();click("start");p.wait_for_selector("#world:visible")
    assert g.state()["dog"]=="麦穗" and g.state()["role"]=="girl"
    click("menu");p.locator("#file").set_input_files(str(backup));g.page("restore");click("restore")
    until("s.dog==='六一'&&s.day===2")
    click("menu");p.locator("#file").set_input_files(dict(name="broken.json",mimeType="application/json",buffer=b'{"v":2}'))
    p.wait_for_function("document.querySelector('#notice').textContent.includes('原进度没有变化')")
    assert g.state()["day"]==2
    print("独立浏览器本地重载、导出、导入和坏档保护通过",flush=True)


if __name__=="__main__":
    args=sys.argv[1:]
    engine=args[0] if args else "edge"
    w,h=map(int,args[1:3]) if len(args)>2 else (1366,768)
    with session(engine,w,h,"file" in args) as g:play(g,w>h)
    print("PASS",engine,w,h)
