"""在独立浏览器里检查五档运具、手写货单、交易次数和跨日重载。"""
import sys
from browser import session


def play(g):
    p,c,u=g.p,g.click,g.until

    def reopen(minutes=0):
        p.evaluate("""n=>{
          const s=Farm.validate(JSON.parse(localStorage.getItem(Farm.key)));
          if(n)Farm.advance(s,n);
          localStorage.setItem(Farm.key,JSON.stringify(Farm.validate(s)));
        }""",minutes)
        p.reload(wait_until="load");c("start")
        p.wait_for_selector("#world:visible");p.wait_for_selector("#modal",state="hidden")

    def disabled(act):
        return p.locator('#panel button[data-act="'+act+'"]').first.is_disabled()

    g.start()
    g.fixture("""Farm.travel(s,'yard',503,612);
      s.bag.tomato=54;s.bag.carrot=30;s.bag.strawberry=10;s.bag.egg=4;
      Farm.reserve(s,'strawberry',2);""")
    c("bag");g.page("bag");c("warehouse");g.page("warehouse");c("close")
    c("bag");c("haul");g.page("haul");g.shot("haul-list")
    assert p.evaluate("Haul.count(JSON.parse(localStorage.getItem(Farm.key)))") == 12
    c("haulEdit");g.page("haulEdit");c("haulMode","clear")
    c("haulMore","egg");c("haulMore","egg");c("haulLess","egg")
    c("haulMax","tomato");u("s.haul.plan.egg===1&&s.haul.plan.tomato===11")
    g.shot("haul-manual")
    c("toMarket","sell");g.page("market-sell")
    u("Haul.count(s)===12&&Haul.baseValue(s)===60&&Haul.value(s)===66&&!Haul.trips(s)")
    c("sellCheck");g.page("sellCheck")
    assert "共 66 金币" in p.inner_text('#panel') and "加成 6 金币" in p.inner_text('#panel')
    c("close")
    assert g.state()["haul"]["trip"]==0
    c("context");c("sellOne","egg");u("Haul.trips(s)===1&&Haul.count(s)===11&&s.coins===26")
    c("sell","tomato");u("Haul.trips(s)===2&&!Haul.count(s)&&s.bag.tomato===43&&s.coins===86")
    assert disabled("sellCheck")
    c("tab","store");c("buy","milk");c("tab","sell")
    assert disabled("sellCheck")
    reopen();assert g.state()["haul"]["load"]=={}
    c("context");c("haul");c("haulEdit");c("haulMode","auto")
    assert g.state()["haul"]["load"]=={}
    c("haulReturn");g.page("haulReturn")
    before=g.state()["minute"];c("haulAgain");g.page("haul");u("s.place==='yard'")
    c("toMarket","sell");g.page("market-sell")
    u("Haul.list(s).strawberry===8&&Haul.count(s)===12&&Haul.trips(s)===2")
    assert abs(g.state()["minute"]-before)<2
    c("sellOne","strawberry");c("sellCheck");c("sell","all")
    u("Haul.trips(s)===4&&!Haul.count(s)&&s.bag.strawberry===2&&s.kept.strawberry===2")
    c("haulReturn");c("haulAgain");g.page("haul")
    c("toMarket","sell");g.page("market-sell");c("sellOne","tomato")
    u("Haul.canSell(s)&&!Haul.left(s)&&Haul.count(s)===11&&Haul.value(s)===55")
    assert not disabled("sellOne") and not disabled("sellCheck")
    g.shot("haul-regular-price")
    c("tab","buy");c("buy","tomato");u("s.seeds.tomato===4&&Haul.trips(s)===5")
    c("close");g.move("wood");g.move("village");c("context")
    assert not disabled("sellCheck")
    before=g.state()["coins"]
    c("sellCheck");g.page("sellCheck")
    assert "按原价成交" in p.inner_text('#panel')
    c("sell","all");u(f"Haul.trips(s)===6&&s.coins==={before+60}")
    c("close");g.move("wood");g.move("village")
    reopen(1440);c("context");g.page("market-sell")
    assert not disabled("sellCheck")
    c("sellCheck");c("sell","all");u("Haul.trips(s)===1")
    print("货单、仓库入口、预留、按批和整车卖出、前五笔加成、第六笔原价、购物和跨日重载通过",flush=True)

    # 预置城堡与物资。每级都用实际界面购买，不直接改运输等级。
    g.fixture("""Farm.travel(s,'ranch',798,641);s.coins=15000;s.harvests=12;
      for(const k of Farm.ids)s.bag[k]=250;
      for(const k of Ranch.resources)s.ranch.stock[k]=300;
      for(const [i,id] of Ranch.buildings.entries())Ranch.build(s,id,i);""")
    c("bag");c("haulGear");g.page("haulGear")
    assert '累计收菜 12 / 12 畦' in p.inner_text('#panel')
    for level,cap in enumerate([30,60,150,360],2):
        c("haulUpgrade");g.page("haulGear")
        u(f"Haul.level(s)==={level}&&Haul.capacity(s)==={cap}&&Haul.count(s)==={cap}")
    g.shot("haul-carriage")
    c("close");g.move("village");c("context");g.page("market-sell")
    u("Haul.count(s)===360");c("sellCheck");c("sell","all")
    u("Haul.trips(s)===1&&!Haul.count(s)")
    reopen();u("Haul.level(s)===5&&!Haul.count(s)&&Haul.trips(s)===1")
    g.shot("haul-arrival",1600)
    print("从小背篓升级到马车，360 份只计一笔，重开仍保留实际装载和成交记录",flush=True)


if __name__=="__main__":
    args=sys.argv[1:]
    width,height=map(int,args[1:3]) if len(args)>2 else (1366,768)
    with session(args[0] if args else "edge",width,height,"file" in args) as game:
        play(game)
