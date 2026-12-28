"""在真实画布上观漂、提竿、收放线、放流、留鱼，校验钓获不会重复入账。"""
from browser import session
import sys


def forecast_catch(g, goal="sunfish", odd="", sink=True):
    """只固定本测试页当竿的随机输入，走原游戏的抽选、动作、计时、结算。"""
    g.p.evaluate("""([goal,odd,sink])=>{
      const A=Angling,Base=A.Cast.base||A.Cast;
      A.Cast=class extends Base {
        static base=Base;
        constructor(s,spot,bait,x,y){
          const w=A.weights(s,spot,bait,(805-y)/470);
          const i=Farm.fish.indexOf(goal),sum=a=>a.reduce((u,v)=>u+v,0);
          if(!odd&&!(w[i]>0))throw Error('现在钓不到 '+goal);
          const roll=(sum(w.slice(0,i))+.5*w[i])/sum(w);
          const vals=odd?[.166,({boot:.5,letter:.9,shell:.05})[odd],.5,.14]:
            [.62,roll,.54,.5,.5,sink?.5:.08,.07,.75];
          super(s,spot,bait,x,y,()=>vals.shift()??.5);
        }
      };
    }""", [goal, odd, sink])


def phase(g, name, timeout=18000):
    g.p.wait_for_selector('#fishing[data-phase="%s"]:visible' % name, timeout=timeout)


def fish(g, action):
    g.raw('button[data-fish="%s"]:visible' % action)


def open_rod(g, spot="dock", bait="corn"):
    g.click("context")
    g.page("spots")
    g.click("fish", spot)
    phase(g,"ready")
    if bait:
        fish(g,"bait")
        g.fit()
        g.raw('button[data-bait="%s"]' % bait)
        g.until("s.bait==='%s'" % bait)


def land(g, shot=False, finger=None):
    p = g.p
    phase(g,"bite")
    center=p.locator("#strike").bounding_box()
    x,y=(center["x"]+.5*center["width"],center["y"]+.5*center["height"])
    if finger:
        def down():
            finger.send("Input.dispatchTouchEvent",{"type":"touchStart","touchPoints":[{"x":x,"y":y,"id":1}]})
        def up():
            finger.send("Input.dispatchTouchEvent",{"type":"touchEnd","touchPoints":[]})
    elif g.touch:
        p.touchscreen.tap(x,y)
        def down():p.keyboard.down("Space")
        def up():p.keyboard.up("Space")
    else:
        p.mouse.move(x,y)
        def down():p.mouse.down()
        def up():p.mouse.up()
    down()
    phase(g,"fight",2200)
    if shot:g.shot("pull",100)
    checks=[]
    for k in range(24):
        p.wait_for_function("""cmp=>{
            const stage=document.querySelector('#fishing').dataset.phase;
            const t=parseFloat(document.querySelector('.tension i').style.left);
            return stage!=='fight'||(cmp?t>58:t<28)
        }""",arg=k%2==0)
        data=p.locator("#fishing").get_attribute("data-phase")
        checks.append(data)
        if k%2==0:up()
        if data=="land":break
        assert data=="fight",checks
        if k%2:down()
    assert "land" in checks,checks
    g.fit()
    if shot:g.shot("land")
    p.wait_for_timeout(450)


def play(g):
    p=g.p
    g.fixture("s.place='brook';s.x=853;s.y=658;s.minute=1060;s.visited.push('brook');")
    open_rod(g)
    fish(g,"help");g.page("fishHelp");g.click("close")
    forecast_catch(g)
    # 一竿太早，一竿太晚。鱼篓始终是空的。
    g.raw("#strike")
    phase(g,"drift")
    g.raw("#strike")
    phase(g,"miss")
    assert "收得早了" in p.inner_text("#fishResult")
    p.wait_for_timeout(470)
    fish(g,"help");g.click("floatMode","watch");g.click("close")
    g.until("s.flags.includes('watchFloat')")
    fish(g,"again")
    phase(g,"drift")
    g.shot("float",1250)
    phase(g,"bite")
    assert p.locator("#floatHint").is_hidden() and p.inner_text("#strike")=="提竿"
    phase(g,"miss")
    assert "鱼吐钩了" in p.inner_text("#fishResult")
    g.until("s.fishCount===0&&s.casts===2&&s.escapes===1")
    p.wait_for_timeout(470)
    fish(g,"spot")
    fish(g,"help");g.click("floatMode","guide");g.click("close")
    g.until("!s.flags.includes('watchFloat')")
    print("提前收竿、没赶上咬口均空手",flush=True)
    # 点水面选择落点，提竿后读画面上显示的线张力控制收放。
    g.raw("#pond")
    land(g,True)
    g.until("s.fishCount===1&&s.bag.sunfish===1&&s.fishBest.sunfish>0")
    fish(g,"release")
    phase(g,"ready")
    g.until("s.released===1&&s.bag.sunfish===0&&!s.fishingBook[0].kept")
    fish(g,"book");g.page("fishBook-fish")
    g.click("fishTab","records");g.page("fishBook-records")
    assert "放流" in p.inner_text("#panel")
    g.click("close")
    print("看漂、提竿、收放线、晚霞鱼放流和鱼册通过",flush=True)
    # 另一处水域，换饵。留一尾大鱼，检查上岸时只入账一次。
    fish(g,"exit")
    open_rod(g,"bridge","lure")
    forecast_catch(g,"pike",sink=False)
    p.keyboard.press("Space")
    phase(g,"drift")
    land(g)
    fish(g,"exit")
    g.until("s.fishCount===2&&s.bag.pike===1&&s.fishingBook.length===2")
    print("换饵、换钓位、横走漂、大鱼入篓一次通过",flush=True)
    if not g.touch:
        g.move("wood")
        open_rod(g,"pool","fly")
        forecast_catch(g,odd="letter")
        g.raw("#strike")
        land(g)
        assert "漂流瓶" in p.inner_text("#fishResult")
        g.until("s.flags.includes('bottle')&&s.fishCount===2")
        fish(g,"exit")
        print("松影潭遇到漂流瓶通过",flush=True)


if __name__=="__main__":
    args=sys.argv[1:]
    engine=args[0] if args else "edge"
    w,h=map(int,args[1:3]) if len(args)>2 else (1366,768)
    with session(engine,w,h,"file" in args) as g:play(g)
    print("PASS",engine,w,h)
