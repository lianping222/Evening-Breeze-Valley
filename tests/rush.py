"""用真实触屏或鼠标接完一张订单。只旁观场上时钟，不改游戏状态、时间或命中判定。"""
import sys
from browser import session


def play(g):
    p = g.p

    def hit(action):
        g.raw(f'[data-rush="{action}"]:visible')

    def stage(name):
        p.wait_for_selector(f'.rush-game[data-stage="{name}"]')
        g.fit()
        assert p.evaluate("""()=>{const q=document.querySelector('.rush-paper');
          return q.hidden||q.scrollWidth<=q.clientWidth+2}""")

    g.start()
    p.evaluate("""()=>{
      const tick=Rush.Round.prototype.tick;
      Rush.Round.prototype.tick=function(...args){
        const result=tick.apply(this,args);
        window.marketClock={time:this.time,x:this.x};
        return result;
      };
    }""")
    g.click("journal")
    g.click("rush")
    stage("menu")
    before = g.state()
    assert p.locator('[data-rush="level-1"]').is_disabled()
    g.shot("rush-menu")
    hit("code")
    p.fill("#rushEntry", "谷赛-2-999")
    hit("compare")
    stage("code")
    p.fill("#rushEntry", "谷赛-6-123")
    hit("compare")
    stage("challenge")
    hit("resume")
    stage("run")
    p.wait_for_function("window.marketClock?.time>0")
    p.keyboard.down("ArrowLeft")
    p.wait_for_function("marketClock.x<.29")
    p.keyboard.up("ArrowLeft")
    p.keyboard.press("Escape")
    stage("pause")
    t = p.evaluate("marketClock.time")
    p.wait_for_timeout(400)
    assert p.evaluate("marketClock.time") == t
    p.keyboard.press("Space")
    stage("run")
    p.wait_for_function("marketClock.time>2.8")
    g.shot("rush-practice")
    hit("pause")
    hit("menu")
    assert before["rush"] == g.state()["rush"]
    assert before["coins"] == g.state()["coins"]
    print("好友练习、无效挑战码、方向键、暂停与继续、退出不发奖通过", flush=True)

    hit("start")
    stage("run")
    p.wait_for_function("marketClock.time<1")
    rect = p.locator("#rushCanvas").bounding_box()
    y = rect["y"] + rect["height"]*.75
    rows = p.evaluate("Rush.plan(0)")
    for drop in rows:
        if drop["id"] != "tomato":
            continue
        p.wait_for_function("t=>marketClock.time>=t", arg=drop["at"]-.97)
        x = rect["x"]+drop["x"]*rect["width"]
        if g.touch:
            p.touchscreen.tap(x,y)
        else:
            p.mouse.down()
            p.mouse.move(x,y,steps=3)
            p.mouse.up()
    stage("result")
    g.shot("rush-win")
    after = g.state()
    assert after["rush"]["best"][0] >= 80
    assert after["coins"] == before["coins"] + 8
    assert before["bag"] == after["bag"] and before["minute"] < after["minute"] < before["minute"]+5
    assert p.input_value("#rushShare") == "谷赛-1-" + str(after["rush"]["best"][0])
    hit("next")
    stage("run")
    p.wait_for_function("marketClock.time<2")
    hit("pause")
    hit("retry")
    stage("run")
    g.click("close")
    assert not p.locator(".rush-game").count()
    p.reload(wait_until="load")
    g.click("start")
    p.wait_for_selector("#world:visible")
    assert g.state()["rush"] == after["rush"]
    g.elapse(30*1440)
    g.until("s.day===31&&Farm.season(s.day)===0&&Farm.dayOfSeason(s.day)===1")
    assert g.state()["rush"] == after["rush"]
    assert g.state()["coins"] == after["coins"]
    print("第一关实接、首过金币、最高分、进度重开、下一关和再试通过", flush=True)


if __name__ == "__main__":
    args = sys.argv[1:]
    engine = args[0] if args else "edge"
    w,h = map(int,args[1:3]) if len(args)>2 else (1366,768)
    with session(engine,w,h,"file" in args) as game:
        play(game)
