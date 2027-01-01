"""用隔离存档停在照料页过午夜，检查草甸牛羊和稀有伙伴的按钮、仓位与每日收获。"""
import sys
from browser import session


def play(g):
    p,c,u=g.p,g.click,g.until
    def action(key,who):
        return p.locator(f'#panel [data-act="{key}"][data-id="{who}"]')

    g.fixture("""s.coins=100;s.harvests=1;s.bag.maize=2;s.bag.carrot=4;
        Farm.travel(s,'village',700,600);Pasture.buy(s,'cow');Pasture.buy(s,'sheep');
        Farm.travel(s,'meadow',700,600);Rare.adopt(s,'rabbit');Ledger.start(s);""")
    c("friends");c("pasture","");c("pasture","cow")
    c("pastureCollect","cow");c("pastureTreat","cow")
    u("s.bag.milk===3&&s.ledger.pages[0].gathered.milk===3")
    assert action("pastureCollect","cow").is_disabled() and not action("pastureTreat","cow").count()
    g.tomorrow();g.page("pasture-cow")
    assert action("pastureCollect","cow").is_enabled() and action("pastureTreat","cow").is_enabled()
    c("pastureTreat","cow");c("pastureCollect","cow")
    u("s.day===2&&!s.bag.maize&&s.bag.milk===6&&Warehouse.fresh(s,'milk')===6")
    assert [q["gathered"] for q in g.state()["ledger"]["pages"]]==[{"milk":3},{"milk":3}]

    c("pasture","");c("pasture","sheep");c("pastureTreat","sheep")
    g.tomorrow();g.page("pasture-sheep")
    assert action("pastureCollect","sheep").is_disabled()
    g.tomorrow();g.page("pasture-sheep")
    assert action("pastureCollect","sheep").is_enabled()
    assert "能剪 2 捆羊毛" in p.locator("#panel").inner_text()
    c("pastureCollect","sheep")
    u("s.day===4&&s.pasture.wool===2&&Warehouse.fresh(s,'fleece')===2&&s.ledger.pages[0].gathered.wool===2")
    assert not action("pastureTreat","sheep").count()
    g.tomorrow();g.page("pasture-sheep")
    assert action("pastureTreat","sheep").is_enabled() and action("pastureCollect","sheep").is_disabled()
    c("close")
    print("草甸牛羊照料页跨日刷新，两天各收三瓶奶，第三个清晨剪两捆羊毛并记账通过",flush=True)

    c("friends");c("rare");c("rareCare","rabbit")
    c("rareFeed","rabbit-1");u("s.rare.rabbit.food===1&&s.bag.carrot===2")
    assert not action("rareSell","rabbit").count()
    g.tomorrow();g.page("rareCare")
    assert "食槽空了" in p.locator("#panel").inner_text() and action("rareSell","rabbit").is_enabled()
    c("rareFeed","rabbit-2");c("rare","land")
    g.tomorrow();g.page("rare")
    assert "还剩 1 餐" in p.locator("#panel").inner_text()
    c("rareCare","rabbit");c("rareSell","rabbit")
    u("s.day===7&&!s.rare.rabbit.stock&&s.ledger.pages[0].sold.fluff===2")
    assert [q["gathered"] for q in g.state()["ledger"]["pages"][:3]]==[{"fluff":1},{"fluff":1},{}]
    print("长毛兔吃完一餐后补粮、伙伴册跨日、产物按日入账和卖出通过",flush=True)


if __name__=="__main__":
    engine,w,h=sys.argv[1:4]
    with session(engine,int(w),int(h),"file" in sys.argv) as game:
        play(game)
