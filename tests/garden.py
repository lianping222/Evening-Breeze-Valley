"""在隔离存档中亲手种树，跨季时调用游戏时钟，验收树下的生活和不同心愿。"""
import sys
from browser import session


def play(g):
    p,c,u=g.p,g.click,g.until

    def enter_book():
        c("context");g.page("garden")

    def reopen(days=0):
        if days:
            g.elapse(days*1440);return
        p.reload(wait_until="load");c("start")
        p.wait_for_selector("#world:visible")
        p.wait_for_selector("#modal",state="hidden")
        assert g.state()["place"]=="garden"

    def read(kind):
        c("wishes");g.page("wishes");c("wish",kind);g.page("wish")
        c("getWish",kind);g.page("wish-letter")
        c("close")

    g.start()
    c("journal");g.page("journal");c("garden");g.page("garden")
    c("toGarden");u("s.place==='garden'");g.page("garden")
    c("plantTree");g.page("plantTree")
    p.fill("#gardenName","小满 & 六一")
    p.fill("#myLetter","明年的今天，我们还一起看日落吗？")
    c("sowTree");u("s.garden.planted===1")
    g.shot("orchard-new")
    enter_book();g.shot("garden-handbook")
    c("wild");g.page("wild");c("sketch","hare");g.page("sketchPage")
    c("wild");g.page("wild")
    assert p.locator('#panel [data-act="deerTime"]').count()==0
    c("close");g.elapse(980-g.state()["minute"])
    enter_book();c("wild");g.page("wild");c("sketch","deer");u("s.garden.deer[0]===1")
    c("close")
    enter_book();read("easel");enter_book();read("easel")
    enter_book();c("wishes");c("wish","seat");c("wishGo","seat");g.page("dog");c("pat")
    u("s.pet>0");enter_book();read("seat")
    enter_book();c("layout");g.page("layout");c("moveGift","seat");g.page("moveGift")
    c("setGift","seat-0");u("s.garden.layout[0]==='seat'&&s.garden.layout[1]==='easel'")
    reopen(3);enter_book();c("ribbon");g.page("ribbon");c("tieRibbon","sky");u("s.garden.ribbon==='sky'")
    enter_book();c("treeBook");g.page("treeBook");c("close")
    print("种树写信、画下野兔和小鹿、拆信、搬长椅、系布带与重读通过",flush=True)

    reopen(5);enter_book();c("flowerDay");g.page("flowerDay");c("bloom","quiet");u("s.garden.first===9")
    p.wait_for_selector(".back:visible");g.shot("orchard-quiet",3450);c("leaveView")
    enter_book();c("flowerDay");c("bloom","party")
    u("s.garden.host===9&&Scene.people.length===4")
    g.shot("orchard-party",3240)
    c("leaveView");enter_book();c("tea","end");u("s.garden.host===0")
    g.move("wood");c("places");c("way","travel-garden");u("s.place==='garden'&&!document.querySelector('#fade').className")
    c("places");c("way","gardenItem-seat");g.page("gardenItem");c("sitUnder")
    p.wait_for_function("()=>Scene.restAt==='garden'");g.shot("orchard-bench",2950);c("leaveView")
    reopen(7);enter_book();c("appleDay");g.page("appleDay");c("treePick","share")
    u("s.garden.fruit===16&&s.bag.apple===1&&s.bonds.vera===1")
    reopen(15);enter_book();c("readYear");g.page("yearLetter")
    assert "明年的今天，我们还一起看日落吗？" in p.locator("#panel").inner_text()
    u("s.garden.opened===31")
    c("treeLights");p.wait_for_selector(".back:visible");c("leaveView")
    assert 975<=g.state()["minute"]<1020
    reopen();assert g.state()["garden"]["name"]=="小满 & 六一"
    assert g.state()["garden"]["opened"]==31
    assert g.state()["garden"]["lastRest"]==9
    print("第一场花、邀约、散席、林中往返、长椅、分苹果和一周年信件通过",flush=True)

    # 已经在山谷生活过的玩家可以随时开启旧花园。
    g.fixture("""Farm.travel(s,'garden',733,657);Garden.plant(s,'小满花园','听溪水。');
      s.pet=3;s.harvests=121;s.sold=2000;s.casts=51;s.fishCount=49;s.released=40;
      s.recipes=Life.dishIds.slice();s.meals=12;
      for(let i=0;i<4;i++){
        s.minute=532;Garden.sketch(s,'hare');s.minute=1050;Garden.sketch(s,'deer');
        Farm.advance(s,1440*Farm.seasonLength(s.day));
      }
      s.keepsakes=[1,8,16,23];s.weather='sun';s.minute=980;
      for(const key of Garden.ids)while(Garden.read(s,key)){}
      Garden.tie(s,'rose');Garden.flower(s,false);
      """)
    enter_book();c("wishes");g.page("wishes");g.shot("garden-paths")
    c("wish","springPool");c("badge","springPool");u("s.garden.badge==='springPool'")
    c("layout");g.page("layout");c("moveGift","border");c("setGift","border-box")
    u("!s.garden.layout.includes('border')")
    enter_book();c("layout");c("moveGift","border");c("setGift","border-1")
    u("s.garden.layout.includes('border')")
    for kind in ("springPool","border"):
        c("places");c("way","gardenItem-"+kind);g.page("gardenItem");c("gardenGet",kind)
    u("s.bag.daisies===1&&s.bag.mint===1")
    c("places");c("way","gardenItem-feast");c("tea","start")
    u("s.bag.honey===1&&s.garden.host===31")
    c("leaveView");g.move("wood")
    assert not g.state()["garden"]["host"]
    print("旧成绩、六条路线、换称呼、收起摆回、打水、摘花和喝茶通过",flush=True)

    # 早晨的回礼要有合理提示。深夜去看树灯不要快进到当天晚上。
    g.fixture("""Farm.travel(s,'garden',743,660);Garden.plant(s,'谷里的猫','愿我们一直有时间抬头看云。');
      Farm.advance(s,1440*30);s.visits.vera=s.day;s.bonds.angler=1;""")
    enter_book();c("flowerDay");g.page("flowerDay")
    assert "院" in p.locator("#panel").inner_text()
    assert p.locator('#panel button[data-act="bloom"][data-id="party"]').is_disabled()
    assert p.locator('#panel [data-act="waitUntil"]').count()==0
    c("close");g.elapse(721-g.state()["minute"]);enter_book();c("flowerDay");c("bloom","party")
    u("s.garden.first===31&&s.garden.host===31")
    c("leaveView");enter_book();c("tea","end")
    c("places");c("way","treeBook-");g.page("treeBook");c("newSign")
    p.fill("#newName","月亮下的兔子花园")
    c("signName");u("s.garden.name==='月亮下的兔子花园'")
    c("friends");c("friend","angler");c("outing")
    g.elapse(1450-g.state()["minute"]);enter_book();c("readYear");c("treeLights")
    u("s.garden.opened===32")
    assert g.state()["minute"]<20 and g.state()["outing"]==32
    c("leaveView");enter_book();c("wild");g.page("wild")
    assert p.locator('#panel [data-act="deerTime"]').count()==0
    c("close");g.elapse(301-g.state()["minute"]);enter_book();c("wild");g.page("wild")
    assert 300<=g.state()["minute"]<310
    print("回礼提示、重写木牌、夜里看灯不跳过次日早晨、等到第一只野兔通过",flush=True)


if __name__=="__main__":
    args=sys.argv[1:]
    width,height=map(int,args[1:3]) if len(args)>2 else (1366,768)
    with session(args[0] if args else "edge",width,height,"file" in args) as game:
        play(game)
