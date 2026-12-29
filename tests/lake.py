"""从第一天走完四位邻居的两站线索，换颜色、重开晚会，再跨季收好四张船票。"""
import sys
from browser import session


def play(g):
    p,c,u=g.p,g.click,g.until

    def reopen():
        p.reload(wait_until="load");c("start")
        p.wait_for_selector("#world:visible")
        p.wait_for_selector("#modal",state="hidden")

    def join():
        c("lakeParty");u("Lake.party(s)&&Scene.people.length===4")
        p.wait_for_selector(".back:visible")

    g.start();c("journal");c("lake");g.page("lake")
    c("lakeDoor");g.page("lakeDoor");u("s.place==='lake'&&s.lake.opened===1")
    c("lake");g.page("lake");g.shot("lake-letter")
    c("boatRide");u("s.album.includes('boatTrip')&&Scene.restAt==='boat'")
    p.wait_for_selector(".back:visible");g.shot("lake-boat",2400)
    c("leaveView");c("context");g.page("lake")
    for i,path in enumerate([("wood","axe"),("egg","pan"),("float","boot"),("apple","hare")]):
        for j,item in enumerate(path):
            c("lakeTrail",f"{i}-{j}");g.page("lakeClue")
            if i==0 and j==0:
                c("lakeTrace","0-0-berry");g.page("lakeClue")
                assert g.state()["lake"]["trail"]==0
            c("lakeTrace",f"{i}-{j}-{item}");g.page("lakeFound")
            u(f"s.lake.trail==={j+1}")
            if i==0 and j==0:
                reopen();c("journal");c("lake");g.page("lake")
        c("lakeCraft",f"{i}-walk");g.page("lakeCraft")
        c("lakeCraft",f"{i}-walk-2")
        if i==2:g.shot("lake-colors")
        c("lakeFinish",f"{i}-walk-2");g.page("lakeDone")
        c("lakeLetter",str(i));g.page("lakeLetter")
        c("lake");g.page("lake")
    assert g.state()["coins"]==20 and sum(g.state()["bag"].values())==0
    c("lakeDecor");g.page("lakeDecor");c("lakeCraft","3-change");g.page("lakeCraft")
    c("lakeCraft","3-change-1");c("lakeFinish","3-change-1");u("s.lake.work[3].choice===1")
    c("context");g.page("lake")
    assert p.locator('#panel [data-act="lakeParty"]').count()==0
    assert "20:30" in p.inner_text("#panel") and g.state()["minute"]<430
    c("close");g.elapse(1231-g.state()["minute"])
    c("context");g.page("lake");join();g.shot("lake-party",3900)
    assert 1230<=g.state()["minute"]<1240 and g.state()["day"]==1
    c("leaveView");c("context");g.page("lake");c("lakeEnd");u("!s.lake.host")
    c("context");join();c("leaveView");g.move("yard");g.move("lake")
    assert not g.state()["lake"]["host"]
    print("湖上泛舟、八处寻物、错选重试、中途读档、四封回信、换旗、赴约和离开散席通过",flush=True)
    for days in (7,8,7):
        g.elapse(days*1440);c("context");g.page("lake");join();c("leaveView")
        c("context");c("lakeEnd");u("!s.lake.host")
    c("context");c("lakeMail");g.page("lakeMail")
    for i in range(4,8):
        c("lakeLetter",str(i));g.page("lakeLetter");c("lakeMail")
    c("lakeRoad");g.page("lakeRoad");g.shot("lake-road")
    u("s.lake.read.length===8&&s.album.includes('lakeYear')")
    reopen();assert g.state()["lake"]["nights"]==[1,8,16,23]
    print("四季船票、路线拼图和跨季存档通过",flush=True)


if __name__=="__main__":
    args=sys.argv[1:]
    width,height=map(int,args[1:3]) if len(args)>2 else (1366,768)
    with session(args[0] if args else "edge",width,height,"file" in args) as game:
        play(game)
