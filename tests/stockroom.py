"""从菜畦、鸡舍到仓库和摊位。只使用隔离存档，自动收货不依赖散货整理开关。"""
import sys
from browser import session


def play(g):
    p,c,u=g.p,g.click,g.until

    def enter():
        c("bag");c("warehouse");g.page("warehouse")

    def reopen():
        p.reload(wait_until="load");c("start")
        p.wait_for_selector("#world:visible")
        p.wait_for_selector("#modal",state="hidden")

    def row(key):
        loc=p.locator('#panel [data-act="warehousePick"][data-id="'+key+'"] b')
        return [int(n) for n in loc.all_text_contents()]

    yard="Farm.travel(s,'yard',805,759);s.wandering=true;"
    g.fixture(yard)
    g.tap(781,519)
    u("s.harvests===1&&!s.warehouse.auto&&s.bag.tomato===2&&Warehouse.fresh(s,'tomato')===2")
    c("friends");c("seeCoop");g.page("pen");c("collect")
    u("!s.eggs&&Warehouse.fresh(s,'egg')===3&&Warehouse.used(s)===5")
    c("bag");c("keep","tomato");c("keep","egg");c("warehouse");g.page("warehouse")
    assert "周转区 5" in p.locator(".store-legend").inner_text()
    g.shot("stockroom")
    c("warehouseGroup","bag");g.page("warehouseGroup")
    assert row("bag:tomato")==[0,2,0] and row("bag:egg")==[0,3,0]
    c("warehousePick","bag:tomato");g.page("warehousePick")
    p.fill("#storeCount","2")
    assert p.locator('#panel [data-act="warehouseMove"][data-id$=":in"]').is_disabled()
    c("warehouseQty","bag:tomato:in")
    assert p.input_value("#storeCount")=="1"
    c("warehouseMove","bag:tomato:in");g.page("warehouseGroup")
    u("s.kept.tomato===1&&s.bag.tomato===1&&Warehouse.used(s)===5&&Haul.count(s)===2")
    assert row("bag:tomato")==[0,1,1]
    g.shot("stockroom-reserve")
    c("warehouse");c("toMarket","sell");g.page("market-sell")
    c("sellCheck");c("sell","all")
    u("Haul.trips(s)===1&&!Haul.count(s)&&s.bag.egg===1&&s.kept.egg===1&&Warehouse.used(s)===3")
    c("close");g.move("cottage");c("context");c("recipe","scrambled")
    for _ in range(3):c("cookStep")
    g.page("dishEnd")
    u("s.meals===1&&!s.kept.egg&&!s.kept.tomato&&!Warehouse.fresh(s,'egg')&&!Warehouse.fresh(s,'tomato')&&s.warehouse.stock.tomato===1")
    print("收菜捡蛋自动入库、预留、保管、赶集只卖余货和回家用预留做饭通过",flush=True)

    # 留一格空位，带饱腹加成的番茄要占三格。走到地头后仍应保留菜和加成。
    g.fixture(yard+"""s.full=1;s.bag.wood=Warehouse.capacity(s)-1;
        Warehouse.move(s,'wood','in',s.bag.wood);""")
    g.tap(781,519)
    u("Math.abs(s.x-781)===48&&s.y===598")
    s=g.state()
    assert s["full"]==1 and not s["harvests"] and s["plots"][0] and not s["bag"]["tomato"]
    enter();c("warehouseGroup","materials");c("warehousePick","materials:wood")
    p.fill("#storeCount","2");c("warehouseMove","materials:wood:out")
    u("Warehouse.free(s)===3&&s.bag.wood===2")
    c("close");g.tap(781,519)
    u("!s.full&&s.harvests===1&&!s.plots[0]&&!Warehouse.free(s)&&Warehouse.fresh(s,'tomato')===3")
    enter();assert p.locator(".store-full").is_visible()
    g.shot("stockroom-full")
    c("warehouseGroup","bag");c("warehouseBulk","bag:in")
    u("!Warehouse.free(s)&&s.warehouse.stock.tomato===3&&!s.bag.tomato")
    reopen();enter();c("warehouseGroup","bag")
    assert row("bag:tomato")==[0,0,3]
    c("warehouseBulk","bag:out")
    u("Warehouse.free(s)===3&&s.bag.tomato===3&&!Warehouse.stored(s,'tomato')")
    print("空位不足保留原菜和加成、取出腾位、满仓转保管、重开和整类取出通过",flush=True)

    g.fixture(yard+"s.bag.tomato=24;")
    enter();c("warehouseAuto");g.page("warehouseAuto");c("warehouseMode","20")
    u("s.warehouse.stock.tomato===4&&s.bag.tomato===20")
    c("close");g.tap(781,519)
    u("Warehouse.fresh(s,'tomato')===2&&s.bag.tomato===22&&Warehouse.used(s)===6")
    enter();c("warehouseGroup","bag")
    assert row("bag:tomato")==[20,2,4]
    c("warehousePick","bag:tomato");p.fill("#storeCount","5");g.page("warehousePick")
    c("warehouseMove","bag:tomato:out")
    u("!s.warehouse.stock.tomato&&Warehouse.fresh(s,'tomato')===1&&s.bag.tomato===26")
    reopen();enter();c("warehouseGroup","bag")
    assert row("bag:tomato")==[25,1,0]
    c("warehouseBulk","bag:out");u("!Warehouse.used(s)&&s.bag.tomato===26")
    print("散货整理与收成分开、先取保管区、再取周转区、重开不重复收货通过",flush=True)


if __name__=="__main__":
    args=sys.argv[1:]
    width,height=map(int,args[1:3]) if len(args)>2 else (390,844)
    with session(args[0] if args else "edge",width,height,"file" in args) as game:
        play(game)
