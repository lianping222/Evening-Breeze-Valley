"""在隔离手机视口逐项操作。沿用项目的测试存档和时钟，不碰玩家数据。"""
import sys
from browser import session


def play(g):
    p,c,u=g.p,g.click,g.until
    g.start()
    c("journal");g.page("journal")
    assert p.locator('.book-jumps [data-id="story"] .book-dot').count()
    assert p.locator('#panel [data-act="mail"] .book-dot').count()
    g.elapse(51)
    assert p.locator('.book-jumps [data-id="day"] .harvest').count()
    assert p.locator('#panel [data-act="homecoming"] .harvest').count()
    g.shot("152-journal")
    c("bookJump","home")
    tool=p.locator('#panel [data-act="gear"]')
    position=tool.bounding_box()["y"]
    c("gear");g.page("gear");c("journal");g.page("journal")
    assert abs(tool.bounding_box()["y"]-position)<5 or tool.evaluate(
        "b=>{const r=b.getBoundingClientRect();return r.top>=document.querySelector('.book-jumps').getBoundingClientRect().bottom&&r.bottom<=document.querySelector('#panel').getBoundingClientRect().bottom}")
    assert tool.evaluate("b=>b===document.activeElement")
    g.shot("152-return")
    c("bookJump","story")
    assert p.locator('.book-jumps .close').evaluate("b=>b.getBoundingClientRect().top>=0")
    c("story");g.page("story")
    assert p.locator('[data-hours="dusk"]').count()==1
    c("close");c("weather");g.page("weather")
    assert p.locator('.local-hours [data-hours]:visible').count()==3
    g.shot("152-weather")
    g.raw(".local-hours summary")
    assert p.locator('.local-hours [data-hours]:visible').count()==9
    g.fit()
    g.elapse(550)
    assert "现在" in p.locator('[data-hours="dusk"]').first.inner_text()
    c("close")
    print("手记后台更新、信件和收获标识、翻页归位、点灯鱼讯和本地时段通过",flush=True)

    # 第一畦是熟番茄，第二畦为刚播种的卷心菜。实际轻触画布，连续点同一块也只结算一次。
    g.fixture("""Farm.travel(s,'yard',861,758);Farm.plant(s,1,'cabbage');s.wandering=true;""")
    assert not p.locator('#tip').inner_text()
    g.tap(945,519);g.tap(945,519);g.tap(781,519)
    g.shot("152-plots",60)
    u("s.harvests===1&&s.plots[1].watered&&!s.plots[0]&&s.bag.tomato===2")
    assert g.state()["seeds"]["cabbage"]==1
    g.fixture("""Farm.travel(s,'yard',861,758);s.wandering=true;""")
    g.tap(781,519);c("journal");g.page("journal");c("close")
    p.wait_for_timeout(1600);c("bag")
    assert g.state()["harvests"]==0 and g.state()["plots"][0]
    print("触摸连续浇水和收菜、重复轻点与打开手记取消未完成操作通过",flush=True)

    g.fixture("""Farm.tend(s,0);Rare.adopt(s,'rabbit','软糖');Rare.feed(s,'rabbit',1,true);
        s.minute=1439;s.stamp=Date.now();""")
    c("friends");c("rare");c("rareCare","rabbit");g.page("rareCare")
    assert "还剩 1 餐" in p.locator(".rare-status").inner_text()
    assert p.locator(".rare-touch small").evaluate(
        "b=>b.getBoundingClientRect().top>=b.previousElementSibling.getBoundingClientRect().bottom")
    left=p.locator("[data-next-meal]").inner_text()
    p.wait_for_function("left=>document.querySelector('[data-next-meal]').innerText!==left",arg=left)
    g.shot("152-rabbit")
    g.elapse(2)
    g.page("rareCare");u("s.rare.rabbit.stock===1&&s.rare.rabbit.food===0")
    assert "休息" in p.locator(".rare-status").inner_text() or "歇一歇" in p.locator(".rare-status").inner_text()
    assert p.locator('#panel h2').inner_text()=="软糖"
    c("close")
    g.fixture("""Farm.travel(s,'works',731,581);s.coins=100;""")
    c("context");c("worksSite","lumberyard");c("worksHire","lumberyard")
    c("worksTerm","lumberyard:3");g.page("worksTerm")
    assert "雇人 21 份" in p.locator(".works-contract").inner_text()
    assert "不雇 21 份" in p.locator(".works-contract").inner_text()
    g.shot("152-hire")
    c("close");g.elapse(4321)
    c("context");c("worksSite","lumberyard");c("worksHire","lumberyard")
    assert not p.locator('#panel [data-act="worksSign"],#panel [data-act="worksTerm"]').count()
    assert p.locator('#panel [data-act="worksCollect"]').count()==1
    assert g.state()["coins"]==100 and g.state()["works"]["lumberyard"]["contract"] is None
    print("食槽最后一餐倒计时与跨夜原位刷新、雇工同产量提醒和满仓保护通过",flush=True)


if __name__=="__main__":
    engine,w,h=sys.argv[1:4]
    with session(engine,int(w),int(h),"file" in sys.argv) as g:play(g)
