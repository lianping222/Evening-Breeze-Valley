"""新档经手记到海边、出海、领养、离线补算。仅操作浏览器隔离页。"""
import sys
from browser import session


def play(g):
    p,c,u=g.p,g.click,g.until
    g.shot("shore-title")
    g.start()
    c("journal");c("coast");g.page("coast")
    c("travel","coast");u("s.place==='coast'")
    g.shot("coast-first",550)
    c("context");g.page("coast");g.shot("shore-book")
    c("balcony");g.page("balcony");u("s.coast.stay===1");g.shot("balcony")
    c("coast");c("beach")
    p.wait_for_function("Scene.restAt==='beach'")
    g.shot("beach",2400)
    c("leaveView")
    c("context");c("tide");g.page("tide")
    g.raw(".tide-shore .glint");g.raw('[data-tide="keep"]');u("Tide.count(s)===1")
    c("close");c("context");c("rare","sea");g.page("rare");g.shot("sea-friends")
    c("rareCare","puffin");g.page("rareCare");p.fill('#rareName','橘子汽水');c("rareAdopt","puffin")
    u("s.rare.puffin.name==='橘子汽水'");c("rareBuy","puffin-2");u("s.coins===4&&s.rare.puffin.food===2")
    g.raw(".rare-portrait button");p.wait_for_selector('.rare-greeting:visible')
    g.shot("sea-care");c("close")
    g.elapse(14400)
    u("s.day===11&&s.rare.puffin.food===0&&s.rare.puffin.stock===2&&s.rare.puffin.days===2")
    c("friends");c("rare");c("rare","sea");c("rareCare","puffin")
    c("rareSell","puffin");u("s.rare.puffin.stock===0&&s.coins===30&&s.haul.trip===1&&s.ledger.pages[0].sales===26")
    c("rareBuy","puffin-1");u("s.rare.puffin.food===1&&s.coins===22");c("close")
    g.tomorrow();u("s.rare.puffin.stock===1&&s.rare.puffin.days===3")
    c("context");c("sailing");g.page("sailing")
    for i in range(3):
        p.wait_for_timeout(350)
        box=p.locator('[data-sail=buoy]').bounding_box()
        point=(box["x"]+box["width"]/2,box["y"]+box["height"]/2)
        if g.touch:p.touchscreen.tap(*point)
        else:p.mouse.click(*point)
        p.wait_for_selector('[data-sail=next]:visible',timeout=25000)
        u(f"s.sailing.marks==={i+1}")
        g.shot("sail-"+str(i))
        if i<2:g.raw('[data-sail=next]')
    c("close");c("context");c("rare","sea")
    c("rareCare","otter");g.page("rareCare");c("rareAdopt","otter")
    u("s.rare.otter.since===12");c("close")
    g.move("yard");c("tutorial");u("s.harvests===1")
    c("friends");c("rare");c("rare","land");g.page("rare");g.shot("land-friends")
    c("rareCare","rabbit");c("rareAdopt","rabbit");c("rareBuy","rabbit-3")
    u("s.rare.rabbit.food===3&&s.coins===4");c("close")
    g.elapse(14400);u("s.day===22&&s.rare.rabbit.days===3&&s.rare.rabbit.stock===3")
    p.reload(wait_until="load");c("start");p.wait_for_selector("#world:visible")
    u("s.rare.puffin.name==='橘子汽水'&&s.rare.puffin.days===3&&s.rare.otter.since===12&&s.rare.rabbit.stock===3&&s.sailing.marks===3")
    g.move("coast");g.shot("coast-winter")
    assert p.evaluate("Air.imageFor({place:'coast',day:22}).src.endsWith('coast-winter.webp')")
    print("旅店、海滩、潮池、三段航程、海陆领养、备粮与断粮、卖货、重开、冬日海景通过",flush=True)


if __name__=="__main__":
    engine,w,h=sys.argv[1:4]
    with session(engine,int(w),int(h),"file" in sys.argv) as game:play(game)
