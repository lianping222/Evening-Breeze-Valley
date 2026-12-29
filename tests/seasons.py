"""用测试时钟模拟从初夏到第二年，在同一份存档里收集、保存四张画。"""
from browser import session, QA, ROOT
import sys


def play(g):
    p,click,until=g.p,g.click,g.until
    g.start("boy")
    click("weather");g.page("weather")
    assert not p.locator('#panel [data-act=pace],#panel [data-act=flow],#panel [data-act=waitUntil],#panel [data-act=sleep]').count()
    g.elapse(725)
    until("s.day===1&&s.minute>=1110&&s.place==='cottage'")
    g.page("weather");click("close")
    names=["summer","autumn","winter","spring"]
    first=[1,8,16,23]
    lengths=[7,8,7,8]
    assert p.evaluate("Farm.yearLength===30")
    for i,season in enumerate(names):
        day=first[i]
        until(f"s.day==={day}&&Farm.season(s.day)==={i}&&Farm.seasonLength(s.day)==={lengths[i]}&&Farm.dayOfSeason(s.day)===1")
        if i==2:
            click("weather");g.raw("summary:visible");click("sky","rain");until("Farm.snow(s)")
        click("journal");click("seasons");g.page("seasons")
        assert p.locator(".leaflet.filled").count()==i
        click("seasonWalk")
        if i==0:
            p.wait_for_selector(".back:visible")
            until("s.keepsakes[0]===1")
            g.shot("porch",3600);click("leaveView")
        until(f"s.keepsakes[{i}]==={day}")
        if i:g.shot(season,1400)
        click("journal");click("seasons")
        g.page("seasons")
        if i==3:g.shot("yearbook")
        click("keepsake",i);g.page("keepsake")
        p.wait_for_function("document.querySelector('.postcard').naturalWidth>1100")
        until(f"s.lettersRead.includes('keepsake-{i}')")
        if not i:g.shot("summerCard")
        original=ROOT/f"assets/keepsake-{season}.webp"
        if g.url.startswith("file:"):
            with p.expect_popup() as ev:g.raw("a.download")
            picture=ev.value
            picture.wait_for_load_state()
            assert picture.url==original.as_uri(),picture.url
            assert picture.evaluate("document.images[0].naturalWidth")>1100
            picture.close()
            assert p.url==g.url and g.state()["day"]==day
        else:
            with p.expect_download(timeout=7500) as ev:g.raw("a.download")
            path=QA/(g.prefix+season+".webp")
            ev.value.save_as(str(path))
            assert path.read_bytes()==original.read_bytes()
        click("close")
        print(f"{season} 第 {day} 天，互动、解锁、翻阅和原图访问通过",flush=True)
        for j in range(lengths[i]):
            until(f"Farm.season(s.day)==={i}&&Farm.dayOfSeason(s.day)==={j+1}")
            g.tomorrow()
            until(f"s.day==={day+j+1}&&!document.querySelector('#fade').className")
        g.shot("wake-"+names[(i+1)%4],800)
    assert g.state()["keepsakes"]==first
    until("s.day===31&&Farm.season(s.day)===0&&Farm.dayOfSeason(s.day)===1")
    p.reload();click("start")
    p.wait_for_selector("#world:visible")
    click("friends");click("dog");click("seasons")
    assert p.locator(".leaflet.filled").count()==4
    assert not p.locator("[data-act=seasonWalk]").count()
    assert g.state()["keepsakes"]==first
    print("用测试时钟走完夏 7、秋 8、冬 7、春 8 天，第二年四张画和日期仍保留",flush=True)


if __name__=="__main__":
    args=sys.argv[1:]
    engine=args[0] if args else "edge"
    w,h=map(int,args[1:3]) if len(args)>2 else (1366,768)
    with session(engine,w,h,"file" in args) as g:play(g)
    print("PASS",engine,w,h)
