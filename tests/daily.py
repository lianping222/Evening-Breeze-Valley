"""实际界面试做蛋糕、送鱼、开地、收获跨日和远方旅行卡。所有角色都是临时浏览器里的测试角色。"""
from browser import session
import sys


def run(g):
    c,u,p=g.click,g.until,g.p
    g.start()
    c("weather")
    assert not p.locator('[data-act="waitUntil"],[data-act="sleep"],[data-act="pace"],[data-act="flow"]').count()
    c("close");c("map");g.shot("big-map")
    c("travel","yard");u("s.place==='yard'")
    c("context");c("clear");g.page("clear")
    assert p.locator('[data-act="hoe"]').is_disabled()
    c("close");c("tutorial");u("s.harvests===1")
    c("context");c("clear");c("hoe");u("s.yardPlots===4")
    c("context");c("clear");g.page("clear")
    assert p.locator('[data-act="hoe"]').is_disabled()
    c("close")
    print("第一畦开垦的门槛、翻地、下一块地的条件和不跳时间通过",flush=True)
    g.fixture("""s.coins=200;s.bag.flour=5;s.bag.wood=8;s.ranch.stock.brick=9;
       s.bag.egg=3;s.bag.milk=2;s.bag.strawberry=2;s.bag.carp=1;Farm.reserve(s,'carp',1);""")
    c("journal");g.shot("life-hub");c("daily");g.page("daily")
    c("orderPreview","0");g.page("orderPreview")
    assert p.locator('[data-act="deliverDaily"]').is_disabled()
    c("close");c("bag");c("unkeep","carp");c("close")
    c("journal");c("daily");c("orderPreview","0");c("deliverDaily");g.page("daily")
    u("s.bag.carp===0&&s.requests.counts[0]===1&&s.haul.trip===0")
    assert p.locator('[data-act="orderPreview"][data-id="0"]').is_disabled()
    c("shopfront","patisserie");g.page("shopfront");c("shopBuild","patisserie");g.page("shopfront")
    c("makeBatch","shortcake");u("Workshop.pending(s,'patisserie')===1")
    g.shot("cakehouse");c("close");g.elapse(122)
    c("journal");c("shopfront","patisserie");c("takeBatch","patisserie")
    u("s.workshop.stock.shortcake===1")
    c("close");c("journal");c("daily");c("orderPreview","2");c("deliverDaily")
    u("s.workshop.stock.shortcake===0&&s.requests.counts[2]===1")
    g.shot("orders-done");c("close");g.tomorrow()
    c("journal");c("daily");g.page("daily")
    assert "蜂蜜芝士" in p.inner_text("#panel") and "河鲈" in p.inner_text("#panel")
    assert not p.locator('[data-act="orderPreview"]:disabled').count()
    c("close");p.reload();c("start");u("s.requests.counts.join()==='1,0,1,0'")
    print("蛋糕坊、留鱼保护、每日自选委托、跨日更新与独立回礼通过",flush=True)
    g.move("lake")
    c("journal");c("ways");c("lifePath","nature");c("guestCard")
    p.fill("#tripName","山风");p.fill("#tripNote","沿着湖畔走到柳树下。");c("writeTrip")
    code=p.input_value("#tripOutput")
    assert code.startswith("晚风谷·") and len(code)<900
    c("close");g.move("yard");c("friends");c("guestCard");p.fill("#tripImport",code)
    c("readTrip");g.page("readTrip");c("visitTrip");u("s.place==='lake'");g.shot("visit-friend",4000)
    c("friends");c("guestCard");assert "山风" in p.inner_text("#panel")
    c("endVisit");c("journal");c("crown");g.page("crown");g.shot("future-castle")
    c("honors");g.page("honors");c("close")
    assert not p.evaluate("localStorage.getItem(Farm.key).includes('沿着湖畔走到柳树下')")
    print("生活路线、旅行卡、角色同行与道别、王城手记和纹章入口通过",flush=True)


if __name__=="__main__":
    args=sys.argv[1:]
    with session(args[0],int(args[1]),int(args[2]),"file" in args) as game:
        run(game)
