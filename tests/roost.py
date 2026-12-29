"""牧场里的新旧两群鸡共同回窝。实测点小鸡、夜间添食、捡蛋和隔夜积攒。"""
from browser import session
import sys


def play(g):
    p,click,until=g.p,g.click,g.until
    g.fixture("""Farm.travel(s,'ranch',192,730);s.hens=3;s.chicks=[2,3];s.sty=true;s.pig=3;
        Ranch.upgrade(s,'hen');Ranch.adopt(s,'hen','豆豆');""")
    # 每一帧记录实际绘制的动物，观察自然过渡，保留原画布和所有操作。
    p.evaluate("""()=>{
      const draw=Actors.draw,frame=Scene.draw;
      window.yardCounts={};window.roostRun=[];window.chicks=[];
      Actors.draw=(g,k,...args)=>{
        if(g.canvas.id==='yard'&&g.globalAlpha>.01){
          window.yardCounts[k]=(window.yardCounts[k]||0)+1;
          if(k==='chick')chicks.push([args[0],args[1]-.4*args[2]]);
        }
        return draw(g,k,...args);
      };
      Scene.draw=()=>{
        window.yardCounts={};window.chicks=[];frame();
        const n=(yardCounts.hen||0)+(yardCounts.chick||0);
        if(n!==roostRun.at(-1))roostRun.push(n);
      };
      window.visibleChick=()=>{
        const [l,t,w,h]=Scene.position;
        return chicks.find(([x,y])=>Scene.pick(x,y)[0]==='herd'&&
          document.elementFromPoint((x-l)*innerWidth/w,(y-t)*innerHeight/h)?.id==='yard')
      };
    }""")
    p.wait_for_function("yardCounts.hen===3&&yardCounts.chick===3&&!!visibleChick()")
    g.shot("poultry",350)
    g.tap(*p.evaluate("visibleChick()"));g.page("herd")
    assert "小鸡" in p.inner_text("#panel")
    click("pen","hen");g.page("pen");click("feedBarn","hen");g.page("feedBarn")
    click("feed");click("close")
    until("Ranch.eggCount(s)===6&&s.fed")
    g.shot("grains",670)
    p.evaluate("window.roostRun=[6]")
    g.elapse(855)
    until("Farm.roosting(s)&&s.place==='ranch'")
    p.wait_for_function("roostRun.includes(5)",timeout=12000)
    g.shot("roosting",230)
    p.wait_for_function("roostRun.at(-1)===0",timeout=40000)
    assert p.evaluate("roostRun")==[6,5,4,3,2,1,0],p.evaluate("roostRun")
    g.shot("coop-night",200)
    click("friends");click("seeCoop")
    g.page("pen")
    click("trough","hen");g.page("trough");click("saveMeal","grain")
    until("s.granary.hen.length===1")
    click("backMeal","hen");click("coop");click("collect")
    until("s.bag.egg===6&&!Ranch.eggCount(s)&&!s.granary.hen.length")
    click("friends");click("seePig");g.page("pen")
    click("dig");until("s.dug&&s.bag.truffle===1")
    assert not p.evaluate("!!yardCounts.pig")
    g.shot("pig-Asleep",350)
    g.tomorrow();until("s.day===2&&s.place==='ranch'&&Ranch.eggCount(s)===3")
    p.wait_for_function("yardCounts.hen===3&&yardCounts.chick===3&&yardCounts.pig===1")
    g.tomorrow()
    until("s.day===3&&s.hens===4&&Ranch.eggCount(s)===7")
    p.wait_for_function("yardCounts.hen===5&&yardCounts.chick===1")
    click("context");click("ranchRound");click("collect")
    until("s.bag.egg===13&&Ranch.eggCount(s)===0&&s.ranch.animals[0].first===3")
    g.move("yard")
    assert p.evaluate("!yardCounts.hen&&!yardCounts.chick")
    g.move("meadow")
    assert p.evaluate("!yardCounts.pig")
    g.fixture("Farm.travel(s,'ranch',192,618);s.minute=210;s.day=18;s.weather='rain';s.hens=2;s.chicks=[2];")
    until("Farm.snow(s)&&Farm.dayOfSeason(s.day)===3")
    click("friends");click("seeCoop");click("feedBarn","hen");click("feed");g.page("feedBarn")
    until("s.eggs===5&&s.fed")
    click("pen","hen");click("collect");until("s.bag.egg===5")
    print("牧场两群鸡逐只回窝、夜里储粮捡蛋和寻松露、清晨出窝、跨日成长与雪夜添粮通过",flush=True)


if __name__=="__main__":
    args=sys.argv[1:]
    engine=args[0] if args else "edge"
    w,h=map(int,args[1:3]) if len(args)>2 else (1366,768)
    with session(engine,w,h,"file" in args) as g:play(g)
    print("PASS",engine,w,h)
