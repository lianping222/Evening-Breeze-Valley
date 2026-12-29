"""在 Edge 的移动视口注入多点触摸手势，触发浏览器自身的捕获、拖动和松手事件。"""
from browser import session
from angling import forecast_catch, open_rod, land, fish
import sys


def play(g):
    p=g.p
    finger=p.context.new_cdp_session(p)
    def gesture(kind, *points):
        coords=[dict(x=x,y=y,id=i+1) for i,(x,y) in enumerate(points)]
        finger.send("Input.dispatchTouchEvent",dict(type="touch"+kind,touchPoints=coords))
    g.start("girl")
    w,h=p.viewport_size["width"],p.viewport_size["height"]
    x,y=w/2,h/2
    def two(d):return [(x-d,y),(x+d,y)]
    gesture("Start",*two(40))
    for dx in range(45,101,5):gesture("Move",*two(dx))
    gesture("End")
    assert p.evaluate("Scene.zoom>1.9 && visualViewport.scale===1")
    start=p.evaluate("Scene.position[0]")
    gesture("Start",(x+61,y))
    for dx in range(55,-68,-12):gesture("Move",(x+dx,y))
    gesture("End")
    assert p.evaluate("Scene.position[0]")>start+16
    gesture("Start",*two(100))
    for dx in range(94,22,-6):gesture("Move",*two(dx))
    gesture("End")
    assert p.evaluate("Scene.zoom===1")
    assert not p.is_visible("#modal") and g.state()["place"]=="cottage"
    print("双指缩放、单指拖动和松手不误触通过",flush=True)
    g.elapse(660)
    g.until("Farm.dusk(s)&&s.day===1")
    g.move("brook")
    open_rod(g)
    forecast_catch(g)
    g.raw("#pond")
    land(g, finger=finger)
    g.until("s.fishCount===1 && s.bag.sunfish===1")
    fish(g,"release")
    g.until("!s.bag.sunfish && s.released===1")
    fish(g,"exit")
    print("触摸落竿、按住提竿、反复收放线和放流通过",flush=True)


if __name__=="__main__":
    w,h=map(int,sys.argv[1:3]) if len(sys.argv)>=3 else (390,844)
    with session("edge",w,h,density=2) as g:play(g)
    print("PASS",w,h)
