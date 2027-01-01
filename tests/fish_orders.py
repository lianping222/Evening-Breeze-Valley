"""三个钓位快钓、主动按单钓与手动交单。在隔离页面里只固定每竿的随机输入。"""
import sys

from angling import fish, forecast_catch, open_rod, phase
from browser import session


def result(g, stage="land"):
    phase(g, stage)
    g.fit()
    g.p.wait_for_timeout(450)


def play(g):
    p=g.p
    for spot,bait,goal,place in [("dock","corn","carp","brook"),("bridge","lure","pike","brook"),("pool","fly","trout","wood")]:
        g.fixture(f"s.place='{place}';s.visited.push(s.place);s.x=741;s.y=667;")
        open_rod(g,spot,bait)
        forecast_catch(g,goal)
        assert p.locator("#fishOrder").is_hidden()
        assert p.locator("#quickCast").is_visible() and p.locator("#strike").is_visible()
        assert p.evaluate("""()=>{const el=document.querySelector('#quickCast'),r=el.getBoundingClientRect();
            return document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)===el}""")
        fish(g,"quick");result(g)
        g.until(f"s.casts===1&&s.fishCount===1&&s.bag.{goal}===1&&s.rodDay.{spot}===1")
        fish(g,"quickAgain");result(g)
        g.until(f"s.casts===2&&s.bag.{goal}===2&&s.rodDay.{spot}===2")
        fish(g,"release");phase(g,"ready")
        g.until(f"s.casts===2&&s.bag.{goal}===1&&s.rodDay.{spot}===1")
        fish(g,"exit")
        print(spot,"快钓、再快钓一竿、放流退回名额通过",flush=True)

    g.fixture("Farm.advance(s,7*1440);s.minute=1320;")
    g.click("journal");g.click("daily");g.click("orderPreview","1");g.page("orderPreview")
    assert "桥下回湾 · 亮片 · 深水" in p.inner_text("#panel")
    g.click("fishDaily");phase(g,"ready")
    assert "金背鲟" in p.inner_text("#fishOrder") and "亮片" in p.inner_text("#bait")
    g.shot("order-guide")
    p.evaluate("""()=>{
      const Base=Angling.Cast;
      Angling.Cast=class extends Base {
        constructor(s,spot,bait,x,y,random,ref){
          const vals=[.9,.01,.5,.5,.5];
          super(s,spot,bait,x,y,()=>vals.shift()??.5,ref);
          if(spot!=='bridge'||bait!=='lure'||this.depth<=.67)throw Error('鱼单没有使用推荐落点');
        }
      };
    }""")
    for i in range(8):
        fish(g,"quickAgain" if i else "quick");result(g,"land" if i==7 else "miss")
        g.until(f"s.casts==={i+1}&&!s.requests.last[1]&&s.bait==='worm'")
        if i==6:assert "最多 1 竿" in p.inner_text("#fishResult")
    g.shot("order-land")
    g.until("s.bag.sturgeon===1&&s.fishCount===1&&!s.requests.last[1]")
    fish(g,"release");phase(g,"ready")
    g.until("!s.bag.sturgeon&&s.released===1&&!s.requests.last[1]")
    assert "可以交单" in p.inner_text("#fishOrder")
    fish(g,"bait");g.page("orderPreview");g.click("deliverDaily");g.page("daily")
    g.until("s.requests.last[1]===8&&s.requests.counts[1]===1&&s.ranch.stock.beam===5")
    assert p.locator('[data-act="orderPreview"][data-id="1"]').is_disabled()
    print("按单选位、选饵、落点、第八竿鱼讯、主动放流和手动交观察单通过",flush=True)

    g.fixture("s.bag.carp=1;s.kept.carp=1;s.warehouse.stock.carp=2;")
    g.click("journal");g.click("daily");g.click("orderPreview","0");g.page("orderPreview")
    assert "已预留 1 份" in p.inner_text("#panel")
    g.click("warehousePick","fish:carp");g.page("warehousePick");g.click("close")
    g.click("journal");g.click("daily");g.click("orderPreview","0");g.click("fishDaily");phase(g,"ready")
    forecast_catch(g,"carp")
    fish(g,"quick");result(g)
    fish(g,"order");g.page("orderPreview");g.click("deliverDaily")
    g.until("s.bag.carp===1&&s.kept.carp===1&&s.warehouse.stock.carp===2&&s.requests.last[0]===1")
    g.click("orderPreview","1");g.click("fishDaily");phase(g,"ready")
    g.elapse(1440)
    p.wait_for_selector("#fishOrder",state="hidden")
    assert "换饵" in p.inner_text("#bait")
    g.until("s.day===2&&!s.requests.last[1]")
    print("预留和保管提示、回到原单再交鱼、午夜撤销按单模式通过",flush=True)


if __name__=="__main__":
    args=sys.argv[1:]
    with session(args[0],int(args[1]),int(args[2]),"file" in args) as game:
        play(game)
