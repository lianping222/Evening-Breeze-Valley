"""看着鸡群从院子走回鸡舍，点小鸡、捡蛋，检查夜间照料与第二天。"""
from browser import session
import sys


def play(g):
    p,click,until=g.p,g.click,g.until
    g.fixture("s.place='yard';s.x=1180;s.y=611;s.hens=3;s.chicks=[2,3];s.sty=true;s.pig=3;")
    g.shot("poultry",350)
    assert p.evaluate("Scene.pick(1355,535)[0]")== "coop"
    g.tap(1355,535)
    g.page("coop")
    assert "鸡舍里的早晨" in p.inner_text("#panel")
    click("feed");click("close")
    until("s.eggs===6&&s.fed")
    g.shot("grains",670)
    # 每一帧记录实际绘制的动物，观察自然过渡，保留原画布和所有操作。
    p.evaluate("""()=>{
      const draw=Actors.draw,frame=Scene.draw;
      window.yardCounts={};window.roostRun=[];
      Actors.draw=(g,k,...args)=>{
        window.yardCounts[k]=(window.yardCounts[k]||0)+1;
        return draw(g,k,...args);
      };
      Scene.draw=()=>{
        window.yardCounts={};frame();
        const n=(yardCounts.hen||0)+(yardCounts.chick||0);
        if(n!==roostRun.at(-1))roostRun.push(n);
      };
    }""")
    p.wait_for_function("roostRun[0]===5")
    click("weather");click("waitUntil","1245")
    p.wait_for_function("roostRun.includes(4)",timeout=12000)
    g.shot("roosting",230)
    p.wait_for_function("roostRun.at(-1)===0",timeout=40000)
    assert p.evaluate("roostRun")==[5,4,3,2,1,0],p.evaluate("roostRun")
    g.shot("coop-night",200)
    click("friends");click("seeCoop")
    g.page("coop")
    assert "轻轻推开鸡舍的门" in p.inner_text("#panel")
    click("collect");until("s.bag.egg===6&&!s.eggs")
    click("friends");click("seePig");g.page("pig")
    assert "翻翻松土" in p.inner_text("#panel")
    click("dig");until("s.dug&&s.bag.truffle===1")
    assert not p.evaluate("!!yardCounts.pig")
    g.shot("pig-Asleep",350)
    click("weather");click("bed");click("sleep");until("s.day===2")
    p.wait_for_function("!document.querySelector('#fade').className")
    g.move("yard")
    p.wait_for_function("yardCounts.hen===3&&yardCounts.chick===2")
    g.move("meadow")
    p.wait_for_function("yardCounts.pig===1")
    g.fixture("s.place='yard';s.minute=210;s.day=27;s.weather='rain';s.hens=2;s.chicks=[2];")
    click("friends");click("seeCoop");click("feed");g.page("coop")
    until("s.eggs===5&&s.fed")
    click("collect");until("s.bag.egg===5")
    print("点小鸡、撒谷粒、逐只回窝、夜里捡蛋和寻松露、清晨出窝与雪夜添粮通过",flush=True)


if __name__=="__main__":
    args=sys.argv[1:]
    engine=args[0] if args else "edge"
    w,h=map(int,args[1:3]) if len(args)>2 else (1366,768)
    with session(engine,w,h,"file" in args) as g:play(g)
    print("PASS",engine,w,h)
