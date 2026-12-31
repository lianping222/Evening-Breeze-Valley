"""在隔离小院用真实界面测试升级与使用。测试时钟只在浇完水之后推进。"""
import sys
from browser import session


def play(g):
    p,c,u=g.p,g.click,g.until
    def open_box():
        c("journal");c("gear");g.page("gear")
    def upgrade(k,n):
        c("gearPlan",k);g.page("gearPlan")
        c("gearImprove",f"{k}-{n}");g.page("gear")
        u(f"Gear.level(s,'{k}')==={n+1}")

    g.fixture("""s.coins=10000;s.bag.wood=200;s.kept.wood=2;s.harvests=50;
        for(const k of Ranch.resources)s.ranch.stock[k]=200;
        Warehouse.upgrade(s);s.yardPlots=6;s.cleared=4;s.full=2;
        s.plots=s.plots.map((_,i)=>({id:Farm.crops[i%5],age:0,watered:false}));""")
    before=g.state()
    open_box()
    upgrade('can',1)
    c("gearTravel","yard");g.page("gear");u("s.place==='yard'")
    c("gearStart","2")
    assert p.locator(".gear-bed.on").count()==3
    assert p.locator(".gear-bed.first").get_attribute("data-id")=="2"
    g.shot("gear-can")
    c("gearUse","can")
    u("s.plots.filter(p=>p.watered).length===3&&s.plots[2].watered")
    upgrade("can",2);upgrade("can",3)
    c("gearScope","here");c("gearUse","can")
    u("s.plots.filter(p=>p.watered).length===6&&s.plots.slice(6).every(p=>!p.watered)")
    c("gearScope","both");c("gearUse","can")
    u("s.plots.every(p=>p.watered)")
    g.elapse(721);u("s.plots.every(p=>Farm.ripe(p))")
    c("gear","sickle")
    for n in [1,2,3]:upgrade("sickle",n)
    assert p.locator(".gear-bed.on").count()==10
    c("gearUse","sickle")
    u("s.harvests===60&&s.plots.every(p=>!p)&&!s.full")
    g.shot("gear-receipt")
    receipt=p.inner_text(".gear-result")
    assert "小院 6 畦" in receipt and "屋后 4 畦" in receipt
    after=g.state()
    assert sum(after["bag"][k] for k in ("tomato","carrot","cabbage","strawberry","maize"))==102
    assert sum(after["warehouse"]["fresh"].values())==102
    assert before["warehouse"]["stock"]==after["warehouse"]["stock"]
    for key in ("terrace","wheat","kept"):
        assert before[key]==after[key],key
    c("gear","rod")
    for n in [1,2,3]:upgrade("rod",n)
    c("spots");c("fish","dock")
    p.wait_for_selector('#fishing[data-phase="ready"]')
    assert "27%" in p.inner_text("#rodBudget")
    g.shot("gear-rod")
    g.raw("#strike")
    u("s.casts===1&&s.rodDay.dock===0")
    g.raw('[data-fish="exit"]')
    p.reload(wait_until="load");c("start");p.wait_for_selector("#world:visible")
    u("s.casts===1&&!s.rodDay.dock&&s.piers.dock===1&&Object.values(s.gear).every(n=>n===4)")
    print("三件工具逐级升级、邻畦优先、两地与原地切换、收菜加成、鱼竿减力和跨页面保存通过")


if __name__=="__main__":
    args=sys.argv[1:]
    width,height=map(int,args[1:3]) if len(args)>2 else (1366,768)
    with session(args[0] if args else "edge",width,height,"file" in args) as game:
        play(game)
