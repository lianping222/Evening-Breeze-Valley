"""检查季节页、每日建议、旧章节补做与第五年重开。只在隔离浏览器里推进游戏日历。"""
import sys
from browser import session


def play(g):
    p,c,u=g.p,g.click,g.until

    def open_book():
        c("journal");c("yearbook");g.page("yearChapter")

    def reopen(days):
        p.evaluate("""days=>{
          const s=Farm.validate(JSON.parse(localStorage.getItem(Farm.key)));
          Farm.advance(s,days*1440);
          localStorage.setItem(Farm.key,JSON.stringify(Farm.validate(s)));
        }""",days)
        p.reload(wait_until="load");c("start")
        p.wait_for_selector("#world:visible");p.wait_for_selector("#modal",state="hidden")
        open_book()

    g.start();open_book();g.shot("yearbook-first")
    assert not p.locator('[data-act="yearStamp"]').count()
    c("yearArchive","0");g.page("yearArchive")
    assert p.locator('[data-act="yearChapter"][data-id="1"]').is_disabled()
    c("yearChapter","0");c("yearTip","0:0");u("s.place==='yard'")
    c("tutorial");u("s.harvests===1");g.move("wood")
    for key in ("wood-0","wood-1"):
        c("places");c("find",key);u(f"s.finds.includes('{key}')")
    open_book();u("Yearbook.ready(s,0)")
    reopen(7);u("Yearbook.current(s)===1")
    c("yearArchive","0");c("yearChapter","0");c("yearStamp","0")
    u("s.yearbook.marks[0]===8&&Yearbook.count(s)===1")
    g.shot("yearbook-stamp",2600)
    c("yearDays","0");g.page("yearDays")
    assert p.locator(".yb-line").count()==7
    reopen(112);u("Yearbook.current(s)===15")
    c("yearDays","15");g.page("yearDays")
    assert p.locator(".yb-line").count()==8
    c("yearArchive","3");g.page("yearArchive");g.shot("yearbook-fourth")
    assert not p.locator('[data-act="yearChapter"]:disabled').count()
    reopen(1);u("Yearbook.current(s)===0&&Yearbook.count(s)===1")
    assert not p.locator('[data-act="yearStamp"]').count()
    print("每日建议、三个实际目标、跨季补章、第四年春天和第五年回看通过",flush=True)


if __name__=="__main__":
    args=sys.argv[1:]
    width,height=map(int,args[1:3]) if len(args)>2 else (1366,768)
    with session(args[0] if args else "edge",width,height,"file" in args) as game:
        play(game)
