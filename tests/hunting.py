"""用隔离浏览器从松影林进入猎场，在真实画框亮起时点击。"""
import sys
from browser import session


def play(g):
    p,c,u=g.p,g.click,g.until

    def step(name):
        p.wait_for_selector('.hunt-book[data-step="'+name+'"]:visible')
        g.fit()

    def tap(name,value=None):
        sel='[data-hunt="'+name+'"]'
        if value is not None:
            sel+='[data-value="'+str(value)+'"]'
        g.raw(sel)

    def track(id):
        words=["分成两瓣","拖着长线","细小交错"]
        return p.locator('[data-hunt="track"]').filter(has_text=words[id]).get_attribute('data-value')

    def follow(id):
        tap("pick",id);step("tracks")
        tap("track",track(id));step("wind")
        tap("hide",int("向右" in p.locator(".hunt-label").inner_text()));step("ready")

    def shoot(mode,result):
        tap(mode);step("watch")
        p.wait_for_selector(".hunt-live.in-frame")
        tap("release");step(result)

    g.start();g.move("wood");c("places");c("way","hunting-");g.page("hunting");step("home")
    original=g.state()
    tap("pick",0);step("tracks");tap("track",track(1));tap("track",track(2));step("miss")
    tap("home");follow(0);tap("bow");tap("release");step("miss")
    assert g.state()["hunting"]==original["hunting"]
    tap("home");follow(2);tap("slow");shoot("camera","photo")
    tap("album");step("album");tap("see",8);step("view");tap("home")
    u("Hunting.count(s)===1&&Hunting.left(s)===2")
    follow(0);shoot("bow","catch");tap("camp");step("camp");tap("cook",0)
    u("s.full===2&&s.hunting.cooked===1")
    tap("home");follow(1);shoot("bow","catch");tap("home")
    follow(1);assert p.locator('[data-hunt="bow"]').is_disabled()
    tap("camera");step("watch");c("close")
    state=g.state()
    assert state["hunting"]["pack"]==[0,1,0] and state["bag"]==original["bag"]
    p.reload(wait_until="load");c("start");p.wait_for_selector("#world:visible")
    p.wait_for_selector("#modal",state="hidden")
    c("journal");c("hunting");g.page("hunting")
    assert g.state()["hunting"]==state["hunting"]
    c("close");g.tomorrow();u("Hunting.left(s)===2&&s.hunting.pack[1]===1")
    print("林间追踪、误点和脱靶、相册、野炊、每日上限、途中关闭、读档与跨日通过",flush=True)


if __name__=="__main__":
    args=sys.argv[1:]
    width,height=map(int,args[1:3]) if len(args)>2 else (1366,768)
    with session(args[0] if args else "edge",width,height,"file" in args) as game:
        play(game)
