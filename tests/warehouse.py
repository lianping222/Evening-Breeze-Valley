"""用隔离存档验证老木箱、城堡粮仓、按份数存取、预留和自动整理。"""
import sys
from browser import session


def play(g):
    p,c,u=g.p,g.click,g.until

    def enter():
        c("bag");g.page("bag");c("warehouse");g.page("warehouse")

    def reopen():
        p.reload(wait_until="load");c("start")
        p.wait_for_selector("#world:visible");p.wait_for_selector("#modal",state="hidden")
        enter()

    g.start();enter()
    c("warehouseGroup","seeds");g.page("warehouseGroup")
    c("warehousePick","seeds:seed-maize");g.page("warehousePick")
    p.fill("#storeCount","3")
    assert p.locator('#panel [data-act="warehouseMove"][data-id$=":in"]').is_disabled()
    c("warehouseQty","seeds:seed-maize:in");assert p.input_value("#storeCount")=="2"
    c("warehouseMove","seeds:seed-maize:in");u("s.seeds.maize===0&&s.warehouse.stock['seed-maize']===2")
    c("warehouseBulk","seeds:out");u("s.seeds.maize===2&&!Warehouse.used(s)")
    g.fixture("""s.bag.tomato=48;Farm.reserve(s,'tomato',5);s.workshop.stock.cheese=3;
      s.terrace.seeds.lotus=2;Farm.setAside(s,'hen','grain');""")
    enter();c("warehouseAuto");g.page("warehouseAuto");c("warehouseMode","20")
    u("s.warehouse.stock.tomato===23&&s.bag.tomato===25&&s.kept.tomato===5")
    c("warehouse");c("warehouseGroup","bag");c("warehousePick","bag:tomato")
    p.fill("#storeCount","5");c("warehouseMove","bag:tomato:out")
    u("s.warehouse.stock.tomato===18&&s.bag.tomato===30")
    reopen();u("s.warehouse.stock.tomato===18&&s.bag.tomato===30")
    g.shot("warehouse-first")
    c("warehouseGroup","all");g.page("warehouseGroup");c("warehouseBulk","all:in")
    u("s.bag.tomato===5&&s.kept.tomato===5&&s.granary.hen.length===1&&Warehouse.used(s)===60")
    c("warehouse");c("warehouseAuto");c("warehouseMode","0");c("warehouse")
    c("warehouseGroup","all");c("warehouseBulk","all:out")
    u("s.bag.tomato===48&&s.kept.tomato===5&&s.workshop.stock.cheese===3&&s.terrace.seeds.lotus===2")
    print("菜籽、梯田种子、工坊成品、按份数存取、留菜与食槽、满仓和取出后重开通过",flush=True)

    g.fixture("""Farm.travel(s,'ranch',799,640);s.bag.wood=200;s.coins=5000;
      for(const k of Ranch.resources)s.ranch.stock[k]=200;""")
    enter()
    for i in (2,3,4):
        c("warehousePlan");g.page("warehousePlan");c("warehouseBuild");g.page("warehouseBuilt")
        u(f"s.warehouse.level==={i}");c("warehouse")
    c("warehousePlan");g.page("warehousePlan");g.shot("warehouse-plan")
    assert p.locator('#panel [data-act="warehouseBuild"]').is_disabled()
    c("castlePlan","hall");g.page("castlePlan");c("castleChoose","hall");c("castleSet","hall-2")
    u("s.ranch.slots[2]==='hall'");c("close");enter();c("warehousePlan");c("warehouseBuild")
    u("s.warehouse.level===5&&Warehouse.capacity(s)===12000")
    c("warehouse");c("warehouseGroup","materials");c("warehouseBulk","materials:in")
    u("Warehouse.used(s)>200&&!s.bag.wood")
    reopen();u("s.warehouse.level===5&&Warehouse.used(s)>200");g.shot("warehouse-vault")
    print("前四级、缺主楼阻止升级、建主楼、城堡粮仓、建材保护和存档重开通过",flush=True)


if __name__=="__main__":
    args=sys.argv[1:]
    width,height=map(int,args[1:3]) if len(args)>2 else (1366,768)
    with session(args[0] if args else "edge",width,height,"file" in args) as game:
        play(game)
