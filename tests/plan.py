"""用独立小院验证五件计划的整理、领料、跳转与跨日留存。"""
import sys
from browser import session


def play(g):
    p,c,u=g.p,g.click,g.until

    def plan():
        c("journal");c("hopes");g.page("hopes")

    def add(group,key):
        if g.state()["hopes"]["key"]:
            c("hopePick");g.page("hopePick")
        c("hopeGroup",group);g.page("hopeGroup")
        c("hopeChoose",key);g.page("hopeShow")
        c("hopes");g.page("hopes")

    g.fixture("s.bag.wood=9;s.kept.wood=2;Warehouse.move(s,'wood','in',6)")
    plan()
    add("castle","castle-windmill")
    add("walk","play")
    add("walk","fish")
    add("improve","tier-cottage-4")
    add("store","haul-4")
    assert p.locator(".hope-line").count()==5
    c("hopeUp","fish");c("hopeDown","fish")
    c("hopeShow","tier-cottage-4");c("hopeFirst","tier-cottage-4")
    u("s.hopes.key==='tier-cottage-4'&&s.hopes.later.length===4")
    g.shot("plan")
    c("hopeMaterials");g.page("hopeMaterials")
    g.shot("plan-supplies")
    c("hopeTake","all")
    u("s.bag.wood===9&&s.kept.wood===2&&!s.warehouse.stock.wood")
    assert not p.locator('#panel [data-act="hopeTake"]').count()
    c("hopes");c("hopeShow","fish");c("hopePick","fish");c("hopeGroup","walk")
    c("hopeChoose","picnic");g.page("hopeShow")
    c("travel","garden")
    u("s.place==='garden'&&s.hopes.done.some(e=>e.key==='picnic')")
    plan();c("hopeShow","play");c("dog");c("pat")
    u("s.pet===1&&s.hopes.done.some(e=>e.key==='play')")
    plan();c("hopeShow","haul-4");c("hopeClear","haul-4")
    u("s.hopes.key==='tier-cottage-4'&&s.hopes.later.length===1")
    c("hopeHistory");g.page("hopeHistory");assert p.locator(".hope-row").count()==2
    c("hopes");c("hopeTimes");g.page("hopeTimes")
    assert p.locator("[data-new-day]").count()==1
    c("close")
    g.tomorrow()
    before=g.state()["hopes"]
    p.reload(wait_until="load");c("start")
    p.wait_for_selector("#world:visible")
    assert g.state()["hopes"]==before
    c("journal")
    assert "窗边小屋" in p.locator('#panel [data-act="hopes"]').first.inner_text()
    c("hopes");c("hopeShow","tier-cottage-4")
    g.page("hopeShow")
    c("improve","cottage")
    p.wait_for_selector('#panel:not([data-page="hopeShow"]):visible')
    g.fit()
    print("五件计划、首要心愿、调序替换、取料、远期先完成、跨日重载、修缮直达通过")

    # 保留工作台和钱包原数，先看报价，只有在工场明确签约时才会扣钱。
    g.fixture("s.coins=80;")
    plan();add("works","works-kiln-1")
    c("hopeShow","works-kiln-1");g.page("hopeShow")
    text=p.locator(".hope-estimate").inner_text()
    assert "先建工场" in text and "186 金币" in text and "还差 106 金币" in text,text
    c("materialShop");g.page("materialShop")
    assert g.state()["coins"]==80 and not g.state()["bag"]["wood"]
    c("close");plan();c("hopeShow","works-kiln-1");c("worksSite","quarry");g.page("worksPlan")
    c("worksBuild","quarry");g.page("worksSite");c("close")
    plan();c("hopeShow","works-kiln-1");g.page("hopeShow");g.shot("plan-when")
    text=p.locator(".hope-estimate").inner_text()
    assert "本地时间" in text and "可省" in text and "工钱 34 金币" in text,text
    assert g.state()["coins"]==80
    c("worksSite","quarry");g.page("worksSite");c("worksHire","quarry");g.page("worksHire")
    c("worksTerm","quarry:1");g.page("worksTerm");assert g.state()["coins"]==80
    c("worksSign","quarry:1");g.page("worksHire");u("s.coins===61&&Works.staffed(s,'quarry')")
    c("close");plan();c("hopeShow","works-kiln-1")
    assert "到期恢复单倍" in p.locator(".hope-estimate").inner_text()
    c("close");g.elapse(4400);plan();c("hopeShow","works-kiln-1");g.page("hopeShow")
    assert "仓满已停工" in p.locator(".hope-estimate").inner_text()
    c("worksSite","quarry");g.page("worksSite");c("worksCollect","quarry")
    u("s.ranch.stock.stone===15&&s.coins===61")
    c("close");plan();c("hopeShow","works-kiln-1");c("worksSite","lumberyard")
    c("worksCollect","lumberyard");u("s.bag.wood===21")
    c("close");plan();c("hopeShow","works-kiln-1");c("worksPlan","kiln")
    g.page("worksPlan");c("worksBuild","kiln")
    u("Works.level(s,'kiln')===1&&!s.hopes.key&&s.coins===61")
    c("close");plan();add("gear","gear-rod-4");add("works","works-sawmill-4");add("pens","pen-pig-5")
    c("hopeMaterials");g.page("hopeMaterials");g.shot("plan-estimate")
    c("hopes");c("hopeShow","gear-rod-4");g.page("hopeShow")
    c("gearPlan","rod");g.page("gearPlan");c("close")
    plan();c("hopeShow","pen-pig-5");c("pen","pig");u("s.place==='ranch'")
    g.page("ranchUpgrade");assert g.state()["coins"]==61
    print("工场前置、直接补货报价、并行预估、雇工前后、仓满停工、领料与五级猪窝及工具计划跳转通过")


if __name__=="__main__":
    args=sys.argv[1:]
    engine=args[0] if args else "edge"
    w,h=map(int,args[1:3]) if len(args)>2 else (1366,768)
    with session(engine,w,h,"file" in args) as g:play(g)
