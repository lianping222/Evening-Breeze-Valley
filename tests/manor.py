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
    # 这份庄园档已有六畦小院和五十次收获，足以继续开出屋后四畦。
    g.fixture("s.role='boy';s.dog='金灿灿';s.harvests=50;s.yardPlots=6;s.coins=1350;s.minute=500;s.bag.wood=70;s.bag.perch=2;s.bag.tomato=3;s.bag.mint=1;s.bag.carrot=4;")
    assert g.state()["yardPlots"]==6 and g.state()["harvests"]==50
    g.shot("small")
    hud(g)
    click("menu");click("signs");until("s.wandering===true")
    assert not p.locator("#signs button:visible").count()
    click("menu");click("signs")
    g.move("village");hud(g)
    click("context");g.page("market-sell")
    click("tab","store");click("qty","3");click("buy","pork");until("s.bag.pork===3&&s.coins===1314")
    click("tab","build");g.page("market-build")
    for k in ["hive","well","greenhouse","roseGate","kennel","wheelbarrow","lantern","picnic"]:
        click("build",k)
        until("s.buildings.includes('"+k+"')")
    for i in range(3):
        click("decor",i);until(f"s.decor==={i+1}")
    click("tab","livestock");click("seePig");g.page("ranchUpgrade")
    click("ranchBuild","pig");until("s.sty===true&&s.place==='ranch'")
    click("ranchAdopt","pig");click("ranchBring","pig")
    until("Ranch.family(s,'pig').length===1&&!Ranch.pigCount(s)")
    click("pen","pig");click("feedBarn","pig");click("offer","carrot");click("pen","pig")
    click("dig");until("s.bag.mushroom===2&&!Ranch.pigCount(s)")
    g.shot("pig")
    g.move("meadow")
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
    g.tomorrow();until("s.day===2&&s.place==='cottage'&&!document.querySelector('#fade').className")
    click("friends");click("seePig");g.page("pen")
    assert p.locator('#panel [data-act=dig]').is_disabled()
    click("close")
    g.elapse(6*1440);until("s.day===8&&Farm.season(s.day)===1&&Farm.dayOfSeason(s.day)===1")
    assert len(g.state()["buildings"])==8 and g.state()["cleared"]==4 and g.state()["yardPlots"]==6
    # 按真实的成长天数和当日运气等到这只猪能挖到第一颗松露。
    days=p.evaluate("""()=>{const s=JSON.parse(localStorage.getItem(Farm.key));
      const a=Ranch.herd(s,'pig')[0];
      for(let d=0;d<90;d++)if(Farm.chance(s.day+d,a.id+177)<.25)return d;
      throw Error('这只猪没有可复现的松露样本');}""")
    if days:g.elapse(days*1440)
    click("friends");click("seePig");click("dig");until("s.bag.truffle===1&&!Ranch.pigCount(s)")
    g.shot("truffle")
    click("quotes");g.page("quotes");click("close")
    click("menu");click("change");click("role","girl")
    p.fill("#yourName","小满");click("confirm");until("s.name==='小满'&&s.dog==='金灿灿'&&s.role==='girl'")
    click("menu");click("home");p.wait_for_selector("#title:visible")
    click("start");p.wait_for_selector("#world:visible")
    assert g.state()["buildings"] and g.state()["bag"]["truffle"]==1
    hud(g)
    print("鱼类食谱、连做两道、小猪长大后找松露、入秋、价格表、切换人物和重进通过",flush=True)


if __name__=="__main__":
    args=sys.argv[1:]
    engine=args[0] if args else "edge"
    w,h=map(int,args[1:3]) if len(args)>2 else (1366,768)
    with session(engine,w,h,"file" in args,density=2 if w<800 else 1) as g:play(g)
    print("PASS",engine,w,h)
