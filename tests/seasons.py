"""从初夏第一天睡到下一年，用同一份新存档收集、保存四张画。"""
from browser import session, QA, ROOT
import sys


def play(g):
    p,click,until=g.p,g.click,g.until
    g.start("boy")
    click("weather");click("pace","0.5");click("flow");click("close")
    until("s.pace===0.5&&s.flow===false")
    names=["summer","autumn","winter","spring"]
    for i,season in enumerate(names):
        day=1+12*i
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
        for j in range(12):
            click("weather");click("bed");click("sleep")
            until(f"s.day==={day+j+1}&&!document.querySelector('#fade').className")
        g.shot("wake-"+names[(i+1)%4],800)
    assert g.state()["keepsakes"]==[1,13,25,37]
    assert g.state()["day"]==49
    p.reload();click("start")
    p.wait_for_selector("#world:visible")
    click("friends");click("dog");click("seasons")
    assert p.locator(".leaflet.filled").count()==4
    assert not p.locator("[data-act=seasonWalk]").count()
    assert g.state()["keepsakes"]==[1,13,25,37]
    print("完整走过 48 天，第二年四张画、日期和设置仍保留",flush=True)


if __name__=="__main__":
    args=sys.argv[1:]
    engine=args[0] if args else "edge"
    w,h=map(int,args[1:3]) if len(args)>2 else (1366,768)
    with session(engine,w,h,"file" in args) as g:play(g)
    print("PASS",engine,w,h)
