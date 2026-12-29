"""从地图去白帆渡口。只读界面上已经翻开的图案，不读取未翻的牌。"""
import sys
from browser import session


def play(g):
    p,c,u=g.p,g.click,g.until

    def enter():
        c("places");c("way","tide-");g.page("tide")

    def action(name):
        g.raw('[data-tide="'+name+'"]')

    def flip(i):
        card='[data-flip="'+str(i)+'"]'
        g.raw(card)
        return p.locator(card).get_attribute("aria-label").split("，")[-1]

    g.start();g.move("coast");enter()
    original=g.state()
    action("chime");assert "还缺" in p.inner_text(".tide-story")
    for k in range(3):
        g.raw(f'[data-pool="{k}"]');g.raw(".tide-shore .glint")
        assert "收进贝壳盒" in p.inner_text(".tide-story")
        action("keep")
    action("chime");u("Tide.chime(s)&&Tide.count(s)===3")
    action("chime");u("!Tide.chime(s)")
    action("chime");u("Tide.chime(s)")
    for k in range(3):
        g.raw(f'[data-pool="{k}"]')
        for j in range(1,4):
            g.raw(f'[data-find="{4*k+j}"]')
            assert "放回潮池" in p.inner_text(".tide-story")
            action("keep")
        u(f"s.tide.marks[{k}]===15")
    action("again");u("Tide.count(s)===12&&s.tide.rounds[2]===1&&s.tide.marks[2]===0")
    action("book");g.fit();action("deal")
    pairs={}
    for i in range(12):
        pairs.setdefault(flip(i),[]).append(i)
    assert len(pairs)==6
    for a,b in pairs.values():
        if p.locator(f'[data-flip="{a}"]').is_enabled():
            assert flip(a)==flip(b)
    u("s.tide.best>=6&&s.tide.best<=12")
    action("back");action("back");c("close")
    state=g.state()
    assert state["bag"]==original["bag"] and state["coins"]==original["coins"]
    p.reload(wait_until="load");c("start");p.wait_for_selector("#world:visible")
    p.wait_for_selector("#modal",state="hidden")
    enter();assert g.state()["tide"]==state["tide"]
    action("book");assert "最好成绩" in p.inner_text(".tide-end")
    c("close");g.tomorrow();u("Tide.chime(s)&&Tide.count(s)===12")
    print("三处赶海、放归、风铃摘挂、十二幅小画、翻牌、重开和跨日通过",flush=True)


if __name__=="__main__":
    args=sys.argv[1:]
    width,height=map(int,args[1:3]) if len(args)>2 else (1366,768)
    with session(args[0] if args else "edge",width,height,"file" in args) as game:
        play(game)
