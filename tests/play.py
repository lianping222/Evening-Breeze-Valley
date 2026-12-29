"""新角色过一天。通过浏览器测试时钟模拟傍晚与次日，不使用游戏内跳时。"""
from browser import session, QA
import sys
import json

def play(g, wide):
    p, click, until = g.p, g.click, g.until
    g.start()
    assert g.state()["yardPlots"]==3 and g.state()["cleared"]==0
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
    click("friends");click("seeCoop");g.page("pen")
    click("feedBarn","hen");g.page("feedBarn");click("feed");click("pen","hen")
    click("collect");until("s.place==='ranch'&&s.bag.egg===5&&!Ranch.eggCount(s)")
    click("bag");click("keep","tomato");click("keep","egg");click("keep","milk");g.fit()
    click("close")
    print("种菜、摸金毛、扔球、母鸡和预留食材通过", flush=True)
    if wide:
        g.move("yard")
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
    click("tab","build");g.fit();click("build","wheelbarrow");until("s.buildings.includes('wheelbarrow')&&s.coins===16")
    click("tab","livestock");click("seeCoop");g.page("pen")
    click("ranchUpgrade","hen");click("ranchBuild","hen")
    click("ranchAdopt","hen");click("ranchBring","hen");g.page("herd")
    until("Ranch.family(s,'hen').length===3&&s.coins===16&&Ranch.until(s,s.ranch.animals[0])===2")
    click("close")
    print("过桥、赶集、分批卖出、留菜、种子、雏鸡和花车通过", flush=True)
    g.move("wood")
    click("places");g.page("places");click("find","wood-0");until("s.bag.mushroom===1")
    click("friends");click("dog");click("sniff");until("s.dogFound")
    g.move("meadow")
    assert g.state()["harvests"]==1 and g.state()["yardPlots"]==3
    click("context");click("clear");click("hoe");until("s.cleared===1")
    g.shot("newPlot")
    click("context");click("seeds");click("plant","carrot");until("s.plots[6]?.id==='carrot'")
    g.move("cottage")
    click("context");g.page("cook");click("recipe","scrambled");g.page("recipe")
    for _ in range(3):click("cookStep")
    g.page("dishEnd");g.shot("meal")
    until("s.meals===1&&s.bag.tomato===0&&s.bag.egg===0&&s.recipes.includes('scrambled')")
    click("close");g.elapse(1051-int(g.state()["minute"]));until("s.minute>=1050")
    g.move("yard");click("view");g.shot("dusk",2000);click("leaveView")
    g.tomorrow();until("s.day===2&&s.weather==='rain'&&s.place==='yard'");p.wait_for_timeout(900)
    until("!s.chicks.length&&Ranch.until(s,s.ranch.animals[0])===1&&Ranch.eggCount(s)===2")
    g.shot("rain",1700)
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
