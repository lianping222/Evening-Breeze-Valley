"""在独立浏览器验证远行。开始和回信由实际界面完成，只在分段之间用游戏时钟推到下一站。"""
import sys
from browser import session


def play(g):
    p,c,u=g.p,g.click,g.until

    def open_book():
        c("journal");c("caravan")

    def reopen(advance=False):
        p.evaluate("""advance=>{
          const s=Farm.validate(JSON.parse(localStorage.getItem(Farm.key)));
          if(advance)Farm.advance(s,Caravan.left(s)+.01);
          localStorage.setItem(Farm.key,JSON.stringify(Farm.validate(s)));
        }""",advance)
        p.reload(wait_until="load");c("start")
        p.wait_for_selector("#world:visible")
        p.wait_for_selector("#modal",state="hidden")
        open_book()

    g.start();open_book();g.page("caravan");g.shot("caravan-home")
    c("caravanOffer","beacon");g.page("caravanPlan")
    assert p.locator('[data-act="haulGear"]').count()==1
    c("caravan");c("caravanOffer","ford")
    assert p.locator('[data-act="caravanCheck"]').is_disabled()
    g.fixture("""Farm.travel(s,'yard',658,576);
      Farm.collect(s);Farm.tend(s,0);Farm.reserve(s,'egg',1);""")
    open_book();c("caravanOffer","ford");c("caravanPlan","ford:0:alpaca");g.page("caravanPlan")
    g.shot("caravan-prep")
    c("caravanCheck","ford:0:alpaca");g.page("caravanCheck")
    assert g.state()["bag"]["egg"]==3
    c("caravanStart","ford:0:alpaca");g.page("caravanRoad")
    u("s.bag.tomato===1&&s.bag.egg===1&&s.kept.egg===1")
    seed=g.state()["caravan"]["active"]["seed"]
    reopen();g.page("caravanRoad");g.shot("caravan-road")
    assert seed==g.state()["caravan"]["active"]["seed"]
    reopen(True);g.page("caravanFork");g.shot("caravan-fork")
    c("caravanFork","1");g.page("caravanRoad");reopen(True)
    g.page("caravanCamp")
    assert p.locator('[data-act="caravanSend"]').is_disabled()
    slots=p.evaluate("""()=>{
      const a=JSON.parse(localStorage.getItem(Farm.key)).caravan.active;
      return [1,2,4].map(n=>[0,1,2].find(i=>Caravan.size(a,i)===n))
    }""")
    c("caravanPack",str(slots[2]));c("caravanPack",str(slots[0]))
    assert p.locator(f'[data-act="caravanPack"][data-id="{slots[1]}"]').is_disabled()
    g.shot("caravan-camp")
    reopen();g.page("caravanCamp");u("Caravan.load(s.caravan.active)===5")
    c("caravanPack",str(slots[0]));c("caravanPack",str(slots[0]));c("caravanSend")
    g.page("caravanRoad");reopen(True);g.page("caravanArrived")
    u("Caravan.trips(s)===0")
    c("caravanFinish");g.page("caravanFinish")
    u("Caravan.count(s)===1&&Caravan.trips(s)===1&&Caravan.stamps(s)===2&&!s.caravan.active")
    assert g.state()["bag"]["wood"]>=3 and g.state()["haul"]["trip"]==0
    c("caravanAlbum","");g.page("caravanAlbum");g.shot("caravan-mail")
    c("caravanAlbum","3");g.page("caravanAlbum");reopen();g.page("caravan")
    u("Caravan.trips(s)===1&&Caravan.stamps(s)===2")
    print("商队运具门槛、晚饭预留、伙伴备货、选择岔路、中转装载、各段读档、回礼与邮戳通过",flush=True)


if __name__=="__main__":
    args=sys.argv[1:]
    width,height=map(int,args[1:3]) if len(args)>2 else (1366,768)
    with session(args[0] if args else "edge",width,height,"file" in args) as game:
        play(game)
