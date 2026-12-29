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
    assert "可带走 5 / 5 条" in p.inner_text("#rodBudget")
    assert g.state()["rodDay"] == {"dock":0,"bridge":0,"pool":0}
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
    g.until("s.fishCount===1&&s.bag.sunfish===1&&s.fishBest.sunfish>0&&s.rodDay.dock===1")
    fish(g,"release")
    phase(g,"ready")
    g.until("s.released===1&&s.bag.sunfish===0&&!s.fishingBook[0].kept&&!s.rodDay.dock")
    fish(g,"book");g.page("fishBook-fish")
    assert "1 / 16" in p.inner_text("#panel")
    g.click("fishTab","records");g.page("fishBook-records")
    assert "放流" in p.inner_text("#panel")
    g.click("close")
    print("看漂、提竿、收放线、晚霞鱼放流和鱼册通过",flush=True)
    # 换饵、没钓到、放流、第四竿飞行中退出都不占名额，第六竿依然能抛。
    g.raw("#strike")
    g.until("s.casts===4&&!s.rodDay.dock")
    fish(g,"exit")
    p.reload(wait_until="load")
    g.click("start")
    p.wait_for_selector("#world:visible")
    open_rod(g)
    assert "可带走 5 / 5 条" in p.inner_text("#rodBudget")
    g.raw("#strike");phase(g,"drift");g.raw("#strike");phase(g,"miss")
    g.until("!s.rodDay.dock&&s.casts===5")
    assert p.locator('[data-fish="again"]').is_visible()
    p.keyboard.press("Space")
    phase(g,"drift");g.until("s.casts===6&&!s.rodDay.dock")
    fish(g,"exit")
    print("空竿、放流、中断读档均不占名额，继续抛竿通过",flush=True)
    # 另一处水域，换饵。留一尾大鱼，检查上岸时只入账一次。
    open_rod(g,"bridge","lure")
    assert "可带走 5 / 5 条" in p.inner_text("#rodBudget")
    forecast_catch(g,"pike",sink=False)
    p.keyboard.press("Space")
    phase(g,"drift")
    land(g)
    fish(g,"exit")
    g.until("s.fishCount===2&&s.bag.pike===1&&s.fishingBook.length===2&&s.rodDay.bridge===1")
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
    # 用已有十五种鱼的档案固定最后一竿鱼讯，提竿和收线用网页实际手势。
    g.fixture("""s.place='brook';s.visited.push('brook');s.x=741;s.y=667;s.minute=1280;
        for(const id of Farm.fish.slice(0,15))s.fishBest[id]=Angling.species[id][0];
        s.fishCount=s.casts=15;""")
    coins=g.state()["coins"]
    open_rod(g,"bridge","lure")
    forecast_catch(g,"sturgeon")
    g.raw("#pond")
    land(g)
    assert "金背鲟" in p.inner_text("#fishResult") and "金钩徽章" in p.inner_text("#fishResult")
    g.shot("rare-sturgeon")
    fish(g,"release")
    g.until("s.album.includes('goldenHook')&&s.fishBest.sturgeon>0&&!s.rodDay.bridge&&!s.bag.sturgeon")
    assert g.state()["coins"] == coins+180
    fish(g,"exit")
    print("高价金背鲟、集齐十六种领取徽章与奖励、放流后保留记录通过",flush=True)

    check_capacity(g)


def check_capacity(g):
    p=g.p
    # 三地都带过五尾。选位页升级松影潭，在钓台实钓满额放流后再原地升级。
    g.fixture("""s.place='brook';s.visited.push('brook');s.x=741;s.y=667;s.day=30;s.minute=1390;
        s.rodDay={dock:5,bridge:5,pool:5};s.casts=s.fishCount=s.fishToday=15;
        s.fishBest.carp=15;s.bag.carp=15;s.coins=1000;s.bag.wood=50;s.ranch.stock.stone=50;
        for(const spot of ['dock','pool','bridge'])for(let j=0;j<5;j++)
            s.fishingBook.push({id:'carp',cm:15,g:62,day:30,spot,kept:true});""")
    g.click("context");g.page("spots")
    assert p.locator('#panel [data-act="fish"][data-id="dock"]').is_enabled()
    g.click("pier","pool");g.page("pier");g.shot("pier-upgrade")
    g.click("pierImprove","pool-1")
    g.until("s.piers.pool===2&&s.rodDay.pool===5&&s.coins===940")
    g.click("spots");g.click("fish","dock");phase(g,"ready")
    assert "可带走 0 / 5 条" in p.inner_text("#rodBudget")
    forecast_catch(g,"perch")
    g.raw("#strike");land(g)
    g.until("s.fishCount===16&&s.released===1&&s.fishBest.perch&&!s.bag.perch&&!s.fishingBook[0].kept&&s.rodDay.dock===5")
    assert "已自动放流" in p.inner_text("#fishResult")
    assert p.locator('[data-fish=release]').count()==0
    g.shot("automatic-release")
    fish(g,"pier");g.page("pier");g.click("pierImprove","dock-1")
    g.until("s.piers.dock===2&&s.rodDay.dock===5&&s.coins===880")
    g.click("close")
    p.wait_for_function("document.querySelector('#rodBudget').textContent.includes('可带走 3 / 8 条')")
    fish(g,"again");land(g)
    g.until("s.rodDay.dock===6&&s.fishingBook[0].kept&&s.bag.perch===1&&s.released===1")
    # 结算页可以跨日留着。次日再放流昨晚的鱼，不能让新一天的名额出现负数。
    fish(g,"book");g.page("fishBook-fish")
    g.elapse(52)
    g.until("s.day===31&&Farm.season(s.day)===0&&s.place==='brook'&&Object.values(s.rodDay).every(n=>n===0)")
    g.page("fishBook-fish");g.click("close")
    p.wait_for_function("document.querySelector('#rodBudget').textContent.includes('可带走 8 / 8 条')")
    p.wait_for_timeout(600)
    fish(g,"release")
    g.until("s.casts===17&&!s.bag.perch&&s.released===2&&s.rodDay.dock===0")
    fish(g,"exit")
    p.reload(wait_until="load");g.click("start");p.wait_for_selector("#world:visible")
    g.until("s.day===31&&s.piers.dock===2&&s.piers.pool===2&&s.piers.bridge===1&&s.fishingBook.length===16")
    print("满额继续钓并自动放流，两处升级、跨年恢复名额、放流昨晚的鱼和重开保留记录通过",flush=True)


if __name__=="__main__":
    args=sys.argv[1:]
    engine=args[0] if args else "edge"
    w,h=map(int,args[1:3]) if len(args)>2 else (1366,768)
    with session(engine,w,h,"file" in args) as g:play(g)
    print("PASS",engine,w,h)
