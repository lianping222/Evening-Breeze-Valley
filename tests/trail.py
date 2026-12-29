"""隔离浏览器里试玩六一寻宝。用页面给出的提示选答案，不向存档注入已解锁贴纸。"""
import sys
from browser import session


def play(g):
    p,c,u=g.p,g.click,g.until
    def book():
        c("journal");c("trail")

    def reopen():
        p.reload(wait_until="load");c("start")
        p.wait_for_selector("#world:visible")
        p.wait_for_selector("#modal",state="hidden")
        book()

    def tap_hint():
        c("trailHelp")
        g.raw("#panel .pointed:visible")

    def round_trip(mode):
        c("trailStart",mode);g.page("trailMap")
        seed=g.state()["trail"]["active"]["seed"]
        if mode=="logic":
            g.shot("trail-map")
            c("trailHelp")
            g.raw("#panel .sniff-map:not(.pointed)")
            assert g.state()["trail"]["active"]["step"]==0
            g.raw("#panel .pointed")
        else:
            tap_hint()
        for i in range(1,4):
            g.page("trailFind")
            u(f"s.trail.active.step==={i}")
            if mode=="logic" and i==1:
                g.shot("trail-clue")
                c("trailHelp");g.shot("trail-answer")
                reopen();g.page("trailFind")
                assert g.state()["trail"]["active"]["seed"]==seed
                g.raw("#panel .pointed")
            else:
                tap_hint()
        for i in range(4,7):
            g.page("trailLock")
            if i==4 and mode=="logic":g.shot("trail-lock")
            tap_hint()
        g.page("trailChest");c("trailOpen");g.page("trailPrize")

    g.start();book();g.page("trail")
    round_trip("logic")
    u("Trail.count(s)===1&&Trail.got(s)===1&&s.trail.giftDay===s.day")
    g.shot("trail-gift",900)
    first=g.state();c("trail");round_trip("easy")
    u("Trail.count(s)===2&&Trail.got(s)===2&&s.trail.hard===1")
    assert g.state()["bag"]==first["bag"] and g.state()["coins"]==first["coins"]
    c("trailAlbum","");g.page("trailAlbum");g.shot("trail-album")
    c("trailAlbum","4");g.page("trailAlbum");c("trail")
    c("trailStart","logic");c("trailCancel");g.page("trailCancel")
    c("trailCancel","yes");g.page("trail")
    reopen();u("!s.trail.active&&Trail.count(s)===2&&Trail.got(s)===2")
    print("两种寻宝、错误地点、提示、找物、宝盒锁、中途重开、同日奖励限额、换图和贴纸册通过",flush=True)


if __name__=="__main__":
    args=sys.argv[1:]
    width,height=map(int,args[1:3]) if len(args)>2 else (1366,768)
    with session(args[0] if args else "edge",width,height,"file" in args) as game:
        play(game)
