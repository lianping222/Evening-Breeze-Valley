"""用隔离档核对牧场的跨日按钮、成年加餐和仓满重开。"""
import sys
from browser import session


def play(g):
    p,c,u=g.p,g.click,g.until
    def action(key,i):
        return p.locator(f'#panel [data-act="{key}"][data-id="{i}"]')

    herd="""Farm.travel(s,'ranch',798,641);
      s.coins=500;s.bag.wood=40;s.bag.maize=12;s.bag.carrot=8;s.bag.cabbage=5;s.ranch.stock.brick=5;
      for(const k of ['duck','sheep','cow','alpaca']){
        if(!Ranch.upgrade(s,k)||!Ranch.adopt(s,k))throw Error(k);
      }
      Ledger.observe(s);"""
    g.fixture(herd+"Farm.advance(s,2880);")
    c("context");c("ranchRound");g.page("ranchRound")
    assert action("roundCare",1).is_enabled()
    g.tomorrow();g.page("ranchRound")
    assert not action("roundCare",1).count() and action("roundCollect",1).is_enabled()
    assert action("roundTreat",1).is_enabled() and action("roundTreatGrain",1).is_enabled()
    c("roundTreatGrain","1");u("s.granary.stock===1&&Ranch.count(s,'duck')===2")
    assert not action("roundTreat",1).count()
    c("roundCollect","1");u("s.bag.duckEgg===2&&s.bag.maize===8")
    assert not action("roundCollect",1).count()
    c("herd","1");g.page("herd")
    assert not action("ranchTreat",1).count()
    g.tomorrow();g.page("herd")
    c("ranchTreat","1");u("s.bag.maize===7&&!Ranch.count(s,'duck')")
    assert "下轮多 1 份" in p.locator("#panel").inner_text()
    c("pen","duck");g.tomorrow();g.page("pen")
    assert "收下 2 份" in action("ranchCollectAll","duck").inner_text()
    c("ranchCollectAll","duck");u("s.bag.duckEgg===4")
    c("ranch");c("ranchRound");c("herd","2")
    c("ranchTreat","2");c("ranchCollect","2")
    u("s.ranch.stock.wool===2&&s.bag.carrot===7")
    c("pen","sheep");c("ranch");c("ranchRound");g.tomorrow();g.page("ranchRound")
    c("roundTreat","3");c("roundCollect","3")
    c("roundTreat","4");c("roundCollect","4")
    u("s.bag.milk===2&&s.ranch.stock.wool===4&&s.bag.maize===6&&s.bag.carrot===6")
    print("小鸭跨日长大、两种加餐、详情和圈舍跨日、成年牛羊及羊驼加餐入库通过",flush=True)

    g.fixture(herd+"""Farm.advance(s,1440*8);s.bag.apple=60;Warehouse.move(s,'apple','in',60);""")
    c("context");c("pen","sheep");c("herd","2");c("ranchTreat","2")
    c("ranchCollect","2")
    u("Warehouse.free(s)===0&&Ranch.count(s,'sheep')===3&&!s.ranch.animals[1].last")
    assert "仓库空位不够" in p.locator("#notice").inner_text()
    p.reload(wait_until="load");c("start");p.wait_for_selector("#world:visible")
    c("context");c("ranchRound");g.page("ranchRound")
    assert not action("roundTreat",2).count() and "收下 3 份" in action("roundCollect",2).inner_text()
    assert g.state()["bag"]["carrot"]==7
    print("满仓不改收获日期，重开后保留已喂的额外一份，不重复扣粮通过",flush=True)


if __name__=="__main__":
    engine,w,h=sys.argv[1:4]
    with session(engine,int(w),int(h),"file" in sys.argv) as game:
        play(game)
