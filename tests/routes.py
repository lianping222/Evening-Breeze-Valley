"""只靠当前地名和场景操作，检验不熟悉地图时的日常路线。"""
import sys
from browser import session


def play(g):
    p,c,u=g.p,g.click,g.until
    g.start()

    def choices():
        c("places");g.page("places")
        assert p.locator(".route-grid").count()==2
        assert p.locator(".route-stop:visible").count()==6

    def go(key,place,page=None):
        btn=p.locator('#panel [data-act="route"][data-id="'+key+'"]')
        if not btn.is_visible():
            g.raw(".route-more summary");g.fit()
        c("route",key)
        u("s.place==='"+place+"'&&!document.querySelector('#fade').className")
        if page:
            g.page(page)
        else:
            p.wait_for_selector("#modal",state="hidden")

    choices();g.shot("route-home")
    go("yard","yard")
    if p.viewport_size["width"]>850:g.tap(781,519)
    else:c("tutorial")
    u("s.harvests===1")
    choices();g.shot("route-yard")
    go("ranch","ranch","pen")
    c("collect");u("s.bag.egg===3&&!s.eggs")
    choices();go("shop","ranch","workshop");c("close")
    choices()
    assert p.locator("#panel h2").inner_text()=="工坊街"
    go("works","works","works");c("close")
    choices();go("back","ranch")
    assert p.locator("#where").inner_text()=="工坊街"
    choices();go("sea","coast","sailing")
    assert g.state()["fleet"]["trips"]==0
    c("close");choices();go("market","village","market-sell")
    assert g.state()["haul"]["load"]=={"tomato":2,"egg":3}
    c("sellCheck");c("sell","all")
    u("s.haul.trip===1&&!Warehouse.used(s)&&s.coins===48")
    c("route","back");u("s.place==='coast'&&!document.querySelector('#fade').className")
    choices();go("fish","brook","spots");c("close")
    choices();go("yard","yard")
    assert g.state()["bag"]["tomato"]==0
    print("不用地图，收番茄、捡蛋、工坊街往返、乘船、赶集、回渡口、钓位和回家通过",flush=True)


if __name__=="__main__":
    engine,w,h=sys.argv[1:4]
    with session(engine,int(w),int(h),"file" in sys.argv) as g:play(g)
