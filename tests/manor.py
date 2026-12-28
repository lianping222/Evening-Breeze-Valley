"""手动建造、取货、搭窝、做饭、角色设置以及小屏幕菜单和镜头回归。"""
from browser import session
import sys


def hud(g):
    hits=g.p.evaluate("""()=>{
      const rect=b=>b.getBoundingClientRect(), buttons=[...document.querySelectorAll('#world button,.music')];
      return buttons.filter(b=>!b.disabled&&b.offsetWidth&&b.offsetHeight).map(b=>{
        const {x,y,width,height}=rect(b),top=document.elementFromPoint(x+width/2,y+height/2)?.closest('button');
        if(top===b)return null;
        return [b.dataset.id||b.dataset.act,top?.dataset?.id||top?.dataset?.act||'out'];
      }).filter(Boolean)
    }""")
    assert not hits, hits


def play(g):
    click,p,until=g.click,g.p,g.until
    g.fixture("s.role='boy';s.dog='金灿灿';s.coins=672;s.minute=500;s.bag.wood=36;s.bag.perch=2;s.bag.tomato=3;s.bag.mint=1;")
    g.shot("small")
    hud(g)
    click("menu");click("signs");until("s.wandering===true")
    assert not p.locator("#signs button:visible").count()
    click("menu");click("signs")
    g.move("village");hud(g)
    click("context");g.page("market-sell")
    click("tab","store");click("qty","3");click("buy","pork");until("s.bag.pork===3&&s.coins===636")
    click("tab","build");g.page("market-build")
    for k in ["hive","well","greenhouse","roseGate","kennel","wheelbarrow","lantern","picnic"]:
        click("build",k)
        until("s.buildings.includes('"+k+"')")
    for i in range(3):
        click("decor",i);until(f"s.decor==={i+1}")
    click("tab","livestock");click("seePig");g.page("pig")
    click("sty");until("s.sty===true&&s.place==='meadow'")
    click("context");click("seePig");click("toMarket","livestock");g.page("market-livestock")
    click("bringPig");until("s.pig===1")
    click("close")
    click("friends");click("seePig");click("dig")
    until("s.bag.mushroom===1&&s.dug===true")
    g.shot("pig")
    for i in range(4):
        click("context");click("clear");click("hoe");until(f"s.cleared==={i+1}")
    click("context");click("seeds");click("plant","cabbage");until("s.plots[6]?.id==='cabbage'")
    click("context");click("visitBuilt","hive");click("useBuilt","hive");until("s.bag.honey===1")
    click("context");click("visitBuilt","greenhouse");click("useBuilt","greenhouse")
    until("s.finds.includes('greenhouse')&&s.seedParcel")
    g.shot("farm")
    click("context");click("visitBuilt","well");click("useBuilt","well");until("s.plots[6]?.watered===true")
    click("places");g.page("places");click("visitBuilt","kennel");click("dog");g.page("dog")
    assert "金灿灿" in p.inner_text("#panel")
    click("close")
    print("批量采购、8 件家当、3 次装点、猪窝与采集、4 畦开荒、温室和水井通过",flush=True)
    g.move("wood");hud(g);click("places");g.page("places");click("close")
    g.move("brook");hud(g)
    g.move("cottage")
    click("context");click("recipe","braised");click("useFish","perch")
    for _ in range(3):click("cookStep")
    g.page("dishEnd");click("moreFood")
    click("recipe","chowder");click("useFish","perch")
    for _ in range(3):click("cookStep")
    g.page("dishEnd");g.shot("twoDishes")
    until("s.full===6&&s.meals===2&&s.bag.perch===0&&s.bag.tomato===2")
    click("close")
    click("weather");click("bed");click("sleep");until("s.day===2&&!document.querySelector('#fade').className")
    click("friends");click("seePig");click("dig");until("s.bag.truffle===1")
    g.shot("truffle")
    click("quotes");g.page("quotes");click("close")
    click("menu");click("change");click("role","girl")
    p.fill("#yourName","小满");click("confirm");until("s.name==='小满'&&s.dog==='金灿灿'&&s.role==='girl'")
    click("menu");click("home");p.wait_for_selector("#title:visible")
    click("start");p.wait_for_selector("#world:visible")
    assert g.state()["buildings"] and g.state()["bag"]["truffle"]==1
    hud(g)
    print("鱼类食谱、连做两道、雨天找松露、价格表、切换人物和重进通过",flush=True)


if __name__=="__main__":
    args=sys.argv[1:]
    engine=args[0] if args else "edge"
    w,h=map(int,args[1:3]) if len(args)>2 else (1366,768)
    with session(engine,w,h,"file" in args,density=2 if w<800 else 1) as g:play(g)
    print("PASS",engine,w,h)
