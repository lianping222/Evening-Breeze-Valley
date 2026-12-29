"""从集市接动物，回家挤奶、加餐、摸猫，过三个清晨收羊毛。只用隔离的试玩存档。"""
import sys
from browser import session


def play(g):
    p,c,u=g.p,g.click,g.until

    def herd():
        c("friends");c("pasture","");g.page("pasture")

    def visit(kind):
        c("pasture",kind);g.page("pasture-"+kind)

    def unavailable(action,kind):
        selector=f'#panel [data-act="{action}"][data-id="{kind}"]:visible:enabled'
        assert not p.locator(selector).count(),selector

    def nextday(day):
        g.tomorrow()
        u(f"s.day==={day}&&!document.querySelector('#fade').className")

    def reopen():
        before=g.state()
        p.reload(wait_until="load");c("start")
        p.wait_for_selector("#world:visible")
        after=g.state()
        for key in ("day","place","pasture","bag","kept","coins","sold","dayJoy"):
            assert after[key]==before[key],key

    # 新家有 100 金币，玉米和胡萝卜各两份，给厨房各留一份。
    g.fixture("""s.coins=100;s.minute=510;
        s.bag.maize=2;s.kept.maize=1;s.bag.carrot=2;s.kept.carrot=1;""")
    g.move("village")
    c("context");c("tab","livestock");g.page("market-livestock")
    c("pasture","");g.page("pasture");g.shot("pasture-market")
    for kind,balance in [("cow",48),("sheep",12),("cat",12)]:
        visit(kind)
        c("pastureBuy",kind);g.page("pasture")
        u(f"s.pasture.{kind}===1&&s.coins==={balance}")
    visit("cat")
    u("s.place==='cottage'")
    mood=g.state()["mood"]
    c("pasturePat","cat")
    u(f"s.dayJoy.includes('pasture-cat')&&s.mood==={mood+3}")
    c("pasturePat","cat")
    assert g.state()["mood"]==mood+3
    c("close");g.shot("pasture-cat")
    print("禽畜集接奶牛、绵羊、橘猫，回小屋摸猫不重复增加心情通过",flush=True)

    herd();visit("cow")
    u("s.place==='meadow'")
    unavailable("pastureBuy","cow")
    c("pastureCollect","cow");u("s.pasture.milked===1&&s.bag.milk===2")
    unavailable("pastureCollect","cow")
    c("pastureTreat","cow")
    u("s.pasture.cowTreat===1&&s.bag.maize===1&&s.kept.maize===1&&s.bag.milk===3")
    unavailable("pastureTreat","cow")
    c("close")
    herd();visit("sheep")
    unavailable("pastureCollect","sheep")
    c("pastureTreat","sheep")
    u("s.pasture.sheepTreat===1&&s.bag.carrot===1&&s.kept.carrot===1&&!s.pasture.wool")
    unavailable("pastureTreat","sheep")
    c("close");g.shot("pasture-meadow",900)
    reopen()
    herd();visit("cow");unavailable("pastureCollect","cow");c("close")
    nextday(2)
    herd();visit("cow")
    unavailable("pastureTreat","cow")
    c("pastureCollect","cow");u("s.pasture.milked===2&&s.bag.milk===5")
    c("close")
    nextday(3)
    herd();visit("sheep");unavailable("pastureCollect","sheep");c("close")
    nextday(4)
    herd();visit("sheep")
    c("pastureCollect","sheep")
    u("s.pasture.sheared===4&&s.pasture.wool===2")
    unavailable("pastureCollect","sheep")
    unavailable("pastureTreat","sheep")
    c("close");reopen()
    print("挤奶后加餐、次日正常挤奶、给厨房留菜、三个清晨后剪毛与重载通过",flush=True)

    herd();c("pastureMarket")
    p.wait_for_selector("#panel [data-act=pastureSell]:enabled")
    u("s.place==='village'");g.fit();g.shot("pasture-wool")
    before=g.state()
    price=p.evaluate("Pasture.quote(JSON.parse(localStorage.getItem(Farm.key)))")
    assert price>0
    c("pastureSell");g.page("pasture")
    u(f"!s.pasture.wool&&s.coins==={before['coins']+2*price}&&s.sold==={before['sold']+2*price}")
    c("close");reopen()
    u("s.bag.maize===1&&s.bag.carrot===1&&s.kept.maize===1&&s.kept.carrot===1&&s.bag.milk===5")
    herd();visit("sheep");unavailable("pastureCollect","sheep");c("close")
    # 第二年第一天再回来，未剪的那一轮会保留，不会凭空叠加九轮羊毛。
    g.elapse(26*1440)
    u("s.day===30&&Farm.season(s.day)===3&&Farm.dayOfSeason(s.day)===8")
    nextday(31)
    u("Farm.season(s.day)===0&&Farm.dayOfSeason(s.day)===1&&!s.pasture.wool")
    herd();visit("sheep");c("pastureCollect","sheep")
    u("s.pasture.sheared===31&&s.pasture.wool===1")
    unavailable("pastureCollect","sheep");c("close")
    print("按当日行情卖羊毛，账目与存档重读通过",flush=True)


if __name__=="__main__":
    args=sys.argv[1:]
    engine=args[0] if args else "edge"
    w,h=map(int,args[1:3]) if len(args)>2 else (1366,768)
    with session(engine,w,h,"file" in args) as g:play(g)
    print("PASS",engine,w,h)
