"""在独立存档里从订单找缺料和图纸，检查跳转不扣材料、领货后需亲自交单。"""
import sys
from browser import session


def play(g):
    p,c,u=g.p,g.click,g.until
    def button(act,key):
        return p.locator(f'#panel button[data-act="{act}"][data-id="{key}"]')

    g.start()
    assert p.locator("#quickWorkshop").inner_text().strip()=="工坊"
    c("quickWorkshop");g.page("workshop")
    assert p.evaluate("Countryside.street")
    c("close");c("quickWorkshop");g.page("orderBoard")
    c("orderList","vera");g.page("orderList")
    assert "差 3" in button("shopFind","order:eggs:egg").inner_text()
    g.shot("162-missing")
    c("shopFind","order:eggs:egg");g.page("shopFind")
    c("pen","hen");g.page("pen")
    assert g.state()["eggs"]==3
    c("collect");u("s.bag.egg===3&&!s.eggs")
    p.wait_for_selector("#modal",state="hidden")
    c("quickWorkshop");g.page("workshop")
    c("orderBoard");c("orderList","vera");g.page("orderList")
    assert not button("shopFind","order:eggs:egg").count()
    assert button("fillOrder","eggs").is_enabled()
    assert not g.state()["workshop"]["delivered"]["eggs"]
    c("fillOrder","eggs");c("orderList","vera")
    assert button("fillOrder","eggs").is_disabled()
    g.tomorrow();g.page("orderList")
    assert button("shopFind","order:eggs:egg").is_visible()
    print("工坊直达、街上打开订单、缺蛋去鸡舍、交货和跨日刷新通过",flush=True)

    g.fixture("""s.coins=300;s.bag.wood=20;s.ranch.stock.stone=12;s.ranch.stock.brick=16;
      s.bag.flour=5;s.bag.egg=2;s.bag.strawberry=3;s.bag.milk=4;
      Farm.reserve(s,'milk',2);Warehouse.move(s,'milk','in',2);Ledger.observe(s);""")
    c("journal");c("daily");c("orderPreview","2")
    c("shopRecipe","shortcake");g.page("shopfront")
    assert "先建好" in p.inner_text("#panel") and g.state()["coins"]==300
    c("shopBuild","patisserie");g.page("shopfront")
    assert p.locator(".requested [data-act=makeBatch]").get_attribute("data-id")=="shortcake"
    c("shopFind","recipe:shortcake:milk");g.page("shopFind")
    assert "还差 2 份" in p.inner_text("#panel") and "保管区" in p.inner_text("#panel")
    assert button("bag","").is_visible()
    c("warehousePick","all:milk");g.page("warehousePick")
    assert g.state()["warehouse"]["stock"]["milk"]==2 and g.state()["kept"]["milk"]==2
    c("warehouseQty","all:milk:out");c("warehouseMove","all:milk:out")
    c("close");c("journal");c("daily");c("orderPreview","2");c("shopRecipe","shortcake")
    c("makeBatch","shortcake");c("close");g.elapse(122)
    c("context");c("shopfront","patisserie");c("takeBatch","patisserie")
    u("s.workshop.stock.shortcake===1&&s.kept.milk===2&&!s.requests.counts[2]")
    print("蛋糕配方、缺料指引、保管和预留分开、手动领取不自动交货通过",flush=True)

    c("workshop");c("orderBoard")
    c("orderList","otto");c("shopFind","order:curtains:cloth");g.page("shopFind")
    c("shopRecipe","cloth");g.page("shopfront");c("shopFind","build:loom:wool")
    assert "薰衣草" in p.inner_text("#panel")
    c("terraceStore");g.page("terraceStore")
    print("订单缺布、织布坊缺毛、山顶小摊指路通过",flush=True)


if __name__=="__main__":
    engine,w,h=sys.argv[1:4]
    with session(engine,int(w),int(h)) as g:play(g)
