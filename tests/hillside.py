"""隔离浏览器中检查观星连线、云上梯田、金穗麦坡、风车磨坊和邻里订单。只用游戏时钟推动时间。"""
import sys
from browser import session


def play(g):
    p,c,u=g.p,g.click,g.until

    def reopen(minutes=0):
        p.evaluate("""minutes=>{
          const s=Farm.validate(JSON.parse(localStorage.getItem(Farm.key)));
          s.flow=false;Farm.advance(s,minutes);
          localStorage.setItem(Farm.key,JSON.stringify(Farm.validate(s)));
        }""",minutes)
        p.reload(wait_until="load");c("start")
        p.wait_for_selector("#world:visible")
        p.wait_for_selector("#modal",state="hidden")

    def sky(action):
        g.raw(f'#panel [data-sky="{action}"]:visible')

    def star(i):
        g.raw(f'#panel [data-star="{i}"]:visible')

    g.start();c("journal");c("stargaze");g.page("stargaze")
    start=g.state()["minute"]
    star(2)
    assert g.state()["stars"]["marks"]["boat"]==0
    sky("hint");star(0);star(1)
    u("s.stars.marks.boat===2")
    assert start <= g.state()["minute"] < start+5
    reopen();c("journal");c("stargaze");g.page("stargaze")
    assert g.state()["stars"]["marks"]["boat"]==2
    for i in range(2,7):star(i)
    u("Stargaze.count(s)===1");g.shot("sky-paper-boat",1400)
    sky("quiet");p.wait_for_selector(".sky-window.hushed")
    g.shot("sky-hushed",200);sky("resume")
    sky("book");g.fit();g.raw('#panel [data-page-id="4"]')
    for i in range(p.locator('#panel [data-star]').count()):star(i)
    u("Stargaze.count(s)===2")
    sky("again");star(0);sky("book");p.keyboard.press("Escape")
    p.wait_for_selector(".sky-hit:visible");c("close")
    assert p.locator(".sky-window").count()==0
    u("Stargaze.count(s)===2")
    print("星图错点与提示、连线存档、谷中时间继续、跨季重看、收起界面和退出通过",flush=True)

    # 仅补开第二块地需要的金币和木料。每一茬的进度和收成均由界面产生。
    g.fixture("Farm.travel(s,'terrace',677,575);s.coins=75;s.bag.wood=2;")
    c("context");g.page("terrace");g.shot("terrace-book")
    c("field","1");g.page("field")
    assert p.locator('[data-act="terraceOpen"]').is_disabled()
    c("terrace");c("field","0");c("terraceChoose","0:0");g.page("terraceChoose")
    c("terraceSow","0:0:sunflower");c("terraceWater","0:0")
    u("s.terrace.rows[0][0].watered")
    reopen(1350);c("context");c("field","0");g.page("field")
    assert not p.locator('[data-act="terracePick"]').count()
    reopen(95);c("context");c("field","0");g.page("field")
    c("terracePick","0:0");u("s.terrace.stock.sunflower===3&&s.terrace.seeds.sunflower===2")
    c("terrace");c("field","1");c("terraceOpen","1");u("s.terrace.open===2&&s.bag.wood===0")
    c("terraceChoose","1:1");c("terraceSow","1:1:pumpkin")
    c("terraceStore");g.page("terraceStore");c("terraceCrop","basket:sunflower")
    c("terraceTrade","sunflower");u("s.ranch.stock.brick===1")
    c("terraceSell","sunflower:all");u("!s.terrace.stock.sunflower&&s.coins>40")
    c("terrace");c("terraceSeeds");g.page("terraceSeeds");c("terraceCrop","seed:pumpkin")
    c("terraceBuy","pumpkin");u("s.terrace.seeds.pumpkin===1")
    c("close");g.shot("terrace-pumpkin")
    reopen(2880);u("Terrace.ripe(s)===1")
    print("播种、计时、浇水、留种、开地、卖货、换红砖、买种和读档通过",flush=True)

    g.fixture("Farm.travel(s,'wheat',722,605);s.bag.wood=1")
    c("context");g.page("wheat");c("furrow","0");g.page("furrow")
    c("wheatClear","0");u("Wheat.stage(s,0)===-1")
    c("wheatTill","0");g.page("furrow")
    c("wheatSow","0:early");c("wheatTend","0")
    u("s.coins===20&&s.wheat.plots[0].plant.weed&&Wheat.stage(s,0)===1")
    reopen(1440);c("context");c("furrow","0");c("wheatTend","0")
    u("s.wheat.plots[0].plant.tie&&Wheat.stage(s,0)===2")
    reopen(1440);u("Wheat.golden(s)===1");g.shot("wheat-ripe")
    c("context");c("furrow","0");g.page("furrow");c("wheatReap","0")
    u("s.wheat.seed===1&&s.wheat.grain===7")
    c("furrow","1");c("wheatClear","1")
    assert p.locator('[data-act="wheatTill"]').is_disabled()
    reopen(360);c("context");c("furrow","1");c("wheatTill","1");c("wheatSow","1:late")
    u("Wheat.open(s)===2&&s.wheat.seed===1&&s.coins===0")
    c("wheat");c("wheatStore");g.page("wheatStore");c("wheatSell","1")
    c("mill");g.page("shopfront");c("makeBatch","wheatFlour")
    u("s.wheat.grain===4&&s.wheat.seed===1&&Workshop.pending(s)===1")
    reopen(90);c("journal");c("workshop");c("shopfront","windmill");c("takeBatch","windmill")
    u("s.bag.flour===4");c("wheat");g.page("wheat")
    print("金穗麦坡两段开荒、两种麦子、青苗和抽穗期照料、收割留种、卖麦和磨面通过",flush=True)

    # 预备农产和建筑材料。原料进入生产队列、领取和送货仍走玩家界面。
    g.fixture("""Farm.travel(s,'ranch',690,657);s.coins=1800;
      for(const k of Farm.ids)s.bag[k]=30;
      for(const k of Ranch.resources)s.ranch.stock[k]=60;
      Farm.reserve(s,'carrot',29);""")
    c("journal");c("workshop");g.page("workshop");g.shot("workshop")
    c("shopfront","windmill");g.page("shopfront")
    c("makeBatch","grain");u("Workshop.pending(s)===1&&s.bag.carrot===29&&s.kept.carrot===29")
    assert p.locator('[data-act="makeBatch"][data-id="grain"]').is_disabled()
    reopen(95);c("journal");c("workshop");c("shopfront","windmill");c("takeBatch","windmill")
    u("s.granary.stock===5&&!Workshop.pending(s)")
    c("castlePlan","windmill");c("castleChoose","windmill");c("castleSet","windmill-0")
    u("Workshop.built(s,'windmill')")
    c("close");c("journal");c("workshop");c("shopfront","windmill")
    c("makeBatch","flour");c("makeBatch","flour");g.page("shopfront")
    u("Workshop.pending(s,'windmill')===2");g.shot("workshop-mill")
    for site,key in (("dairy","cheese"),("loom","cloth"),("bakery","bun")):
        c("workshop");c("shopfront",site);c("shopBuild",site)
        c("makeBatch",key);g.page("shopfront")
    reopen(1440);u("Workshop.ready(s)===5")
    c("journal");c("workshop")
    for site in ("dairy","loom","bakery","windmill"):
        c("shopfront",site);c("takeBatch",site);c("workshop")
    u("!Workshop.pending(s)&&s.workshop.stock.cloth===2&&s.workshop.stock.bun===2")
    c("shopStore");g.page("shopStore");c("shopSell","cheese")
    u("s.workshop.stock.cheese===1")
    c("orderBoard");g.page("orderBoard");c("orderList","vera");g.page("orderList")
    c("fillOrder","eggs");g.page("shopReceipt");u("Workshop.total(s)===1")
    c("orderList","vera")
    assert p.locator('[data-act="fillOrder"][data-id="eggs"]').is_disabled()
    c("orderBoard");c("shopBadges");g.page("shopBadges");g.shot("workshop-badges")
    c("workshop");c("shopfront","fountain");c("shopBuild","fountain");c("shopSit","fountain")
    u("s.workshop.rest.fountain===s.day");c("street")
    u("s.place==='ranch'&&Countryside.street");g.shot("workshop-street",700)
    c("context");g.page("workshop");c("street")
    u("!Countryside.street")
    reopen();u("Workshop.total(s)===1&&Workshop.built(s,'fountain')&&s.granary.stock===5")
    print("手磨与风车、保护留菜、四处并行生产、收货、成品买卖、订单印章、观看街景和重开通过",flush=True)


if __name__=="__main__":
    args=sys.argv[1:]
    width,height=map(int,args[1:3]) if len(args)>2 else (1366,768)
    with session(args[0] if args else "edge",width,height,"file" in args) as game:
        play(game)
