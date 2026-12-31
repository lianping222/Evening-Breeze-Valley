"""隔离浏览器的实景参观。所有检查都从空白档开始，避免访问真实玩家数据。"""
import sys
from browser import session


def play(g,engine):
    p,c=g.p,g.click

    def tour(k,idx=None):
        sel=f'#kingTour [data-tour="{k}"]'
        if idx is not None:sel+=f'[data-id="{idx}"]'
        g.raw(sel+':visible')

    def at(place):
        p.wait_for_function("""k=>KingVisit.active()&&!KingVisit.pose().loading&&KingVisit.pose().place===k""",arg=place)
        p.wait_for_selector('#kingTour:visible')
        p.wait_for_selector('#modal',state='hidden')
        assert not p.locator('#hud').is_visible()
        assert p.evaluate("""()=>{
          const q=KingVisit.pose(),s=KingVisit.sample(q.place,q.season,q.minute);
          return Air.imageFor(s).naturalWidth>=1400&&Countryside.street===q.street&&
            [...document.querySelectorAll('#kingTour button')].filter(b=>b.getClientRects().length).every(b=>{
              const r=b.getBoundingClientRect();return r.left>=-1&&r.right<=innerWidth+1&&r.top>=-1&&r.bottom<=innerHeight+1;
            })
        }"""),place
        preserved()

    def preserved():
        after=g.state()
        for key in ('name','dog','role','place','x','y','coins','seeds','bag','kept','visited','yardPlots','cleared',
                    'hens','chicks','pig','garden','wheat','terrace','ranch','works','gear','piers','tiers','warehouse',
                    'haul','workshop','stars','coast','rare','hunting','tide','sailing','album','flags','diary','ledger'):
            assert after[key]==before[key],key
        assert after["v"]==7 and after["fleet"]==before["fleet"] and not after.get("demo")
        assert after["crown"]["royal"]==0 and after["crown"]["parts"]==[]
        assert after["crown"]["start"]==before["crown"]["start"]

    def visit(place,source="journal"):
        c(source);c("kingsHome");g.page("kingsHome")
        c("kingVisit",place);at(place)

    g.start();before=g.state()
    visit("kingdom");g.shot("tour-gate")
    start=p.evaluate('KingVisit.pose().x')
    p.keyboard.down("ArrowRight");p.wait_for_timeout(550);p.keyboard.up("ArrowRight")
    p.wait_for_function("x=>KingVisit.pose().x>x+22",arg=start)
    x=p.evaluate('KingVisit.pose().x');g.tap(x-110,676)
    p.wait_for_function("x=>KingVisit.pose().x<x-32",arg=x)
    p.wait_for_timeout(550)
    w,h=p.viewport_size["width"],p.viewport_size["height"]
    if engine=="edge" and g.touch:
        finger=p.context.new_cdp_session(p)
        def touch(kind,*points):
            finger.send("Input.dispatchTouchEvent",dict(type="touch"+kind,touchPoints=[
                dict(x=x,y=y,id=i+1) for i,(x,y) in enumerate(points)]))
        touch("Start",(w/2-35,h/2),(w/2+35,h/2))
        for j in range(42,80,5):touch("Move",(w/2-j,h/2),(w/2+j,h/2))
        touch("End")
        assert p.evaluate('Scene.zoom>1.6&&visualViewport.scale===1')
    elif g.touch:tour("closer")
    else:
        p.mouse.move(w/2,h/2);p.mouse.wheel(0,-570)
    p.wait_for_function('Scene.zoom>1.1')
    old=p.evaluate('Scene.position[0]')
    p.mouse.move(w*.63,h/2);p.mouse.down();p.mouse.move(w*.35,h/2,steps=7);p.mouse.up()
    p.wait_for_function('x=>Scene.position[0]>x+5',arg=old)
    tour("fit");p.wait_for_function("Scene.zoom===1")
    tour("sky");tour("season",2);at('kingdom')
    tour("time",1275);tour("sky");g.shot("tour-winter")
    q=p.evaluate('KingVisit.pose()');assert q["season"]==2 and q["minute"]==1275
    preserved()
    g.tap(800,388);at('throne');g.shot("tour-feast")
    g.tap(800,385);g.page("kingGuide");preserved()
    c("close");at('throne');tour("list");g.page("kingList");c("close")
    tour("map");g.page("kingsHome");preserved()
    print("键盘、点地、缩放、拖动、冬夜城堡、进大厅、查看对照、回总图通过",flush=True)

    c("kingVisit","ranch");at('ranch');g.shot("tour-ranch")
    tour("street");at('street');g.shot("tour-street")
    tour("next");at('works');g.shot("tour-works")
    g.tap(1005,378);g.page("kingGuide");c("close");preserved()
    tour("sky");tour("season",3);at('works');tour("time",420);tour("sky")
    for site in ('garden','wood','brook','lake','coast','village','kingdom','throne','cottage','yard','meadow','wheat','terrace','ranch'):
        tour("next");at(site)
        if site in ('garden','wheat'):g.shot("tour-"+site)
    tour("exit");p.wait_for_function('!KingVisit.active()')
    assert not p.locator('#kingTour').count();preserved()
    print("全部 15 个地点、工坊街真实场景、春日和离开时保存边界通过",flush=True)

    if p.locator('#modal').is_visible():c("close")
    visit("yard","map")
    g.elapse(4);at("yard")
    p.reload(wait_until="load");c("start");p.wait_for_selector("#world:visible")
    p.wait_for_selector("#modal",state="hidden")
    assert not p.evaluate('KingVisit.active()')
    preserved()
    visit('works','friends');p.keyboard.press("Escape")
    p.wait_for_function('!KingVisit.active()');preserved()
    print("参观中切到后台、重载和 Esc 返回真实小屋，王城工期起点及物品不变",flush=True)


if __name__=="__main__":
    args=sys.argv[1:]
    engine=args[0] if args else "edge"
    width,height=map(int,args[1:3]) if len(args)>2 else (1366,768)
    with session(engine,width,height,"file" in args) as game:
        play(game,engine)
