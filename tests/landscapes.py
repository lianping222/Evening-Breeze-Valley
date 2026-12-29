"""用于检查季节、衣着、取景、缩放、可点区域及视觉留档。"""
import sys
from browser import session

def view(g, label):
    g.click("view");g.shot(label, 1650);g.click("leaveView")

def prepared(day, minute, wet=False):
    return f"""s.day={day};s.minute={minute};s.yardPlots=6;s.weather='{"rain" if wet else "sun"}';
       s.coins=148;s.bag.tomato=3;s.bag.egg=2;s.seeds.carrot=4;s.bag.carrot=4;
       s.hens=3;s.chicks=[2,3];s.sty=true;s.pig=3;s.decor=3;s.cleared=3;
       s.buildings=Hearth.ids.slice();s.flags.push('bridgeLights');
       s.plots=['tomato','strawberry','carrot','cabbage','tomato','strawberry','strawberry','carrot','cabbage',null]
       .map((id,i)=>id?{{id,age:i===7?30:Farm.data[id].time,watered:true}}:null);
       s.harvests=18;s.sold=22;s.visited=Farm.places.filter(k=>!['throne','kingdom'].includes(k));s.lettersRead=['welcome','rain','hammer','fair'];"""

def play(g):
    p,click,until=g.p,g.click,g.until
    g.shot("cover",750)
    # 条件相同，仅季节、天气和时辰不同。
    for day,minute,wet,name in [(1,1052,False,"summer"),(14,785,False,"autumn"),
                                (18,519,True,"winter"),(24,675,False,"spring")]:
        g.fixture(prepared(day,minute,wet))
        g.shot(name+"-inside",560)
        g.move("yard")
        g.shot(name+"-yard",1300)
        if day==1:
            click("places");click("way","sit-")
            p.wait_for_selector(".back:visible")
            g.shot("sit-sunset",2600)
            click("leaveView")
            click("map");g.shot("map");g.fit();click("close")
        if not g.touch:
            p.mouse.move(410,405);p.mouse.wheel(0,-900);p.wait_for_timeout(250)
            assert p.evaluate("Scene.zoom>1.9")
            p.mouse.down();p.mouse.move(245,335,steps=12);p.mouse.up()
            g.shot(name+"-near",300)
            p.mouse.wheel(0,1250);p.wait_for_timeout(250)
            assert p.evaluate("Scene.zoom===1")
            p.keyboard.down("KeyD");p.wait_for_timeout(500);p.keyboard.up("KeyD")
        g.move("meadow")
        g.shot(name+"-meadow",460)
        g.move("wood")
        g.shot(name+"-forest",590)
        g.move("garden")
        g.shot(name+"-garden",590)
        for site in ("terrace","wheat","ranch","lake","works"):
            g.move(site);g.shot(name+"-"+site)
            assert p.evaluate("""()=>{
              const s=JSON.parse(localStorage.getItem(Farm.key)),i=Air.imageFor(s);
              return i.complete&&i.naturalWidth>1400&&i.src.endsWith(s.place+['','-autumn','-winter','-spring'][Farm.season(s.day)]+'.webp');
            }""")
        g.move("village")
        g.shot(name+"-square",640)
        g.move("brook")
        g.shot(name+"-stream",530)
        assert p.evaluate("()=>{const s=JSON.parse(localStorage.getItem(Farm.key));return Farm.validate(s).day===s.day}")
        if day==18:
            g.elapse(1246-g.state()["minute"])
            g.move("yard");view(g,"snowNight")
        print(f"{name} 十二个地点、角色、建筑、动物与天气通过",flush=True)
    g.fixture(prepared(3,610,True)+"s.role='boy';s.outing=3;")
    g.move("brook");g.shot("rain-coat")
    g.move("yard");g.shot("rain-boy",1250)
    click("weather");g.raw("summary:visible");click("sky","sun")
    until("s.weather==='sun'")
    g.elapse(1246-g.state()["minute"])
    g.move("brook");view(g,"clear-lights")
    if g.touch:
        p.set_viewport_size({"width":p.viewport_size["height"],"height":p.viewport_size["width"]})
        g.shot("rotate",650)
        click("map");g.fit();click("travel","yard");until("s.place==='yard'")
        g.shot("rotate-back",650)
    print("换天气、赴约、夜色和操作通过",flush=True)


if __name__=="__main__":
    args=sys.argv[1:]
    engine=args[0] if args else "edge"
    w,h=map(int,args[1:3]) if len(args)>2 else (1366,768)
    with session(engine,w,h,"file" in args) as g:play(g)
    print("PASS",engine,w,h)
