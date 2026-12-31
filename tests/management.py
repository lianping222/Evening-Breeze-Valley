"""经营账本与明日打算的真实入口。预置库存只在这一份隔离存档使用。"""
from browser import session
import sys

def run(g):
    p,c,u=g.p,g.click,g.until
    g.start()
    c("journal");c("kingsHome");g.page("kingsHome");g.shot("king-overview")
    p.wait_for_function("document.querySelector('.king-wall img').naturalWidth===3160")
    assert p.locator('.king-wall button').count()==15
    c("visitPicture","works")
    p.wait_for_function("KingVisit.active()&&KingVisit.pose().place==='works'&&!KingVisit.pose().loading")
    g.raw('#kingTour [data-tour=exit]');p.wait_for_function("!KingVisit.active()")
    u("s.place==='cottage'&&s.coins===20&&!s.crown.royal")
    g.fixture("""s.day=3;s.coins=400;Ledger.start(s);
      s.bag.tomato=6;s.bag.egg=6;s.bag.wood=8;s.bag.duckEgg=4;
      Farm.reserve(s,'tomato',4);Farm.reserve(s,'duckEgg',1);Hopes.addPlan(s,'haul-2');""")
    c("journal");c("outlook");g.page("outlook");g.shot("outlook")
    c("outlook","cash");g.page("outlook");c("outlook","wait")
    assert g.state()["haul"]["mode"]=="auto"
    c("tomorrowField");g.page("tomorrowField");c("tomorrowField","dry");g.shot("crop-forecast")
    assert '5 畦 × 3 轮 × 10 份 = 150 份' in p.inner_text('#panel')
    c("outlook");c("outlook","plan");c("packLook","plan");g.page("packLook")
    c("setLook");u("s.haul.mode==='manual'&&(s.haul.plan.wood||0)<=2&&s.haul.plan.tomato<=2")
    c("journal");c("daily");c("duckOrder");u("s.bag.duckEgg===1&&s.ledger.pages[0].duckOrder&&s.bag.milk===2")
    assert p.locator('[data-act=duckOrder]').is_disabled()
    c("close");g.move("village")
    sale=p.evaluate("Haul.value(JSON.parse(localStorage.getItem(Farm.key)))")
    c("context");c("sellCheck");c("sell","all");u(f"s.coins===400+{sale}&&s.haul.trip===1")
    c("tab","build");c("materialShop");g.page("materialShop");c("materialShop","5");g.shot("material-shop")
    c("orderMaterial","brick");g.page("orderMaterial")
    assert g.state()["ranch"]["stock"]["brick"]==0
    c("buyMaterial","brick");u("s.ranch.stock.brick===5&&s.haul.trip===1")
    c("ledger");g.page("ledger");g.shot("ledger")
    u(f"s.ledger.pages[0].sales==={sale}&&s.ledger.pages[0].imports===180&&s.ledger.pages[0].balance===s.coins")
    c("close");g.move("cottage");c("context");c("recipe","duckTart");g.page("recipe")
    for _ in range(3):c("cookStep")
    g.page("dishEnd");u("s.bag.duckEgg===0&&s.recipes.includes('duckTart')")
    c("close");g.tomorrow();c("journal");c("ledger");c("ledger","1");g.page("ledger")
    assert '180' in p.inner_text('#panel')
    print("图鉴实景、估算、手动货单、鸭蛋交货与做蛋挞、补砖、记账、次日回看通过",flush=True)

if __name__=="__main__":
    args=sys.argv[1:]
    with session(args[0],int(args[1]),int(args[2]),"file" in args) as game:run(game)
