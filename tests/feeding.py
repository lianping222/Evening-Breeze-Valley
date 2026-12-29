"""从地里种玉米到两座食槽。对比手动喂养、早晨自动取粮、保留食材与缺粮日。"""
import sys
from browser import session


def play(g):
    p,c,u=g.p,g.click,g.until
    def nextday(day):
        g.tomorrow()
        u(f"s.day==={day}&&!document.querySelector('#fade').className")
    g.start()
    g.move("yard")
    c("context");g.page("seeds");g.shot("corn-seeds",150)
    c("plant","maize");u("s.plots[1]?.id==='maize'&&s.seeds.maize===1")
    g.elapse(330);u("Farm.ripe(s.plots[1])&&s.day===1")
    g.shot("corn",1900)
    g.tap(945,453);u("s.bag.maize===2&&s.plots[1]===null")
    c("friends");c("seeCoop");g.page("pen");u("s.place==='ranch'")
    g.shot("corn-house",150)
    c("feedBarn","hen");g.page("feedBarn");c("offer","maize")
    u("s.granary.henMeal==='maize'&&s.eggs===6&&s.bag.maize===1&&s.granary.stock===2")
    c("trough","hen");g.page("trough")
    c("saveMeal","maize");c("saveMeal","grain");c("saveMeal","grain")
    u("s.granary.hen.join()==='maize,grain,grain'&&!s.bag.maize&&s.granary.stock===0")
    assert p.locator('#panel [data-act=saveMeal]:enabled').count()==0
    g.shot("hen-trough",180)
    c("backMeal","hen");u("s.granary.stock===1&&s.granary.hen.length===2")
    c("coop");g.page("pen");c("collect");u("s.bag.egg===6&&!Ranch.eggCount(s)")
    g.shot("eating-corn",1200)
    g.move("village")
    c("context");c("tab","store");g.page("market-store")
    g.shot("grain-market",140)
    c("qty","3");c("buy","grain");u("s.coins===8&&s.granary.stock===4")
    c("tab","sell");c("sellCheck");c("sell","all")
    u("s.coins===38&&s.granary.stock===4&&s.granary.hen.length===2")
    p.reload();c("start")
    p.wait_for_selector("#world:visible")
    assert g.state()["granary"]["hen"]==["maize","grain"]
    nextday(2)
    u("s.granary.henMeal==='maize'&&s.eggs===5&&s.granary.hen.length===1&&s.granary.stock===4")
    nextday(3)
    u("s.granary.henMeal==='grain'&&s.eggs===9&&!s.granary.hen.length")
    nextday(4)
    u("!s.fed&&s.eggs===11&&s.granary.stock===4&&s.coins===38")
    print("自己种玉米、喂鸡、留三顿和拿回、集市买粮、重载及第四天自己觅食通过",flush=True)
    g.fixture("s.bag.carrot=3;s.bag.maize=1;s.kept.carrot=1;s.sty=true;s.pig=3;s.place='meadow';s.x=1090;s.y=682;s.granary.stock=0;")
    c("friends");c("seePig");g.page("pen");u("s.place==='ranch'")
    g.shot("pig-snacks",100)
    c("dig");u("s.dug&&s.bag.truffle===1")
    c("friends");c("seePig");c("feedBarn","pig");g.page("feedBarn");c("offer","carrot")
    u("s.granary.found===2&&s.bag.carrot===2&&s.granary.pigMeal==='carrot'")
    c("trough","pig");g.page("trough");c("saveMeal","carrot")
    assert p.locator('#panel [data-act=saveMeal][data-id=carrot]').is_disabled()
    c("saveMeal","maize");g.fit()
    c("seePig");c("close");g.shot("eating-carrot",1360)
    c("friends");c("seePig");c("dig");u("s.bag.mushroom===2&&s.bag.truffle===1&&!s.granary.found")
    nextday(2);nextday(3);nextday(4)
    u("!s.granary.pigMeal&&s.bag.carrot===1&&s.kept.carrot===1&&s.granary.found===3")
    c("friends");c("seePig");g.page("pen");c("feedBarn","pig");g.page("feedBarn")
    assert p.locator('#panel [data-act=offer]:visible').count()==0
    c("pen","pig");c("dig");u("s.bag.truffle===2&&s.bag.mushroom===5&&!Ranch.pigCount(s)")
    c("friends");c("seePig");c("feedBarn","pig");c("toMarket","store")
    g.page("market-store");c("buy","grain")
    u("s.granary.stock>0")
    print("小猪先拱地再喂、隔天找回牛肝菌、保留做饭的胡萝卜、从猪窝到杂货摊通过",flush=True)


if __name__=="__main__":
    args=sys.argv[1:]
    engine=args[0] if args else "edge"
    w,h=map(int,args[1:3]) if len(args)>2 else (1366,768)
    with session(engine,w,h,"file" in args) as g:play(g)
    print("PASS",engine,w,h)
