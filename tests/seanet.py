"""用隔离存档从白帆渡口出海。点真实浮标、撒网和收网，跨日沿用浏览器测试时钟。"""
import sys
from browser import session


def play(g):
    p,c,u=g.p,g.click,g.until
    coast="Farm.travel(s,'coast',786,698);"

    def sail(key):
        g.raw(f'[data-sail="{key}"]:visible')

    def fit():
        g.fit()
        outside=p.evaluate("""()=>Array.from(document.querySelectorAll('.sail-head,.sail-foot,.sail-window button'))
            .filter(b=>b.getClientRects().length).filter(b=>{
              const r=b.getBoundingClientRect();
              return r.left < -1||r.top < -1||r.right>innerWidth+1||r.bottom>innerHeight+1;
            }).map(b=>b.innerText)""")
        assert not outside,outside

    def arrive(mark,name):
        # 浮标随船移动，在当前帧直接点旗子，避免等它停住。
        p.wait_for_selector("[data-sail=buoy]:visible")
        box=p.locator("[data-sail=buoy]").bounding_box()
        point=(box["x"]+box["width"]/2,box["y"]+box["height"]/2)
        if g.touch:p.touchscreen.tap(*point)
        else:p.mouse.click(*point)
        p.wait_for_selector("[data-sail=next]:visible",timeout=25000)
        u(f"s.sailing.marks==={mark}")
        assert name in p.locator(".sail-head b").inner_text()
        fit()

    def cast():
        before=g.state()["fleet"]
        sail("cast")
        p.wait_for_selector("[data-sail=haul]:visible:enabled")
        assert g.state()["fleet"]==before
        fit()

    def land():
        sail("haul")
        # 再投递一次旧按钮事件，不能重收。真正的首次点击仍走触摸或鼠标。
        p.locator("[data-sail=haul]").dispatch_event("click")
        p.wait_for_selector('#panel [data-act="toMarket"][data-id="sell"]:visible')
        assert not p.locator("[data-sail=cast]").is_visible()
        assert not p.locator("[data-sail=haul]").is_visible()
        fit()

    g.fixture(coast+"s.coins=500;s.bag.wood=6;")
    c("context");c("seaGear");g.page("seaGear")
    u("Coast.left(s)===2&&Coast.size(s)===6")
    c("seaImprove","boat-1");c("seaImprove","net-1")
    u("s.fleet.boat===2&&s.fleet.net===2&&Coast.left(s)===3&&Coast.size(s)===10&&!s.bag.wood&&s.coins===387")
    g.page("seaGear");g.shot("seanet-gear")
    c("sailing");g.page("sailing");arrive(1,"燕尾礁")
    assert not g.state()["fleet"]["trips"]
    cast();g.shot("seanet-cast",80)
    land()
    u("s.fleet.trips===1&&Coast.left(s)===2&&s.bag.pomfret>=5&&Warehouse.used(s)===10&&Haul.count(s)===10")
    u("Farm.seafood.every(k=>s.bag[k]===Warehouse.fresh(s,k))&&!Haul.trips(s)")
    g.shot("seanet-catch")
    c("toMarket","sell");g.page("market-sell")
    u("s.place==='village'&&Haul.count(s)===10")
    price=p.evaluate("Haul.value(JSON.parse(localStorage.getItem(Farm.key)))")
    assert price>0
    g.shot("seanet-market")
    c("sellCheck");c("sell","all")
    u(f"s.coins===387+{price}&&s.sold==={price}&&Haul.trips(s)===1&&!Warehouse.used(s)&&Farm.seafood.every(k=>!s.bag[k])")
    p.reload(wait_until="load");c("start");p.wait_for_selector("#world:visible")
    u("s.fleet.boat===2&&s.fleet.net===2&&s.fleet.trips===1&&Haul.trips(s)===1&&!Warehouse.used(s)")
    print("升级船和渔网、首站撒收、重复收网保护、十份自动入库、直达摊位和重开通过",flush=True)

    # 另用一份只剩一趟的满仓存档。仓库手动取料后原船和网都应保留。
    g.fixture(coast+"""s.sailing.marks=1;s.fleet.trips=1;s.bag.wood=Warehouse.capacity(s);
        Warehouse.move(s,'wood','in',s.bag.wood);""")
    c("context");c("sailing");arrive(2,"鲸背湾")
    cast();before=g.state()
    sail("haul");p.wait_for_selector('#panel [data-act="warehouse"]:visible')
    fit();g.shot("seanet-full")
    after=g.state()
    for key in ("fleet","bag","warehouse","haul","coins"):
        assert after[key]==before[key],key
    c("warehouse");g.page("warehouse");c("warehouseGroup","materials")
    c("warehousePick","materials:wood");p.fill("#storeCount","12")
    c("warehouseMove","materials:wood:out");g.page("warehouseGroup")
    u("Warehouse.free(s)===12&&Coast.left(s)===1")
    c("sailing");g.page("sailing")
    assert "鲸背湾" in p.locator(".sail-head b").inner_text()
    p.wait_for_selector("[data-sail=haul]:visible:enabled")
    land()
    u("s.fleet.trips===2&&!Coast.left(s)&&Warehouse.free(s)===6&&Warehouse.fresh(s)===6&&s.bag.prawn>=3")
    print("满仓未扣次、仓库腾位、回原浮标收网和用完最后一趟通过",flush=True)

    p.emulate_media(reduced_motion="reduce")
    sail("next");arrive(3,"晚灯岛")
    assert not p.locator("[data-sail=cast]").is_visible()
    sail("quiet");p.wait_for_selector("[data-sail=resume]:visible")
    assert not p.locator(".sail-foot").is_visible()
    sail("resume");g.tomorrow()
    u("s.day===2&&Coast.left(s)===2&&Warehouse.fresh(s)===6")
    cast();g.tomorrow()
    p.wait_for_selector("[data-sail=cast]:visible")
    assert not p.locator("[data-sail=haul]").is_visible()
    u("s.day===3&&!s.fleet.trips&&Warehouse.fresh(s)===6")
    g.shot("seanet-newday")
    cast();land()
    u("Coast.left(s)===1&&s.sailing.marks===3&&Warehouse.fresh(s)===12&&!Warehouse.free(s)&&s.bag.blueCrab>=3")
    print("无余次仍可航行看海、减少动态、午夜恢复、旧网作废与重撒后收网通过",flush=True)


if __name__=="__main__":
    args=sys.argv[1:]
    width,height=map(int,args[1:3]) if len(args)>2 else (390,844)
    with session(args[0] if args else "edge",width,height,"file" in args) as game:
        play(game)
