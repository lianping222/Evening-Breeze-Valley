"""隔离浏览器。用含初始材料的样例跑修缮、收礼和新旧生产批次，不调整真实玩家存档。"""
from browser import session
import sys


def play(g):
    c,p,u=g.click,g.p,g.until

    def reopen(minutes=0):
        p.evaluate("""n=>{
          const s=Farm.validate(JSON.parse(localStorage.getItem(Farm.key)));
          Farm.advance(s,n);
          localStorage.setItem(Farm.key,JSON.stringify(Farm.validate(s)));
        }""",minutes)
        p.reload(wait_until="load");c("start")
        p.wait_for_selector("#world:visible");p.wait_for_selector("#modal",state="hidden")

    def book(group="home"):
        c("journal");c("tiers");g.page("tiers")
        if group!="home":
            c("tiers",group);g.page("tiers")

    g.start();book();c("improve","cottage");g.page("improve")
    assert p.locator('[data-act="tierBuild"]').is_disabled()
    c("tierLater","cottage");g.page("tierLater")
    c("tiers","home");c("improve","sty");g.page("improve")
    assert not p.locator('[data-act="tierBuild"]').count()

    g.fixture("""s.coins=35000;for(const k of Farm.ids)s.bag[k]=900;
      for(const k of Ranch.resources)s.ranch.stock[k]=300;
      for(const k of Workshop.products)s.workshop.stock[k]=90;
      Farm.travel(s,'ranch',790,575);
      Ranch.build(s,'windmill',0);Ranch.build(s,'tower',1);
      Workshop.build(s,'dairy');Workshop.build(s,'fountain');
      Farm.travel(s,'village',820,644);Hearth.build(s,'well');
      Farm.travel(s,'cottage',868,672);""")
    book();g.shot("tiers-home")
    c("improve","cottage");c("tierBuild","cottage");g.page("improve")
    u("Tiers.level(s,'cottage')===2&&Tiers.ready(s)===1")
    c("tierGift","cottage");g.page("tierGift")
    c("improve","cottage")
    for level in (3,4):
        c("tierBuild","cottage");u(f"Tiers.level(s,'cottage')==={level}")
    assert not p.locator('[data-act="tierGift"]').count()
    assert not p.locator('[data-act="tierBuild"]').count()
    c("tiers","home");c("tiers","yard");c("improve","well")
    c("tierBuild","well");u("Tiers.level(s,'well')===2")
    c("tiers","yard");c("tiers","street");c("improve","fountain")
    c("tierBuild","fountain");g.page("improve");c("close")
    print("未建、缺料、工坊街景观和小院升级，以及当天不重复领礼通过",flush=True)

    c("journal");c("castle");g.page("castle")
    c("castlePlan","windmill");c("improve","windmill");g.page("improve")
    c("tierBuild","windmill");g.shot("tiers-mill",2450)
    u("Workshop.capacity(s,'windmill')===5&&Workshop.minutes(s,'grain')===27")
    c("close");c("journal");c("workshop");c("shopfront","dairy")
    c("makeBatch","cheese");u("Workshop.pending(s,'dairy')===1")
    c("improve","dairy");c("tierBuild","dairy");c("shopfront","dairy")
    c("makeBatch","cheese")
    u("s.workshop.jobs.dairy[0].tier===1&&s.workshop.jobs.dairy[1].tier===2")
    reopen();book("street");c("tierPreview");g.page("tierPreview")
    c("tierGift");g.page("tierGift");u("!Tiers.ready(s)")
    reopen(1440);u("Tiers.ready(s)===5&&Workshop.ready(s,'dairy')===2")
    book("castle");g.shot("tiers-castle");c("tierGift");g.page("tierGift")
    u("!Tiers.ready(s)");g.shot("tiers-gifts")
    print("城堡和工坊直达升级、新旧生产时间、跨日重开、五处建筑统一领礼通过",flush=True)


if __name__=="__main__":
    args=sys.argv[1:]
    width,height=map(int,args[1:3]) if len(args)>2 else (1366,768)
    with session(args[0] if args else "edge",width,height,"file" in args) as game:
        play(game)
