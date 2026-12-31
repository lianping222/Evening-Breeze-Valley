"""分开验证刚进游戏、后台恢复和关闭再进的清单。用隔离页的测试时钟模拟离开。"""
from browser import session
import sys


def play(g):
    p,c,u=g.p,g.click,g.until
    def show(origin="journal"):
        c(origin);c("homecoming")
        g.page("homecoming")
    def rows():
        return p.locator("#panel [data-home]").evaluate_all("all=>all.map(n=>n.dataset.home)")
    def item(key):
        g.raw(f'#panel [data-home="{key}"] button:visible')

    g.start()
    show()
    assert "eggs" in rows() and "plot-0" in rows()
    assert not p.locator('[data-act=homecoming][data-id=then]').count()
    c("close")
    # 以前熟透的番茄不会在新增页再记一遍。
    g.elapse(50)
    u("Farm.ripe(s.plots[2])")
    show("weather")
    assert rows()==["plot-2"],rows()
    item("plot-2");u("s.place==='yard'&&!s.bag.carrot")
    show()
    assert "plot-2" in rows() and "plot-0" in rows()
    c("close")
    # 新存档离开三个谷中日，两只母鸡每天两枚。小鸡长大后再下两枚。
    g.fixture("s.stamp=Date.now()-3*Farm.dayMs;s.hens=2;s.chicks=[1];s.eggs=0;")
    u("s.day===4&&s.eggs===8&&s.hens===3")
    before=g.state()
    show()
    assert "chicks" in rows() and "eggs" in rows()
    g.shot("homecoming")
    assert "8 枚" in p.locator('[data-home="eggs"]').inner_text()
    item("eggs");g.page("pen")
    assert p.locator('#panel h2').inner_text()=="鸡舍" and g.state()["place"]=="ranch"
    assert g.state()["bag"]==before["bag"] and g.state()["eggs"]==8
    c("collect");u("s.bag.egg===8&&!s.eggs")
    show()
    assert "eggs" not in rows()
    c("homecoming","then")
    assert "eggs" in rows()
    c("homecoming","now")
    assert "eggs" not in rows()
    assert "homecoming" not in g.state()
    c("close");c("menu");c("home");p.wait_for_selector("#title:visible")
    c("start");p.wait_for_selector("#world:visible")
    show()
    assert not p.locator('[data-act=homecoming][data-id=then]').count()
    assert g.state()["bag"]["egg"]==8
    print("当前可收、后台恢复、入场新增、原地领取、已领不重发、返回封面清除回顾通过")


if __name__=="__main__":
    args=sys.argv[1:]
    engine=args[0] if args else "edge"
    w,h=map(int,args[1:3]) if len(args)>2 else (1366,768)
    with session(engine,w,h,"file" in args) as g:play(g)
