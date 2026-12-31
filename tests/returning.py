"""真实画布按下、滑走和松手。手指抬起前不收菜，跨日回家不自动打开手记。"""
import sys
from browser import session


def play(g):
    p,c,u=g.p,g.click,g.until
    note=p.locator("#cropNote")

    def press():
        x,y=p.evaluate("""()=>{
            const [x,y,w,h]=Scene.position;
            return [(781-x)/w*innerWidth,(519-y)/h*innerHeight]
        }""")
        p.mouse.move(x,y)
        p.mouse.down()
        p.wait_for_selector("#cropNote:visible")
        box=note.bounding_box()
        assert box["x"]>=0 and box["x"]+box["width"]<=p.viewport_size["width"]
        return x,y

    yard="Farm.travel(s,'yard',798,739);s.wandering=true;"
    g.fixture(yard+"s.full=1;s.bag.wood=59;Warehouse.move(s,'wood','in',59);")
    x,y=press()
    assert "3 份" in note.inner_text() and "还差 2 格" in note.inner_text()
    g.shot("161-short")
    assert not g.state()["harvests"]
    p.mouse.move(x+35,y+4);p.mouse.up()
    p.wait_for_selector("#cropNote",state="hidden")
    assert g.state()["full"]==1 and not g.state()["harvests"]
    g.fixture(yard+"s.full=1;s.harvests=12;")
    press()
    assert "11 份" in note.inner_text() and "收后空 49 格" in note.inner_text()
    g.shot("161-ready",150)
    assert g.state()["harvests"]==12
    p.mouse.up()
    u("s.harvests===13&&!s.plots[0]&&Warehouse.fresh(s,'tomato')===11&&!s.full")
    assert "已入库" in note.inner_text()
    g.shot("161-stored",150)
    c("bag");assert not note.is_visible();c("close")
    print("按下预览、滑走取消、饱腹收益和实际仓位、松手入库通过",flush=True)

    g.fixture("s.stamp=Date.now()-3*Farm.dayMs;s.hens=2;s.chicks=[1];s.eggs=0")
    u("s.day===4&&s.hens===3&&s.eggs===8")
    text=p.locator("#notice").inner_text()
    assert not any(w in text for w in ("清单","件新鲜事","手记"))
    assert not p.locator("#modal").is_visible()
    g.shot("161-home",1000)
    g.elapse(.2)
    c("journal");c("homecoming");g.page("homecoming")
    assert "8 枚" in p.locator('[data-home="eggs"]').inner_text()
    assert g.state()["pet"]==0 and g.state()["eggs"]==8 and not g.state()["harvests"]
    c("close")
    print("三天后原地重开、问候不催领、短切后台保留清单，不替玩家增加互动或领取通过",flush=True)


if __name__=="__main__":
    engine,w,h=sys.argv[1:4]
    with session(engine,int(w),int(h),"file" in sys.argv) as g:play(g)
