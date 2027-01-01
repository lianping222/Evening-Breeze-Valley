"""隔离浏览器里验证常住伙伴与领养成员合群、批量收获、送养、扩建、六座建筑和宴会。"""
import sys
from browser import session


def play(g):
    p,c,u=g.p,g.click,g.until

    def reopen(days=0):
        p.evaluate("""n=>{
          const s=Farm.validate(JSON.parse(localStorage.getItem(Farm.key)));
          Farm.advance(s,n*1440);
          localStorage.setItem(Farm.key,JSON.stringify(Farm.validate(s)));
        }""",days)
        p.reload(wait_until="load");c("start")
        p.wait_for_selector("#world:visible");p.wait_for_selector("#modal",state="hidden")
        c("context");g.page("ranch")

    def build(k):
        c("pen",k)
        if k=="hen":
            g.page("pen");c("ranchUpgrade",k)
        g.page("ranchUpgrade")
        c("ranchBuild",k);g.page("pen")

    def ranch():
        if p.locator("#modal").is_visible():c("close")
        c("context");g.page("ranch")

    def adopt(k,name=""):
        c("ranchAdopt",k);g.page("ranchAdopt")
        if name:p.fill("#ranchName",name)
        c("ranchBring",k);g.page("herd")

    g.start();g.move("ranch");c("context");g.page("ranch");g.shot("ranch-first")
    c("workshop");g.page("workshop");c("street")
    p.wait_for_function("()=>Countryside.street")
    c("context");g.page("workshop");c("ranch");g.page("ranch")
    assert p.evaluate("!Countryside.street")
    c("pen","cow");g.page("ranchUpgrade")
    assert p.locator('#panel button[data-act="ranchBuild"]').is_disabled()
    assert p.locator('#panel .ranch-price.short[data-act="toMarket"]').count()>=1
    assert p.locator('#panel .ranch-price.short[data-act="worksSite"][data-id="lumberyard"]').is_visible()
    c("ranchStock");g.page("ranchStock")
    assert p.locator('#panel [data-act=worksSite]').count()==4
    assert p.locator('#panel [data-act=materialShop]').is_visible()
    c("ranch");c("pen","hen");g.page("pen");g.shot("resident-hens")
    assert p.locator('#panel [data-act=herd]').count()==2
    for action in ("feedBarn","trough","improve","collect"):
        assert p.locator(f'#panel [data-act={action}]').is_visible(),action
    c("herd","-1");g.page("herd")
    assert "常住" in p.inner_text("#panel") and not p.locator("[data-act=ranchOffer]").count()
    c("ranchRename");p.fill("#ranchName","花椒");c("ranchNamed");g.page("herd")
    u("Ranch.find(s,-1).name==='花椒'&&Ranch.eggCount(s)===3")
    c("pen","hen");c("collect");u("s.bag.egg===3&&Ranch.eggCount(s)===0")
    ranch()
    build("hen");adopt("hen","小月亮")
    assert g.state()["coins"]==20
    c("ranchRename");p.fill("#ranchName","米粒 & 星光");c("ranchNamed");g.page("herd")
    u("s.ranch.animals[0].name==='米粒 & 星光'");g.shot("ranch-baby")
    assert p.locator('#panel button[data-act="ranchFeed"]').is_disabled()
    c("ranchGrain");u("s.granary.stock===1&&s.ranch.animals[0].bonus===1")
    assert p.locator('#panel button[data-act="ranchFeed"]').is_disabled()
    reopen(1);c("pen","hen");c("herd","1");g.page("herd")
    assert "第一次收获" in p.inner_text("#panel")
    c("collect");u("s.bag.egg===6&&Ranch.eggCount(s)===0&&s.ranch.animals[0].first===2")
    ranch();c("pen","hen");c("herd","1")
    assert "第一次收获 · 第 2 天" in p.inner_text("#panel")
    assert g.state()["ranch"]["residentNames"][0]=="花椒"
    c("ranchOffer");g.page("ranchOffer");c("herd","1");g.page("herd")
    assert len(g.state()["ranch"]["animals"])==1
    c("ranchOffer");c("ranchRelease","1");g.page("ranchSent")
    u("!s.ranch.animals.length&&Ranch.family(s,'hen').length===2&&!s.ranch.stock.brick&&s.coins===20+Ranch.animals.hen.gift.coins")
    print("常住母鸡与雏鸡合群、改名、首次收蛋、送养二次确认、不再回赠建材通过",flush=True)

    g.fixture("Farm.travel(s,'ranch',800,643);s.sty=true;s.pig=2;s.chicks=[1];")
    c("context");c("pen","pig");g.page("pen")
    c("herd","-6");g.page("herd")
    assert not p.locator("#panel [data-act=ranchOffer]").count()
    c("ranchRename");p.fill("#ranchName","小松露");c("ranchNamed")
    c("dig");u("Ranch.find(s,-6).name==='小松露'&&s.bag.truffle===1&&Ranch.pigCount(s)===0")
    reopen(1);c("ranchRound");g.page("ranchRound")
    assert p.locator(".ranch-round").count()==4
    assert p.locator("[data-family=pig] [data-act=dig]").is_enabled()
    assert "小松露" in p.inner_text("#panel")
    print("原有猪窝、猪伙伴改名与找菌、常住小鸡长大并在巡牧中合群通过",flush=True)

    # 只预备建材与农产品，圈舍、动物、加餐、建筑和旗帜都由界面逐一操作。
    g.fixture("""Farm.travel(s,'ranch',800,643);s.coins=50000;
      for(const k of Farm.ids)s.bag[k]=300;
      s.bag.wood=2000;
      for(const k of Ranch.resources)s.ranch.stock[k]=5000;
      if(!Warehouse.upgrade(s))throw Error('先扩建木棚仓，留足14天积蛋和整群产物的仓位');
      Farm.reserve(s,'carrot',299);""")
    c("context");g.page("ranch");c("pen","pig");g.page("ranchUpgrade")
    assert p.locator('#panel button[data-act="ranchBuild"]').is_disabled()
    p.evaluate("""()=>{const s=Farm.validate(JSON.parse(localStorage.getItem(Farm.key)));
      Farm.reserve(s,'carrot',290);localStorage.setItem(Farm.key,JSON.stringify(s))}""")
    reopen()
    kinds=("hen","pig","sheep","cow","duck","alpaca")
    for k in kinds:
        build(k);adopt(k);c("ranchGrain" if k=="duck" else "ranchFeed");g.page("herd")
        assert p.locator('#panel button[data-act="ranchFeed"]').is_disabled()
        c("pen",k);adopt(k);c("pen",k)
        for _ in range(4):
            c("ranchUpgrade",k);g.page("ranchUpgrade")
            c("ranchBuild",k);g.page("pen")
        u(f"Ranch.level(s,'{k}')===5&&Ranch.capacity(s,'{k}')===10")
        assert not p.locator('#panel button[data-act="ranchUpgrade"]').count()
        c("ranch");g.page("ranch")
    c("ranchRound");g.page("ranchRound")
    c("roundCare","2");u("s.ranch.animals[1].fed===s.day")
    assert p.locator('#panel button[data-act="roundCare"][data-id="2"]').is_disabled()
    reopen(14)
    u("s.ranch.animals.every(a=>Ranch.available(s,a)===3)")
    before=g.state()
    c("ranchRound");g.page("ranchRound")
    c("collect");u("Ranch.eggCount(s)===0&&s.ranch.animals[0].first===s.day")
    ranch();c("ranchRound");c("dig");u("Ranch.pigCount(s)===0&&s.bag.mushroom+s.bag.truffle===606")
    ranch();c("ranchRound");c("roundCollect","5")
    u("s.ranch.animals[4].last===s.day");c("ranch")
    egg=g.state()["bag"]["egg"]
    for k in kinds[2:]:
        c("pen",k);c("ranchCollectAll",k);g.page("pen");c("ranch")
    u("s.ranch.animals.length===12&&s.ranch.animals.every(a=>a.last===s.day&&a.first===s.day)")
    after=g.state()
    assert after["bag"]["duckEgg"]==before["bag"]["duckEgg"]+6 and after["bag"]["egg"]==egg
    assert before["bag"]["wood"]==after["bag"]["wood"]
    for k in ["brick","stone","beam"]:
        assert before["ranch"]["stock"][k]==after["ranch"]["stock"][k]
    g.shot("ranch-herd")
    c("castle");g.page("castle");c("castleName");g.page("castleName")
    p.fill("#ranchName","风铃 & 米粒");c("castleNamed");g.page("castle")
    for i,k in enumerate(("windmill","tower","hall","inn","glass","chapel")):
        if not i:
            c("castleEmpty","0");g.page("castleEmpty");c("castlePlan","windmill-0")
        else:
            c("castlePlan",k);g.page("castlePlan");c("castleChoose",k);g.page("castleChoose")
        c("castleSet",f"{k}-{i}");g.page("castle")
        u(f"s.ranch.slots[{i}]==='{k}'")
    c("castlePlan","hall");c("castleChoose","hall");c("castleSet","hall-0")
    u("s.ranch.slots[0]==='hall'&&s.ranch.slots[2]==='windmill'")
    g.shot("ranch-castle",2750)
    c("castleCollect");g.page("castleBasket");c("castle")
    c("castleFlag");g.page("castleFlag");c("castleHoist","sky")
    c("castleParty","start");u("Ranch.party(s)&&Scene.people.length===4")
    p.wait_for_selector(".back:visible");g.shot("ranch-party",3800)
    c("leaveView");c("context");c("castle");c("castleParty","end")
    u("!s.ranch.host")
    reopen()
    u("s.ranch.name==='风铃 & 米粒'&&s.ranch.flag==='sky'&&Object.values(s.ranch.claimed).every(d=>d===s.day)")
    print("预留食材、六种五级圈舍、三轮积攒、鸡蛋鸭蛋分开、六栋建筑、换位收礼、换旗宴会与读档通过",flush=True)
    # 已开放的围栏补到满员，验证 60 只新伙伴和两只常住母鸡，逐只照看、上限和重载。
    p.evaluate("""()=>{
      const s=Farm.validate(JSON.parse(localStorage.getItem(Farm.key)));
      for(const kind of Ranch.ids){
        while(Ranch.family(s,kind).length<Ranch.room(s,kind))if(!Ranch.adopt(s,kind))throw Error('未能补齐幼崽');
      }
      localStorage.setItem(Farm.key,JSON.stringify(Farm.validate(s)));
    }""")
    reopen();u("s.ranch.animals.length===60&&Ranch.total(s)===62")
    c("ranchRound");g.page("ranchRound")
    assert p.locator("#panel .ranch-round").count()==62
    c("roundJump","alpaca");c("herd","60");g.page("herd");c("pen","alpaca");g.page("pen")
    assert p.locator('#panel button[data-act="ranchAdopt"]').count()==0
    c("close");g.shot("ranch-full",900)
    reopen(6);u("s.ranch.animals.length===60&&s.ranch.animals.every(a=>Ranch.grown(s,a))")
    c("pen","hen");g.page("pen")
    assert p.locator('#panel [data-act=herd]').count()==12
    assert not p.locator('#panel button[data-act=ranchAdopt]').count()
    c("collect");u("s.ranch.animals[0].first===15&&s.ranch.animals[0].last===21")
    print("60 只领养伙伴与常住母鸡合群、巡牧、容量、跨日长大和首次收获记录保留通过",flush=True)


if __name__=="__main__":
    args=sys.argv[1:]
    width,height=map(int,args[1:3]) if len(args)>2 else (1366,768)
    with session(args[0] if args else "edge",width,height,"file" in args) as game:
        play(game)
