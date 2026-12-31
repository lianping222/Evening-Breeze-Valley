"""隔离浏览器中实际点击山麓工场。只用测试页的系统钟经过时间，不用玩家存档。"""
from browser import session
import sys


def play(g):
    p,c,u=g.p,g.click,g.until

    def reload():
        p.reload(wait_until="load");c("start")
        p.wait_for_selector("#world:visible");p.wait_for_selector("#modal",state="hidden")

    def enter():
        c("context");g.page("works")

    def build(key):
        c("worksSite",key);g.page("worksPlan")
        c("worksBuild",key);g.page("worksSite")

    def upgrade(key):
        c("worksPlan",key);g.page("worksPlan")
        c("worksBuild",key);g.page("worksSite")

    g.start();g.move("yard");c("tutorial");u("s.bag.tomato===2")
    g.move("village");c("context");c("sellCheck");c("sell","all");u("s.coins===31");c("close")
    g.move("works");enter();g.shot("works-first")
    c("worksSite","kiln");g.page("worksPlan")
    assert p.locator('[data-act="worksBuild"]').is_disabled()
    c("works");build("quarry");u("Works.level(s,'quarry')===1&&s.coins===31")
    c("close");g.elapse(1441);enter()
    u("Works.ready(s,'lumberyard')===7&&Works.ready(s,'quarry')===5")
    c("worksSite","lumberyard");c("worksCollect","lumberyard")
    u("s.bag.wood===7&&Works.ready(s)===5");c("works")
    c("worksCollect","all");g.page("worksTaken")
    u("s.ranch.stock.stone===5&&!Works.ready(s)")
    u("s.ledger.pages[0].made.wood===7&&s.ledger.pages[0].made.stone===5");c("works")
    build("kiln");u("s.bag.wood===3&&s.ranch.stock.stone===2")
    c("close");g.elapse(1441);enter();c("worksCollect","all");c("works")
    build("sawmill");u("s.coins===1&&Works.level(s,'sawmill')===1")
    c("close");g.shot("works-built",2100)
    # 木箱只有 60 格，先取出建造后剩下的 6 份，为四处工场攒满的 57 份材料腾位置。
    c("bag");c("warehouse");c("warehouseGroup","materials")
    u("Warehouse.used(s)===6");c("warehouseBulk","materials:out")
    u("Warehouse.used(s)===0&&s.bag.wood===3&&s.ranch.stock.stone===2&&s.ranch.stock.brick===1")
    c("close")
    g.elapse(1440*8);enter()
    u("Works.ids.every(k=>Works.full(s,k))&&Works.ready(s)===57")
    g.shot("works-full");c("worksCollect","all");g.page("worksTaken")
    u("!Works.ready(s)&&s.ranch.stock.beam===9")
    reload();u("!Works.ready(s)&&Works.level(s,'sawmill')===1")
    print("新档卖两颗番茄，不买建材开好四处；单领、全领、停工与重开通过",flush=True)

    g.fixture("""Farm.travel(s,'works',731,581);s.coins=20000;
      for(const k of Farm.ids)s.bag[k]=500;
      for(const k of Ranch.resources)s.ranch.stock[k]=300;
      for(const k of Workshop.products)s.workshop.stock[k]=30;
      Farm.reserve(s,'carrot',499);""")
    enter();c("worksSite","lumberyard");c("worksBoost","lumberyard")
    g.page("worksBoost");g.shot("works-rush")
    assert p.locator('[data-act="worksRush"][data-id="lumberyard:0"]').is_disabled()
    c("worksRush","lumberyard:1");u("Works.ready(s,'lumberyard')===4")
    assert p.locator('[data-act="worksBoost"]').is_disabled()
    c("worksCollect","lumberyard");c("works")
    for key in ("lumberyard","quarry","kiln","sawmill"):
        if key=="lumberyard":c("worksSite",key)
        else:build(key)
        for level in (2,3,4):
            upgrade(key);u(f"Works.level(s,'{key}')==={level}")
        c("works")
    g.shot("works-fourth");c("close");g.elapse(1441)
    enter();u("Works.ready(s)===48")
    c("worksCollect","all");g.page("worksTaken");u("!Works.ready(s)")
    reload();u("Works.ids.every(k=>Works.level(s,k)===4)&&s.kept.carrot===499")
    print("赶工二选一、预留菜、每日重置、四处全部升级、满级日产 48 份通过",flush=True)

    g.fixture("""Farm.travel(s,'works',731,581);s.coins=700;
      s.bag.wood=70;s.ranch.stock.stone=70;""")
    enter();c("worksSite","lumberyard");c("worksHire","lumberyard");g.page("worksHire")
    assert p.locator('[data-act="worksTerm"]').count()==3
    g.shot("works-terms")
    c("worksTerm","lumberyard:1");g.page("worksTerm")
    assert g.state()["coins"]==700
    c("worksSign","lumberyard:1");g.page("worksHire")
    u("s.coins===685&&Works.staffed(s,'lumberyard')&&Works.output(s,'lumberyard')===14")
    u("s.ledger.pages[0].wages===15&&s.ledger.pages[0].spent===15")
    start=g.state()["works"]["lumberyard"]["contract"]["from"]
    assert not p.locator('[data-act="worksTerm"]').count()
    c("close");g.shot("works-staff",2500);g.elapse(720)
    enter();c("worksSite","lumberyard");upgrade("lumberyard")
    u("s.coins===643&&Works.output(s,'lumberyard')===18")
    assert g.state()["works"]["lumberyard"]["contract"]["from"]==start
    c("close");g.elapse(730)
    u("!Works.staffed(s,'lumberyard')&&Works.ready(s,'lumberyard')===16&&s.coins===643")
    u("!s.ledger.pages[0].wages&&s.ledger.pages[1].wages===15")
    enter();c("worksSite","lumberyard");c("worksCollect","lumberyard")
    for days,coins in [(3,589),(7,463)]:
        key=f"lumberyard:{days}"
        c("worksHire","lumberyard");c("worksTerm",key);c("worksSign",key)
        g.page("worksHire");u(f"s.coins==={coins}&&Works.staffed(s,'lumberyard')")
        if days==3:
            g.shot("works-hired")
            c("close");g.elapse(2*1440)
            u("Works.paused(s,'lumberyard')&&Works.ready(s,'lumberyard')===27")
            left=p.evaluate("Works.timeLeft(JSON.parse(localStorage.getItem(Farm.key)),'lumberyard')")
            assert 2160<=left<2190,left
            g.elapse(1441);reload()
            u(f"Works.paused(s,'lumberyard')&&Works.timeLeft(s,'lumberyard')==={left}&&s.coins===589")
            enter();c("worksSite","lumberyard");c("worksHire","lumberyard");g.page("worksHire")
            assert "工时暂停" in p.locator(".works-duty").inner_text()
            g.shot("works-paused");c("worksCollect","lumberyard");g.page("worksSite")
            u("!Works.paused(s,'lumberyard')&&Works.staffed(s,'lumberyard')")
            c("warehouse");c("warehouseGroup","materials");c("warehouseBulk","materials:out")
            c("close");g.elapse(1440);u("Works.ready(s,'lumberyard')===18&&Works.staffed(s,'lumberyard')")
            enter();c("worksSite","lumberyard");c("worksCollect","lumberyard");c("close");g.elapse(760)
            u("Works.ready(s,'lumberyard')===9&&!Works.staffed(s,'lumberyard')&&s.coins===589")
            enter();c("worksSite","lumberyard");c("worksCollect","lumberyard")
    reload();u("Works.staffed(s,'lumberyard')&&s.works.lumberyard.contract.days===7&&s.coins===463")
    print("三个雇期签约、开工当天扩建、满仓暂停工时、领料后继续双倍生产、期满不续费和重载通过",flush=True)


if __name__=="__main__":
    args=sys.argv[1:]
    width,height=map(int,args[1:3]) if len(args)>2 else (1366,768)
    with session(args[0] if args else "edge",width,height,"file" in args) as game:
        play(game)
